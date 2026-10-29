import type { Venue } from "../../entities/Venue.ts";
import type {
  Availability,
  ConditionFreshness,
  CrowdingLevel,
  NoiseLevel,
} from "../../entities/enums.ts";
import { getConditionFreshness } from "../../common/condition-freshness.ts";

export class VenueConditionsResponseDto {
  noiseLevel!: NoiseLevel | null;
  crowdingLevel!: CrowdingLevel | null;
  availability!: Availability | null;
  notes!: string | null;
  confirmedAt!: Date | null;
  freshness!: ConditionFreshness;

  static fromVenue(
    venue: Venue,
    now: Date = new Date(),
  ): VenueConditionsResponseDto {
    return Object.assign(new VenueConditionsResponseDto(), {
      noiseLevel: venue.noiseLevel ?? null,
      crowdingLevel: venue.crowdingLevel ?? null,
      availability: venue.availability ?? null,
      notes: venue.notes ?? null,
      confirmedAt: venue.confirmedAt ?? null,
      freshness: getConditionFreshness(venue.confirmedAt, now),
    });
  }
}
