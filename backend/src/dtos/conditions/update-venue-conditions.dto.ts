import { ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  NotEquals,
} from "class-validator";
import {
  Availability,
  CrowdingLevel,
  NoiseLevel,
} from "../../entities/enums.ts";
import { Trim } from "../common/transforms.ts";
import { BUSY_TIMES_SIMULATED_NOTE } from "../../venues/busy-times.ts";

// The venue ID belongs in the route. The staff service checks the caller's
// assignment and sets confirmedById/confirmedAt from trusted values.
export class UpdateVenueConditionsDto {
  @IsEnum(NoiseLevel)
  noiseLevel!: NoiseLevel;

  @IsOptional()
  @IsInt()
  @Min(-100)
  @Max(0)
  @ApiPropertyOptional({
    type: "integer",
    nullable: true,
    minimum: -100,
    maximum: 0,
    description:
      "Optional microphone reading in dBFS, relative to digital full scale.",
  })
  noiseSampleDbfs?: number | null;

  @IsEnum(CrowdingLevel)
  crowdingLevel!: CrowdingLevel;

  @IsEnum(Availability)
  availability!: Availability;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  @NotEquals(BUSY_TIMES_SIMULATED_NOTE)
  notes?: string | null;
}
