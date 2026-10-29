import type { Favorite } from "../../entities/Favorite.ts";
import { VenueResponseDto } from "../venues/venue-response.dto.ts";

export class FavoriteResponseDto {
  id!: number;
  venue!: VenueResponseDto;
  createdAt!: Date;

  static fromEntity(favorite: Favorite): FavoriteResponseDto {
    return Object.assign(new FavoriteResponseDto(), {
      id: favorite.id,
      venue: VenueResponseDto.fromEntity(favorite.venue),
      createdAt: favorite.createdAt,
    });
  }
}
