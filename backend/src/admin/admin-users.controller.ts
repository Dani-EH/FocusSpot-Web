import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/authenticated-request.ts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import { Roles } from "../auth/roles.decorator.ts";
import { RolesGuard } from "../auth/roles.guard.ts";
import { UserRole } from "../entities/enums.ts";
import { ListUsersDto } from "../dtos/users/list-users.dto.ts";
import { UpdateUserRoleDto } from "../dtos/users/update-user-role.dto.ts";
import { UsersService } from "../users/users.service.ts";
import { AdminUsersService } from "./admin-users.service.ts";

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "../openapi/api-endpoint.ts";
import { UserResponseDto } from "../dtos/users/user-response.dto.ts";

@ApiTags("Admin accounts")
@Controller("admin/users")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminUsersController {
  constructor(
    private readonly admin: AdminUsersService,
    private readonly users: UsersService,
  ) {}
  @Get()
  @ApiEndpoint({
    summary: "List accounts by role",
    access: "Admin",
    pageOf: UserResponseDto,
    errors: { 400: "Invalid role filter or pagination." },
  })
  @Header("Cache-Control", "no-store")
  findAll(@Query() query: ListUsersDto) {
    return this.admin.findAll(query);
  }
  @Get(":id")
  @ApiEndpoint({
    summary: "Read an account",
    access: "Admin",
    type: UserResponseDto,
    id: "id",
    errors: { 404: "Account not found." },
  })
  @Header("Cache-Control", "no-store")
  findOne(@Param("id", new ParseIntPipe()) id: number) {
    return this.users.findById(id);
  }
  @Patch(":id/role")
  @ApiEndpoint({
    summary: "Change an account’s role",
    access: "Admin",
    type: UserResponseDto,
    id: "id",
    errors: {
      400: "Invalid account ID or role.",
      404: "Account not found.",
      409: "The last administrator cannot be demoted.",
    },
  })
  @Header("Cache-Control", "no-store")
  changeRole(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.admin.changeRole(request.user.id, id, dto.role);
  }
}
