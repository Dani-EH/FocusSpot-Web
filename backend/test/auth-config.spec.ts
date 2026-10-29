import "reflect-metadata";
import { ConfigService } from "@nestjs/config";
import { jwtOptions } from "../src/auth/auth.config.ts";

describe("JWT configuration", () => {
  it.each([undefined, "", "too-short"])(
    "rejects missing/short signing secrets: %s",
    (secret) => {
      expect(() =>
        jwtOptions(new ConfigService({ JWT_SECRET: secret })),
      ).toThrow("JWT_SECRET must contain at least 32 bytes");
    },
  );

  it("sets a short expiry and restricts signature, issuer and audience", () => {
    const options = jwtOptions(
      new ConfigService({
        JWT_SECRET: "test-only-secret-with-at-least-32-bytes",
      }),
    );
    expect(options.signOptions).toMatchObject({
      expiresIn: 900,
      algorithm: "HS256",
      issuer: "focusspot-api",
      audience: "focusspot-web",
    });
    expect(options.verifyOptions).toMatchObject({
      algorithms: ["HS256"],
      issuer: "focusspot-api",
      audience: "focusspot-web",
    });
  });
});
