import { UseGuards } from "@nestjs/common";
import { Args, Context, Mutation, Query, Resolver } from "@nestjs/graphql";
import type { AuthenticatedRequest } from "../auth/authenticated-request.ts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.ts";
import { PaginationDto } from "../dtos/common/pagination.dto.ts";
import { FavoritesService } from "./favorites.service.ts";

@Resolver()
@UseGuards(JwtAuthGuard)
export class FavoritesResolver {
  constructor(private readonly service: FavoritesService) {}

  @Query("favorites")
  favorites(@Context("req") req: AuthenticatedRequest, @Args("pagination") pagination: PaginationDto) {
    return this.service.findMine(req.user.id, pagination);
  }

  @Mutation("addFavorite")
  addFavorite(@Context("req") req: AuthenticatedRequest, @Args("venueId") venueId: number) {
    return this.service.create(req.user.id, venueId);
  }

  @Mutation("removeFavorite")
  async removeFavorite(@Context("req") req: AuthenticatedRequest, @Args("venueId") venueId: number) {
    await this.service.remove(req.user.id, venueId);
    return true;
  }
}
