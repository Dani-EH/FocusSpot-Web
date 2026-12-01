import { IsString, Length } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ChangePasswordDto {
  @IsString()
  @Length(1, 128)
  @ApiProperty({ format: "password", writeOnly: true })
  currentPassword!: string;

  @IsString()
  @Length(8, 128)
  @ApiProperty({ format: "password", writeOnly: true })
  newPassword!: string;
}
