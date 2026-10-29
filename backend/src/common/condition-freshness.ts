import { ConditionFreshness } from "../entities/enums.ts";

export const CONDITION_TTL_MS = 60 * 60 * 1000;

export function getConditionFreshness(
  confirmedAt: Date | null | undefined,
  now: Date = new Date(),
): ConditionFreshness {
  if (!confirmedAt) return ConditionFreshness.UNVERIFIED;

  const age = now.getTime() - confirmedAt.getTime();
  if (!Number.isFinite(age) || age < 0) return ConditionFreshness.UNVERIFIED;

  return age >= CONDITION_TTL_MS
    ? ConditionFreshness.STALE
    : ConditionFreshness.CURRENT;
}
