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
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import type { AuthenticatedRequest } from "../auth/authenticated-request.ts";
import { PaginationDto } from "../dtos/common/pagination.dto.ts";
import { CreateFavoriteDto } from "../dtos/favorites/create-favorite.dto.ts";
import { FavoritesService } from "./favorites.service.ts";

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "../openapi/api-endpoint.ts";
import { FavoriteResponseDto } from "../dtos/favorites/favorite-response.dto.ts";

@ApiTags("Favorites")
@Controller("favorites")
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}
  @Get()
  @ApiEndpoint({
    summary: "List your saved places",
    access: "Signed in",
    pageOf: FavoriteResponseDto,
    errors: { 400: "Invalid pagination." },
  })
  @Header("Cache-Control", "no-store")
  findMine(
    @Req() request: AuthenticatedRequest,
    @Query() query: PaginationDto,
  ) {
    return this.favorites.findMine(request.user.id, query);
  }
  @Post()
  @ApiEndpoint({
    summary: "Save an active venue",
    access: "Signed in",
    status: 201,
    type: FavoriteResponseDto,
    errors: {
      400: "Invalid venue ID.",
      404: "Venue is hidden or missing.",
      409: "Venue is already saved.",
    },
  })
  @Header("Cache-Control", "no-store")
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateFavoriteDto) {
    return this.favorites.create(request.user.id, dto.venueId);
  }
  @Delete(":venueId")
  @ApiEndpoint({
    summary: "Remove a saved place by venue ID",
    access: "Signed in",
    status: 204,
    id: "venueId",
  })
  @HttpCode(204)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param("venueId", new ParseIntPipe()) venueId: number,
  ) {
    return this.favorites.remove(request.user.id, venueId);
  }
}
