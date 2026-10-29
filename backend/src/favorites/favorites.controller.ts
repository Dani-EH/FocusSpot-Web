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

@Controller("favorites")
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}
  @Get()
  @Header("Cache-Control", "no-store")
  findMine(
    @Req() request: AuthenticatedRequest,
    @Query() query: PaginationDto,
  ) {
    return this.favorites.findMine(request.user.id, query);
  }
  @Post()
  @Header("Cache-Control", "no-store")
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateFavoriteDto) {
    return this.favorites.create(request.user.id, dto.venueId);
  }
  @Delete(":venueId")
  @HttpCode(204)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param("venueId", new ParseIntPipe()) venueId: number,
  ) {
    return this.favorites.remove(request.user.id, venueId);
  }
}
