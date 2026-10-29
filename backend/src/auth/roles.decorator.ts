import { SetMetadata } from "@nestjs/common";
import type { UserRole } from "../entities/enums.ts";

export const ROLES_KEY = "focusspot:roles";
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
