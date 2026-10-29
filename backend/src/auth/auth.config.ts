import type { ConfigService } from "@nestjs/config";
import type { JwtModuleOptions } from "@nestjs/jwt";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

export function jwtOptions(config: ConfigService): JwtModuleOptions {
  const secret = config.get<string>("JWT_SECRET");
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error(
      "JWT_SECRET must contain at least 32 bytes. Generate a random secret before enabling the database API.",
    );
  }

  return {
    secret,
    signOptions: {
      algorithm: "HS256",
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      issuer: "focusspot-api",
      audience: "focusspot-web",
    },
    verifyOptions: {
      algorithms: ["HS256"],
      issuer: "focusspot-api",
      audience: "focusspot-web",
    },
  };
}
