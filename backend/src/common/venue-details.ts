import type { CreateVenueSuggestionDto } from "../dtos/suggestions/create-venue-suggestion.dto.ts";
import type { UpdateVenueSuggestionDto } from "../dtos/suggestions/update-venue-suggestion.dto.ts";
import { VenueType } from "../entities/enums.ts";
import type { Venue } from "../entities/Venue.ts";

type VenueDetails = Pick<
  Venue,
  | "name"
  | "type"
  | "description"
  | "address"
  | "city"
  | "hasWifi"
  | "hasPowerOutlets"
  | "imageUrl"
>;

export function newVenueDetails(dto: CreateVenueSuggestionDto): VenueDetails {
  return {
    name: dto.name.trim(),
    type: dto.type ?? VenueType.OTHER,
    description: dto.description?.trim() ?? null,
    address: dto.address.trim(),
    city: dto.city.trim(),
    hasWifi: dto.hasWifi ?? false,
    hasPowerOutlets: dto.hasPowerOutlets ?? false,
    imageUrl: dto.imageUrl?.trim() ?? null,
  };
}

export function venueDetailsPatch(
  dto: UpdateVenueSuggestionDto,
): Partial<VenueDetails> {
  const changes: Partial<VenueDetails> = {};
  if (dto.name !== undefined) changes.name = dto.name.trim();
  if (dto.type !== undefined) changes.type = dto.type;
  if (dto.description !== undefined)
    changes.description = dto.description?.trim() ?? null;
  if (dto.address !== undefined) changes.address = dto.address.trim();
  if (dto.city !== undefined) changes.city = dto.city.trim();
  if (dto.hasWifi !== undefined) changes.hasWifi = dto.hasWifi;
  if (dto.hasPowerOutlets !== undefined)
    changes.hasPowerOutlets = dto.hasPowerOutlets;
  if (dto.imageUrl !== undefined)
    changes.imageUrl = dto.imageUrl?.trim() ?? null;
  return changes;
}

export function unconfirmedConditions() {
  return {
    noiseLevel: null,
    crowdingLevel: null,
    availability: null,
    notes: null,
    confirmedById: null,
    confirmedAt: null,
  };
}
