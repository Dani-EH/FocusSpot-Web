import { PartialType } from "@nestjs/mapped-types";
import { UserDetailsDto } from "./user-details.dto.js";

// Only nullable fields (phone) can be explicitly cleared with null.
export class UpdateUserDto extends PartialType(UserDetailsDto, {
  skipNullProperties: false,
}) {}
