import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  MaxLength,
  ValidateIf,
} from "class-validator";
import { VenueType } from "../../entities/enums.ts";
import { Trim } from "../common/transforms.js";

// Direct venue creation is reserved for admins. Users submit VenueSuggestions instead.
export class CreateVenueDto {
  @Trim()
  @IsString()
  @Length(1, 150)
  name!: string;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(VenueType)
  type?: VenueType;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @Trim()
  @IsString()
  @Length(1, 255)
  address!: string;

  @Trim()
  @IsString()
  @Length(1, 100)
  city!: string;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  hasWifi?: boolean;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  hasPowerOutlets?: boolean;

  @IsOptional()
  @Trim()
  @IsUrl({ protocols: ["http", "https"], require_protocol: true })
  @MaxLength(2048)
  imageUrl?: string | null;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
