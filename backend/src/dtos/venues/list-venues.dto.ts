import {
  IsBoolean,
  IsEnum,
  IsString,
  Length,
  ValidateIf,
} from "class-validator";
import {
  Availability,
  CrowdingLevel,
  NoiseLevel,
  VenueType,
} from "../../entities/enums.ts";
import { PaginationDto } from "../common/pagination.dto.js";
import { QueryBoolean, Trim } from "../common/transforms.js";

export class ListVenuesDto extends PaginationDto {
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Trim()
  @IsString()
  @Length(1, 150)
  search?: string;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Trim()
  @IsString()
  @Length(1, 100)
  city?: string;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(VenueType)
  type?: VenueType;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(NoiseLevel)
  noiseLevel?: NoiseLevel;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(CrowdingLevel)
  crowdingLevel?: CrowdingLevel;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(Availability)
  availability?: Availability;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @QueryBoolean()
  @IsBoolean()
  hasWifi?: boolean;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @QueryBoolean()
  @IsBoolean()
  hasPowerOutlets?: boolean;
}
