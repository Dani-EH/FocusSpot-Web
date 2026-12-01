import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { LoginDto } from "../dtos/users/login.dto.ts";
import { GoogleLoginDto } from "../dtos/users/google-login.dto.ts";
import { AuthService } from "./auth.service.ts";

import { ApiTags } from "@nestjs/swagger";
import { ApiEndpoint } from "../openapi/api-endpoint.ts";
import { LoginResponseDto } from "../dtos/users/login-response.dto.ts";

@ApiTags("Authentication")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @ApiEndpoint({
    summary: "Sign in with email and password",
    type: LoginResponseDto,
    errors: {
      400: "Invalid request body.",
      401: "Invalid email or password.",
      429: "Login limit reached.",
    },
  })
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post("google")
  @ApiEndpoint({
    summary: "Sign in with a Google ID token",
    type: LoginResponseDto,
    errors: {
      400: "Malformed credential.",
      401: "Google identity verification failed.",
      409: "Email already belongs to an existing FocusSpot account.",
      429: "Login limit reached.",
      503: "Google sign-in is unavailable.",
    },
  })
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  loginWithGoogle(@Body() dto: GoogleLoginDto) {
    return this.auth.loginWithGoogle(dto.credential);
  }
}
