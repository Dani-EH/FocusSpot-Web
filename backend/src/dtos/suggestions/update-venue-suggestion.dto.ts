import { PartialType } from "@nestjs/mapped-types";
import { CreateVenueSuggestionDto } from "./create-venue-suggestion.dto.js";

// The service limits edits to the owner's PENDING suggestions.
export class UpdateVenueSuggestionDto extends PartialType(
  CreateVenueSuggestionDto,
  { skipNullProperties: false },
) {}
