import { IsInt, Max, Min } from "class-validator";
import { QueryNumber } from "./transforms.js";

export class PaginationDto {
  @QueryNumber()
  @IsInt()
  @Min(1)
  @Max(100000)
  page: number = 1;

  @QueryNumber()
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}
