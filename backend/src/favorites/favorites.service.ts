import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import type { Repository } from "typeorm";
import { Favorite } from "../entities/Favorite.ts";
import { Venue } from "../entities/Venue.ts";
import type { PaginationDto } from "../dtos/common/pagination.dto.ts";
import { FavoriteResponseDto } from "../dtos/favorites/favorite-response.dto.ts";
import { handleDuplicate, requireId } from "../common/persistence.ts";

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private readonly favorites: Repository<Favorite>,
    @InjectRepository(Venue) private readonly venues: Repository<Venue>,
  ) {}

  async findMine(userId: number, query: PaginationDto) {
    requireId(userId);
    const [items, total] = await this.favorites.findAndCount({
      where: { userId, venue: { isActive: true } },
      relations: { venue: true },
      order: { createdAt: "DESC", id: "ASC" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return {
      items: items.map(FavoriteResponseDto.fromEntity),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async create(userId: number, venueId: number): Promise<FavoriteResponseDto> {
    requireId(userId);
    requireId(venueId);
    const venue = await this.venues.findOneBy({ id: venueId, isActive: true });
    if (!venue) throw new NotFoundException("Venue not found");
    try {
      const favorite = await this.favorites.save(
        this.favorites.create({ userId, venueId }),
      );
      favorite.venue = venue;
      return FavoriteResponseDto.fromEntity(favorite);
    } catch (error: unknown) {
      handleDuplicate(error, "Venue is already in your favorites");
    }
  }

  async remove(userId: number, venueId: number): Promise<void> {
    requireId(userId);
    requireId(venueId);
    // Idempotent, owner-scoped removal also works when a venue has been hidden.
    await this.favorites.delete({ userId, venueId });
  }
}
