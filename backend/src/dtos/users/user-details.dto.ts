import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from "class-validator";
import { NormalizeEmail, Trim } from "../common/transforms.js";

export class UserDetailsDto {
  @Trim()
  @IsString()
  @Length(1, 100)
  name!: string;

  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, {
    message: "phone must use international format, for example +96170123456",
  })
  phone?: string | null;
}
