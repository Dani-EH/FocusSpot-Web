import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { User } from "../entities/User.ts";
import type { LoginDto } from "../dtos/users/login.dto.ts";
import type { LoginResponseDto } from "../dtos/users/login-response.dto.ts";
import { UserResponseDto } from "../dtos/users/user-response.dto.ts";
import { PasswordService } from "../users/password.service.ts";
import { UsersService } from "../users/users.service.ts";
import { ACCESS_TOKEN_TTL_SECONDS } from "./auth.config.ts";
import { GoogleIdentityService } from "./google-identity.service.ts";

// Unknown accounts still perform the same scrypt work as a wrong password.
const DUMMY_HASH = `scrypt$32768$8$3$${"0".repeat(32)}$${"0".repeat(128)}`;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    private readonly googleIdentity: GoogleIdentityService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.users.findForAuthentication(dto.email);
    const valid = await this.passwords.verify(
      dto.password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !valid)
      throw new UnauthorizedException("Invalid email or password");

    return this.issueSession(user);
  }

  async loginWithGoogle(credential: string) {
    const identity = await this.googleIdentity.verify(credential);
    return this.issueSession(await this.users.findOrCreateGoogleAccount(identity));
  }

  private async issueSession(user: User): Promise<LoginResponseDto> {
    return {
      accessToken: await this.jwt.signAsync({ sub: String(user.id) }),
      tokenType: "Bearer",
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      user: UserResponseDto.fromEntity(user),
    };
  }
}
