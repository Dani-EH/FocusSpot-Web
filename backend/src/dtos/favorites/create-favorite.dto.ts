import { IsInt, Min, Max } from "class-validator";

export class CreateFavoriteDto {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  venueId!: number;

  // userId must come from the authenticated user, never the request body.
}
