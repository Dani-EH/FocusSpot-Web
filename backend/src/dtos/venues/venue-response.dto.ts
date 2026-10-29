import type { Venue } from "../../entities/Venue.ts";
import type { VenueType } from "../../entities/enums.ts";
import { VenueConditionsResponseDto } from "../conditions/venue-conditions-response.dto.ts";

export class VenueResponseDto {
  id!: number;
  name!: string;
  type!: VenueType;
  description!: string | null;
  address!: string;
  city!: string;
  hasWifi!: boolean;
  hasPowerOutlets!: boolean;
  imageUrl!: string | null;
  isActive!: boolean;
  conditions!: VenueConditionsResponseDto;
  createdAt!: Date;
  updatedAt!: Date;

  static fromEntity(venue: Venue): VenueResponseDto {
    return Object.assign(new VenueResponseDto(), {
      id: venue.id,
      name: venue.name,
      type: venue.type,
      description: venue.description,
      address: venue.address,
      city: venue.city,
      hasWifi: venue.hasWifi,
      hasPowerOutlets: venue.hasPowerOutlets,
      imageUrl: venue.imageUrl,
      isActive: venue.isActive,
      conditions: VenueConditionsResponseDto.fromVenue(venue),
      createdAt: venue.createdAt,
      updatedAt: venue.updatedAt,
    });
  }
}

export class VenueListResponseDto {
  items!: VenueResponseDto[];
  total!: number;
  page!: number;
  limit!: number;
}
