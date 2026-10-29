import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { QueryFailedError } from "typeorm";
import type { EntityManager } from "typeorm";
import { User } from "../entities/User.ts";
import type { UserRole } from "../entities/enums.ts";

export function isId(id: unknown): id is number {
  return typeof id === "number" && Number.isInteger(id) && id > 0 && id <= 2147483647;
}

export function requireId(id: number): void {
  if (!isId(id)) throw new BadRequestException("Invalid ID");
}

export function handleDuplicate(error: unknown, message: string): never {
  if (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === "23505"
  ) {
    throw new ConflictException(message);
  }
  throw error;
}

// Hold the account's current role stable until the privileged write commits.
export async function lockActor(
  manager: EntityManager,
  id: number,
  role?: UserRole,
): Promise<User> {
  requireId(id);
  const user = await manager
    .getRepository(User)
    .findOne({ where: { id }, lock: { mode: "pessimistic_read" } });
  if (!user || (role !== undefined && user.role !== role))
    throw new ForbiddenException("Insufficient permissions");
  return user;
}

// Serializes role changes and first-admin provisioning across backend processes.
export async function lockRoleChanges(manager: EntityManager): Promise<void> {
  await manager.query("SELECT pg_advisory_xact_lock(748210, 1)");
}
