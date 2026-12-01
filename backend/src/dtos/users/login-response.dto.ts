import { UserResponseDto } from "./user-response.dto.ts";
import { ApiProperty } from "@nestjs/swagger";

export class LoginResponseDto {
  @ApiProperty({
    description: "Paste this JWT into Swagger’s Authorize dialog.",
  })
  accessToken!: string;

  @ApiProperty({ enum: ["Bearer"] })
  tokenType!: "Bearer";

  @ApiProperty({
    type: "integer",
    description: "Lifetime in seconds.",
    example: 900,
  })
  expiresIn!: number;
  user!: UserResponseDto;
}
