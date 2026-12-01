import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthController } from "../auth/auth.controller.ts";
import { AuthService } from "../auth/auth.service.ts";
import { GoogleIdentityService } from "../auth/google-identity.service.ts";
import { jwtOptions } from "../auth/auth.config.ts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import { RolesGuard } from "../auth/roles.guard.ts";
import { User } from "../entities/User.ts";
import { PasswordService } from "./password.service.ts";
import { UsersService } from "./users.service.ts";
import { UsersController } from "./users.controller.ts";

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([User]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: jwtOptions,
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 5 }]),
  ],
  controllers: [UsersController, AuthController],
  providers: [
    UsersService,
    PasswordService,
    AuthService,
    GoogleIdentityService,
    JwtAuthGuard,
    RolesGuard,
    ThrottlerGuard,
  ],
  exports: [UsersService, PasswordService, JwtAuthGuard, RolesGuard, JwtModule],
})
export class UsersModule {}
