import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/authenticated-request.ts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import { Roles } from "../auth/roles.decorator.ts";
import { RolesGuard } from "../auth/roles.guard.ts";
import { UserRole } from "../entities/enums.ts";
import { PaginationDto } from "../dtos/common/pagination.dto.ts";
import { CreateStaffAssignmentDto } from "../dtos/staff-assignments/create-staff-assignment.dto.ts";
import { StaffAssignmentsService } from "./staff-assignments.service.ts";

@Controller("staff-assignments")
@UseGuards(JwtAuthGuard, RolesGuard)
export class StaffAssignmentsController {
  constructor(private readonly assignments: StaffAssignmentsService) {}
  @Get("me")
  @Header("Cache-Control", "no-store")
  @Roles(UserRole.STAFF)
  findMine(
    @Req() request: AuthenticatedRequest,
    @Query() query: PaginationDto,
  ) {
    return this.assignments.findAll(query, request.user.id);
  }
  @Get()
  @Header("Cache-Control", "no-store")
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: PaginationDto) {
    return this.assignments.findAll(query);
  }
  @Post()
  @Header("Cache-Control", "no-store")
  @Roles(UserRole.ADMIN)
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateStaffAssignmentDto,
  ) {
    return this.assignments.create(request.user.id, dto);
  }
  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(204)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
  ) {
    return this.assignments.remove(request.user.id, id);
  }
}
