import { IsEnum } from "class-validator";
import { UserRole } from "../../entities/enums.ts";

// For the ADMIN-guarded role route only; never use in public registration/profile updates.
export class UpdateUserRoleDto {
  @IsEnum(UserRole)
  role!: UserRole;
}
