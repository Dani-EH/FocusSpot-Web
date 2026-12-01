import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { GqlExecutionContext } from "@nestjs/graphql";
import type { GqlContextType } from "@nestjs/graphql";
import { isId } from "../common/persistence.ts";
import { UsersService } from "../users/users.service.ts";
import type { AuthenticatedRequest } from "./authenticated-request.ts";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.getType<GqlContextType>() === "graphql"
      ? GqlExecutionContext.create(context).getContext<{ req: AuthenticatedRequest }>().req
      : context.switchToHttp().getRequest<AuthenticatedRequest>();
    const match = request.headers.authorization?.match(
      /^Bearer ([A-Za-z0-9_.-]+)$/i,
    );
    if (!match?.[1]) throw new UnauthorizedException("Authentication required");

    let payload: { sub?: unknown };
    try {
      payload = await this.jwt.verifyAsync<{ sub?: unknown }>(match[1]);
    } catch {
      throw new UnauthorizedException("Invalid or expired access token");
    }
    const userId = typeof payload?.sub === "string" && /^[1-9]\d*$/.test(payload.sub)
      ? Number(payload.sub) : NaN;
    if (!isId(userId))
      throw new UnauthorizedException("Invalid access token");

    try {
      // Read the current account; privileges are never trusted from a token claim.
      request.user = await this.users.findById(userId);
    } catch (error: unknown) {
      if (error instanceof NotFoundException)
        throw new UnauthorizedException("Account no longer exists");
      throw error;
    }
    return true;
  }
}
