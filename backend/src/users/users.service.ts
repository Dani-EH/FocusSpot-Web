import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { QueryFailedError } from "typeorm";
import type { Repository } from "typeorm";
import { isId } from "../common/persistence.ts";
import type { CreateUserDto } from "../dtos/users/create-user.dto.ts";
import type { UpdateUserDto } from "../dtos/users/update-user.dto.ts";
import type { ChangePasswordDto } from "../dtos/users/change-password.dto.ts";
import { UserResponseDto } from "../dtos/users/user-response.dto.ts";
import { User } from "../entities/User.ts";
import { UserRole } from "../entities/enums.ts";
import { PasswordService } from "./password.service.ts";

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly passwords: PasswordService,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const email = this.normalizeEmail(dto.email);
    if (await this.users.existsBy({ email })) {
      throw new ConflictException("Email already in use");
    }

    // Copy approved fields explicitly. Do not spread an incoming object into an entity.
    const user = this.users.create({
      name: dto.name.trim(),
      email,
      phone: dto.phone?.trim() ?? null,
      passwordHash: await this.passwords.hash(dto.password),
      role: UserRole.USER,
    });

    try {
      return UserResponseDto.fromEntity(await this.users.save(user));
    } catch (error: unknown) {
      // The existence check cannot prevent simultaneous registrations. The
      // database unique constraint remains the authority in that case.
      this.handleWriteError(error);
    }
  }

  async findById(id: number): Promise<UserResponseDto> {
    this.requireUserId(id);
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException("User not found");
    return UserResponseDto.fromEntity(user);
  }

  async findByEmail(email: string): Promise<UserResponseDto | null> {
    const user = await this.users.findOneBy({
      email: this.normalizeEmail(email),
    });
    return user ? UserResponseDto.fromEntity(user) : null;
  }

  // Internal authentication lookup only. Controllers must never return this entity.
  async findForAuthentication(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder("account")
      .addSelect("account.passwordHash")
      .where("account.email = :email", { email: this.normalizeEmail(email) })
      .getOne();
  }

  async changePassword(userId: number, dto: ChangePasswordDto): Promise<void> {
    this.requireUserId(userId);
    const user = await this.users
      .createQueryBuilder("account")
      .addSelect("account.passwordHash")
      .where("account.id = :id", { id: userId })
      .getOne();
    if (!user) throw new NotFoundException("User not found");
    if (!(await this.passwords.verify(dto.currentPassword, user.passwordHash)))
      throw new UnauthorizedException("Current password is incorrect");
    const passwordHash = await this.passwords.hash(dto.newPassword);
    const result = await this.users.update(
      { id: userId, passwordHash: user.passwordHash },
      { passwordHash },
    );
    if (result.affected === 0)
      throw new ConflictException(
        "Password changed during this request; try again",
      );
  }

  // The authenticated controller supplies the current user's ID.
  async updateProfile(
    userId: number,
    dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    this.requireUserId(userId);
    const changes: Partial<Pick<User, "name" | "email" | "phone">> = {};
    if (dto.name !== undefined) changes.name = dto.name.trim();
    if (dto.email !== undefined) changes.email = this.normalizeEmail(dto.email);
    if (dto.phone !== undefined) changes.phone = dto.phone?.trim() ?? null;

    if (Object.keys(changes).length === 0) return this.findById(userId);

    try {
      // Update only profile fields, so a concurrent role/password change cannot
      // be overwritten by saving an old copy of the whole user entity.
      const result = await this.users.update({ id: userId }, changes);
      if (result.affected === 0) throw new NotFoundException("User not found");
    } catch (error: unknown) {
      this.handleWriteError(error);
    }

    return this.findById(userId);
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private requireUserId(id: number): void {
    // TypeORM may ignore undefined WHERE values. Never let a missing ID turn a
    // targeted lookup/update into an unscoped database operation.
    if (!isId(id)) throw new BadRequestException("Invalid user ID");
  }

  private handleWriteError(error: unknown): never {
    if (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string }).code === "23505"
    ) {
      throw new ConflictException("Email already in use");
    }
    throw error;
  }
}
