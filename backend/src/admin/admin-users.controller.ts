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

@Controller("admin/users")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminUsersController {
  constructor(
    private readonly admin: AdminUsersService,
    private readonly users: UsersService,
  ) {}
  @Get()
  @Header("Cache-Control", "no-store")
  findAll(@Query() query: ListUsersDto) {
    return this.admin.findAll(query);
  }
  @Get(":id")
  @Header("Cache-Control", "no-store")
  findOne(@Param("id", new ParseIntPipe()) id: number) {
    return this.users.findById(id);
  }
  @Patch(":id/role")
  @Header("Cache-Control", "no-store")
  changeRole(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.admin.changeRole(request.user.id, id, dto.role);
  }
}
