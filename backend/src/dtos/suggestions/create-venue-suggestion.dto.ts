import { OmitType } from "@nestjs/mapped-types";
import { CreateVenueDto } from "../venues/create-venue.dto.js";

// Ownership, PENDING status and review metadata are assigned by the service/database.
export class CreateVenueSuggestionDto extends OmitType(CreateVenueDto, [
  "isActive",
] as const) {}
