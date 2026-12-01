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

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "../openapi/api-endpoint.ts";
import { VenueSuggestionResponseDto } from "../dtos/suggestions/venue-suggestion-response.dto.ts";

@ApiTags("Suggestions")
@Controller("suggestions")
@UseGuards(JwtAuthGuard)
export class SuggestionsController {
  constructor(private readonly suggestions: SuggestionsService) {}
  @Get()
  @ApiEndpoint({
    summary: "List your suggestions",
    access: "Signed in",
    pageOf: VenueSuggestionResponseDto,
    errors: { 400: "Invalid status filter or pagination." },
  })
  @Header("Cache-Control", "no-store")
  findMine(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListVenueSuggestionsDto,
  ) {
    return this.suggestions.findAll(query, request.user.id);
  }
  @Get("manage")
  @ApiEndpoint({
    summary: "List all suggestions for review",
    access: "Admin",
    pageOf: VenueSuggestionResponseDto,
    errors: { 400: "Invalid status filter or pagination." },
  })
  @Header("Cache-Control", "no-store")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  manage(@Query() query: ListVenueSuggestionsDto) {
    return this.suggestions.findAll(query);
  }
  @Get("manage/:id")
  @ApiEndpoint({
    summary: "Read a suggestion for review",
    access: "Admin",
    type: VenueSuggestionResponseDto,
    id: "id",
    errors: { 404: "Suggestion not found." },
  })
  @Header("Cache-Control", "no-store")
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  manageOne(@Param("id", new ParseIntPipe()) id: number) {
    return this.suggestions.findOne(id);
  }
  @Get(":id")
  @ApiEndpoint({
    summary: "Read your suggestion",
    access: "Owner",
    type: VenueSuggestionResponseDto,
    id: "id",
    errors: { 404: "Suggestion not found for this account." },
  })
  @Header("Cache-Control", "no-store")
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
  ) {
    return this.suggestions.findOne(id, request.user.id);
  }
  @Post()
  @ApiEndpoint({
    summary: "Submit a venue suggestion",
    access: "Signed in",
    status: 201,
    type: VenueSuggestionResponseDto,
    errors: { 400: "Invalid suggestion fields." },
  })
  @Header("Cache-Control", "no-store")
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateVenueSuggestionDto,
  ) {
    return this.suggestions.create(request.user.id, dto);
  }
  @Patch(":id")
  @ApiEndpoint({
    summary: "Edit your pending suggestion",
    access: "Owner",
    type: VenueSuggestionResponseDto,
    id: "id",
    errors: {
      400: "Invalid suggestion ID or fields.",
      404: "Suggestion not found for this account.",
      409: "Reviewed suggestions cannot be edited.",
    },
  })
  @Header("Cache-Control", "no-store")
  update(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
    @Body() dto: UpdateVenueSuggestionDto,
  ) {
    return this.suggestions.update(request.user.id, id, dto);
  }
  @Delete(":id")
  @ApiEndpoint({
    summary: "Withdraw your pending suggestion",
    access: "Owner",
    status: 204,
    id: "id",
    errors: {
      404: "Suggestion not found for this account.",
      409: "Reviewed suggestions cannot be withdrawn.",
    },
  })
  @HttpCode(204)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseIntPipe()) id: number,
  ) {
    return this.suggestions.remove(request.user.id, id);
  }
  @Patch(":id/review")
  @ApiEndpoint({
    summary: "Approve or reject a pending suggestion",
    access: "Admin",
    type: VenueSuggestionResponseDto,
    id: "id",
    errors: {
      400: "Invalid suggestion ID or review fields.",
      404: "Suggestion not found.",
      409: "Suggestion has already been reviewed.",
    },
  })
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
