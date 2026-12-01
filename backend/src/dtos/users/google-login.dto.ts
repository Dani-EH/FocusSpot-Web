import { IsJWT, IsString, MaxLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class GoogleLoginDto {
  @IsString()
  @IsJWT()
  @MaxLength(8192)
  @ApiProperty({ description: "Google Identity Services ID token.", writeOnly: true })
  credential!: string;
}
