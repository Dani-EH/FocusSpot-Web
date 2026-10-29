import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import {
  Availability,
  CrowdingLevel,
  NoiseLevel,
} from "../../entities/enums.ts";
import { Trim } from "../common/transforms.ts";

// The venue ID belongs in the route. The staff service checks the caller's
// assignment and sets confirmedById/confirmedAt from trusted values.
export class UpdateVenueConditionsDto {
  @IsEnum(NoiseLevel)
  noiseLevel!: NoiseLevel;

  @IsEnum(CrowdingLevel)
  crowdingLevel!: CrowdingLevel;

  @IsEnum(Availability)
  availability!: Availability;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
