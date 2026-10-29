import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { LoginDto } from "../dtos/users/login.dto.ts";
import { UserResponseDto } from "../dtos/users/user-response.dto.ts";
import { PasswordService } from "../users/password.service.ts";
import { UsersService } from "../users/users.service.ts";
import { ACCESS_TOKEN_TTL_SECONDS } from "./auth.config.ts";

// Unknown accounts still perform the same scrypt work as a wrong password.
const DUMMY_HASH = `scrypt$32768$8$3$${"0".repeat(32)}$${"0".repeat(128)}`;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.users.findForAuthentication(dto.email);
    const valid = await this.passwords.verify(
      dto.password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !valid)
      throw new UnauthorizedException("Invalid email or password");

    return {
      accessToken: await this.jwt.signAsync({ sub: String(user.id) }),
      tokenType: "Bearer",
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      user: UserResponseDto.fromEntity(user),
    };
  }
}
