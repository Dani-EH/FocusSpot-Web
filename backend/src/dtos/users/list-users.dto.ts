import { IsEnum, ValidateIf } from "class-validator";
import { UserRole } from "../../entities/enums.ts";
import { PaginationDto } from "../common/pagination.dto.ts";

export class ListUsersDto extends PaginationDto {
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(UserRole)
  role?: UserRole;
}
