import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import { SuggestionStatus } from "../../entities/enums.ts";
import { Trim } from "../common/transforms.js";

// Admin only. Approval must create/link the venue and save the review in one transaction.
export class ReviewVenueSuggestionDto {
  @IsIn([SuggestionStatus.APPROVED, SuggestionStatus.REJECTED])
  status!: SuggestionStatus.APPROVED | SuggestionStatus.REJECTED;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  reviewNote?: string | null;
}
