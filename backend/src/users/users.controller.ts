import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/authenticated-request.ts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import { CreateUserDto } from "../dtos/users/create-user.dto.ts";
import { UpdateUserDto } from "../dtos/users/update-user.dto.ts";
import { ChangePasswordDto } from "../dtos/users/change-password.dto.ts";
import { UsersService } from "./users.service.ts";

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "../openapi/api-endpoint.ts";
import { UserResponseDto } from "../dtos/users/user-response.dto.ts";

@ApiTags("Account")
@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post()
  @ApiEndpoint({
    summary: "Register a regular user",
    status: 201,
    type: UserResponseDto,
    errors: {
      400: "Invalid registration fields.",
      409: "Email already in use.",
      429: "Registration limit reached.",
    },
  })
  @Header("Cache-Control", "no-store")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  register(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Get("me")
  @ApiEndpoint({
    summary: "Read your profile",
    access: "Signed in",
    type: UserResponseDto,
  })
  @Header("Cache-Control", "no-store")
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() request: AuthenticatedRequest) {
    return request.user;
  }

  @Patch("me")
  @ApiEndpoint({
    summary: "Update your profile",
    access: "Signed in",
    type: UserResponseDto,
    errors: {
      400: "Invalid profile fields or a Google email change.",
      409: "Email already in use.",
    },
  })
  @Header("Cache-Control", "no-store")
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateUserDto,
  ) {
    if (
      request.user.signInMethod === "google" &&
      dto.email !== undefined &&
      dto.email !== request.user.email
    ) {
      throw new BadRequestException("This account uses its Google email");
    }
    return this.users.updateProfile(request.user.id, dto);
  }

  @Patch("me/password")
  @ApiEndpoint({
    summary: "Change your password",
    access: "Signed in",
    status: 204,
    errors: {
      400: "Invalid password fields or a Google-only account.",
      401: "Missing or invalid access token, or incorrect current password.",
      409: "Password changed during this request.",
      429: "Password change limit reached.",
    },
  })
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  @UseGuards(JwtAuthGuard, ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  changePassword(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.users.changePassword(request.user.id, dto);
  }
}
