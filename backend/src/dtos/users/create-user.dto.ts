import { IsString, Length } from "class-validator";
import { UserDetailsDto } from "./user-details.dto.js";

// Public registration: role and passwordHash are deliberately not accepted.
export class CreateUserDto extends UserDetailsDto {
  @IsString()
  @Length(8, 128)
  password!: string;
}
