import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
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
import { CreateVenueSuggestionDto } from "../dtos/suggestions/create-venue-suggestion.dto.ts";
import { UpdateVenueSuggestionDto } from "../dtos/suggestions/update-venue-suggestion.dto.ts";
import { ReviewVenueSuggestionDto } from "../dtos/suggestions/review-venue-suggestion.dto.ts";
import { ListVenueSuggestionsDto } from "../dtos/suggestions/list-venue-suggestions.dto.ts";
import { SuggestionsService } from "./suggestions.service.ts";

@Controller("suggestions")
@UseGuards(JwtAuthGuard)
export class SuggestionsController {
  constructor(private readonly suggestions: SuggestionsService) {}
  @Get()
  @Header("Cache-Control", "no-store")
  findMine(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListVenueSuggestionsDto,
  ) {
    return this.suggestions.findAll(query, request.user.id);
  }
  @Get("manage")
  @Header("Cache-Control", "no-store")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  manage(@Query() query: ListVenueSuggestionsDto) {
    return this.suggestions.findAll(query);
  }
  @Get("manage/:id")
  @Header("Cache-Control", "no-store")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  manageOne(@Param("id", new ParseIntPipe()) id: number) {
    return this.suggestions.findOne(id);
  }
  @Get(":id")
  @Header("Cache-Control", "no-store")
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
  ) {
    return this.suggestions.findOne(id, request.user.id);
  }
  @Post()
  @Header("Cache-Control", "no-store")
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateVenueSuggestionDto,
  ) {
    return this.suggestions.create(request.user.id, dto);
  }
  @Patch(":id")
  @Header("Cache-Control", "no-store")
  update(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateVenueSuggestionDto,
  ) {
    return this.suggestions.update(request.user.id, id, dto);
  }
  @Delete(":id")
  @HttpCode(204)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
  ) {
    return this.suggestions.remove(request.user.id, id);
  }
  @Patch(":id/review")
  @Header("Cache-Control", "no-store")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  review(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: ReviewVenueSuggestionDto,
  ) {
    return this.suggestions.review(request.user.id, id, dto);
  }
}
