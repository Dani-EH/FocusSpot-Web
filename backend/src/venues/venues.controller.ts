import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import { Roles } from "../auth/roles.decorator.ts";
import { RolesGuard } from "../auth/roles.guard.ts";
import { CreateVenueDto } from "../dtos/venues/create-venue.dto.ts";
import { ListVenuesDto } from "../dtos/venues/list-venues.dto.ts";
import { UpdateVenueDto } from "../dtos/venues/update-venue.dto.ts";
import { UserRole } from "../entities/enums.ts";
import { VenuesService } from "./venues.service.ts";

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "../openapi/api-endpoint.ts";
import { VenueResponseDto } from "../dtos/venues/venue-response.dto.ts";
import { BusyTimesResponseDto } from "../dtos/venues/busy-times-response.dto.ts";

@ApiTags("Venues")
@Controller("venues")
export class VenuesController {
  constructor(private readonly venues: VenuesService) {}

  @Get()
  @ApiEndpoint({
    summary: "Browse active venues",
    pageOf: VenueResponseDto,
    errors: { 400: "Invalid filters or pagination." },
  })
  findAll(@Query() query: ListVenuesDto) {
    return this.venues.findAll(query);
  }

  @Get("manage")
  @ApiEndpoint({
    summary: "List active and hidden venues",
    access: "Admin",
    pageOf: VenueResponseDto,
    errors: { 400: "Invalid filters or pagination." },
  })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  manage(@Query() query: ListVenuesDto) {
    return this.venues.findAll(query, true);
  }

  @Get(":id")
  @ApiEndpoint({
    summary: "Read an active venue and its latest conditions",
    type: VenueResponseDto,
    id: "id",
    errors: { 404: "Venue is hidden or missing." },
  })
  findOne(@Param("id", new ParseIntPipe()) id: number) {
    return this.venues.findOne(id);
  }

  @Get(":id/busy-times")
  @ApiEndpoint({
    summary: "Read typical busy times for a venue",
    type: BusyTimesResponseDto,
    id: "id",
    errors: { 404: "Venue is hidden or missing." },
  })
  getBusyTimes(@Param("id", new ParseIntPipe()) id: number) {
    return this.venues.getBusyTimes(id);
  }

  @Post()
  @ApiEndpoint({
    summary: "Create a venue",
    access: "Admin",
    status: 201,
    type: VenueResponseDto,
    errors: { 400: "Invalid venue fields." },
  })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateVenueDto) {
    return this.venues.create(dto);
  }

  @Patch(":id")
  @ApiEndpoint({
    summary: "Edit, hide or reactivate a venue",
    access: "Admin",
    type: VenueResponseDto,
    id: "id",
    errors: { 400: "Invalid venue ID or fields.", 404: "Venue not found." },
  })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateVenueDto,
  ) {
    return this.venues.update(id, dto);
  }
}
