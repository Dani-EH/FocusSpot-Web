import { IsEmail, IsString, Length, MaxLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { NormalizeEmail } from "../common/transforms.js";

export class LoginDto {
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(1, 128)
  @ApiProperty({ format: "password", writeOnly: true })
  password!: string;
}
