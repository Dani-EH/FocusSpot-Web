import { IsEmail, IsString, Length, MaxLength } from "class-validator";
import { NormalizeEmail } from "../common/transforms.js";

export class LoginDto {
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(1, 128)
  password!: string;
}
