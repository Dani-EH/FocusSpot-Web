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

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "../openapi/api-endpoint.ts";
import { StaffAssignmentResponseDto } from "../dtos/staff-assignments/staff-assignment-response.dto.ts";

@ApiTags("Staff assignments")
@Controller("staff-assignments")
@UseGuards(JwtAuthGuard, RolesGuard)
export class StaffAssignmentsController {
  constructor(private readonly assignments: StaffAssignmentsService) {}
  @Get("me")
  @ApiEndpoint({
    summary: "List your assignments to active venues",
    access: "Staff",
    pageOf: StaffAssignmentResponseDto,
    errors: { 400: "Invalid pagination." },
  })
  @Header("Cache-Control", "no-store")
  @Roles(UserRole.STAFF)
  findMine(
    @Req() request: AuthenticatedRequest,
    @Query() query: PaginationDto,
  ) {
    return this.assignments.findAll(query, request.user.id);
  }
  @Get()
  @ApiEndpoint({
    summary: "List all staff assignments",
    access: "Admin",
    pageOf: StaffAssignmentResponseDto,
    errors: { 400: "Invalid pagination." },
  })
  @Header("Cache-Control", "no-store")
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: PaginationDto) {
    return this.assignments.findAll(query);
  }
  @Post()
  @ApiEndpoint({
    summary: "Assign a staff account to an active venue",
    access: "Admin",
    status: 201,
    type: StaffAssignmentResponseDto,
    errors: {
      400: "Invalid account or venue ID.",
      404: "Account or active venue not found.",
      409: "Account is not staff or assignment already exists.",
    },
  })
  @Header("Cache-Control", "no-store")
  @Roles(UserRole.ADMIN)
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateStaffAssignmentDto,
  ) {
    return this.assignments.create(request.user.id, dto);
  }
  @Delete(":id")
  @ApiEndpoint({
    summary: "Revoke a staff assignment",
    access: "Admin",
    status: 204,
    id: "id",
    errors: { 404: "Assignment not found." },
  })
  @Roles(UserRole.ADMIN)
  @HttpCode(204)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
  ) {
    return this.assignments.remove(request.user.id, id);
  }
}
