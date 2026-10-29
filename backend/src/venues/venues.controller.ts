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

@Controller("venues")
export class VenuesController {
  constructor(private readonly venues: VenuesService) {}

  @Get()
  findAll(@Query() query: ListVenuesDto) {
    return this.venues.findAll(query);
  }

  @Get("manage")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  manage(@Query() query: ListVenuesDto) {
    return this.venues.findAll(query, true);
  }

  @Get(":id")
  findOne(@Param("id", new ParseIntPipe()) id: number) {
    return this.venues.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateVenueDto) {
    return this.venues.create(dto);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateVenueDto,
  ) {
    return this.venues.update(id, dto);
  }
}
