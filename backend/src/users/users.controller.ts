import {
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

@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post()
  @Header("Cache-Control", "no-store")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  register(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Get("me")
  @Header("Cache-Control", "no-store")
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() request: AuthenticatedRequest) {
    return request.user;
  }

  @Patch("me")
  @Header("Cache-Control", "no-store")
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateUserDto,
  ) {
    return this.users.updateProfile(request.user.id, dto);
  }

  @Patch("me/password")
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
