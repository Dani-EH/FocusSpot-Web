import { IsInt, Max, Min } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { QueryNumber } from "./transforms.js";

export class PaginationDto {
  @QueryNumber()
  @IsInt()
  @Min(1)
  @Max(100000)
  @ApiPropertyOptional({
    type: "integer",
    default: 1,
    minimum: 1,
    maximum: 100000,
  })
  page: number = 1;

  @QueryNumber()
  @IsInt()
  @Min(1)
  @Max(100)
  @ApiPropertyOptional({
    type: "integer",
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  limit: number = 20;
}
