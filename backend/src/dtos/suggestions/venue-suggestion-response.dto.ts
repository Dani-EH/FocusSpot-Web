import type { VenueSuggestion } from "../../entities/VenueSuggestion.ts";
import type { SuggestionStatus, VenueType } from "../../entities/enums.ts";

export class VenueSuggestionResponseDto {
  id!: number;
  name!: string;
  type!: VenueType;
  description!: string | null;
  address!: string;
  city!: string;
  hasWifi!: boolean;
  hasPowerOutlets!: boolean;
  imageUrl!: string | null;
  submittedById!: number | null;
  status!: SuggestionStatus;
  reviewedById!: number | null;
  reviewedAt!: Date | null;
  reviewNote!: string | null;
  approvedVenueId!: number | null;
  createdAt!: Date;
  updatedAt!: Date;

  static fromEntity(suggestion: VenueSuggestion): VenueSuggestionResponseDto {
    return Object.assign(new VenueSuggestionResponseDto(), {
      id: suggestion.id,
      name: suggestion.name,
      type: suggestion.type,
      description: suggestion.description,
      address: suggestion.address,
      city: suggestion.city,
      hasWifi: suggestion.hasWifi,
      hasPowerOutlets: suggestion.hasPowerOutlets,
      imageUrl: suggestion.imageUrl,
      submittedById: suggestion.submittedById,
      status: suggestion.status,
      reviewedById: suggestion.reviewedById,
      reviewedAt: suggestion.reviewedAt,
      reviewNote: suggestion.reviewNote,
      approvedVenueId: suggestion.approvedVenueId,
      createdAt: suggestion.createdAt,
      updatedAt: suggestion.updatedAt,
    });
  }
}
