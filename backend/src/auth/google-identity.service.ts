import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { isEmail } from "class-validator";
import { OAuth2Client } from "google-auth-library";
import type { TokenPayload } from "google-auth-library";

@Injectable()
export class GoogleIdentityService {
  private readonly client = new OAuth2Client();

  constructor(private readonly config: ConfigService) {}

  async verify(credential: string) {
    const audience = this.config.get<string>("GOOGLE_CLIENT_ID")?.trim();
    if (!audience)
      throw new ServiceUnavailableException("Google sign-in is not configured");

    let claims: TokenPayload | undefined;
    try {
      const ticket = await this.client.verifyIdToken({ idToken: credential, audience });
      claims = ticket.getPayload();
    } catch {
      throw new UnauthorizedException("Google could not verify this sign-in. Try again.");
    }

    if (!claims?.sub || claims.sub.length > 255)
      throw new UnauthorizedException("Google did not provide an account identifier");

    const email = claims.email?.trim().toLowerCase();
    // Google is authoritative for Gmail and verified Google Workspace addresses.
    const trustedEmail =
      email && email.length <= 254 && isEmail(email) &&
      claims.email_verified === true && (email.endsWith("@gmail.com") || Boolean(claims.hd))
        ? email
        : null;

    return {
      subject: claims.sub,
      email: trustedEmail,
      name: (claims.name?.trim() || "FocusSpot user").slice(0, 100),
    };
  }
}
