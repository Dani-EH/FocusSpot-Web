import { IsEnum, ValidateIf } from "class-validator";
import { SuggestionStatus } from "../../entities/enums.ts";
import { PaginationDto } from "../common/pagination.dto.js";

export class ListVenueSuggestionsDto extends PaginationDto {
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(SuggestionStatus)
  status?: SuggestionStatus;
}
