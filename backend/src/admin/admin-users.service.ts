import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import type { Repository } from "typeorm";
import { User } from "../entities/User.ts";
import { StaffAssignment } from "../entities/StaffAssignment.ts";
import { UserRole } from "../entities/enums.ts";
import { UserResponseDto } from "../dtos/users/user-response.dto.ts";
import type { ListUsersDto } from "../dtos/users/list-users.dto.ts";
import type { CreateUserDto } from "../dtos/users/create-user.dto.ts";
import { PasswordService } from "../users/password.service.ts";
import {
  handleDuplicate,
  lockActor,
  lockRoleChanges,
  requireId,
} from "../common/persistence.ts";

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly source: DataSource,
    private readonly passwords: PasswordService,
  ) {}

  async findAll(query: ListUsersDto) {
    const [items, total] = await this.users.findAndCount({
      where: query.role === undefined ? {} : { role: query.role },
      order: { name: "ASC", id: "ASC" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return {
      items: items.map(UserResponseDto.fromEntity),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async changeRole(
    adminId: number,
    userId: number,
    role: UserRole,
  ): Promise<UserResponseDto> {
    requireId(userId);
    return this.source.transaction(async (manager) => {
      await lockRoleChanges(manager);
      await lockActor(manager, adminId, UserRole.ADMIN);
      const users = manager.getRepository(User);
      const user = await users.findOne({
        where: { id: userId },
        lock: { mode: "pessimistic_write" },
      });
      if (!user) throw new NotFoundException("User not found");
      if (
        user.role === UserRole.ADMIN &&
        role !== UserRole.ADMIN &&
        (await users.countBy({ role: UserRole.ADMIN })) <= 1
      ) {
        throw new ConflictException("The last administrator cannot be demoted");
      }
      if (user.role !== role) {
        await users.update({ id: userId }, { role });
        // A former staff member must be explicitly assigned again after re-promotion.
        if (role !== UserRole.STAFF)
          await manager
            .getRepository(StaffAssignment)
            .delete({ staffId: userId });
      }
      const updated = await users.findOneBy({ id: userId });
      if (!updated) throw new NotFoundException("User not found");
      return UserResponseDto.fromEntity(updated);
    });
  }

  // Local CLI only. This method has no controller/public route.
  async createInitialAdmin(dto: CreateUserDto): Promise<UserResponseDto> {
    const passwordHash = await this.passwords.hash(dto.password);
    try {
      return await this.source.transaction(async (manager) => {
        await lockRoleChanges(manager);
        const users = manager.getRepository(User);
        if ((await users.countBy({ role: UserRole.ADMIN })) > 0)
          throw new ConflictException(
            "An administrator already exists; use the admin role endpoint",
          );
        const user = users.create({
          name: dto.name.trim(),
          email: dto.email.trim().toLowerCase(),
          phone: dto.phone?.trim() ?? null,
          passwordHash,
          role: UserRole.ADMIN,
        });
        return UserResponseDto.fromEntity(await users.save(user));
      });
    } catch (error: unknown) {
      handleDuplicate(
        error,
        "Email already in use; bootstrap requires a new account",
      );
    }
  }
}
