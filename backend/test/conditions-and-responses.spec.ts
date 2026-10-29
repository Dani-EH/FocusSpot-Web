import "reflect-metadata";
import { instanceToPlain } from "class-transformer";
import {
  CONDITION_TTL_MS,
  getConditionFreshness,
} from "../src/common/condition-freshness.js";
import { UserResponseDto } from "../src/dtos/users/user-response.dto.js";
import { VenueConditionsResponseDto } from "../src/dtos/conditions/venue-conditions-response.dto.js";
import { User } from "../src/entities/User.ts";
import { Venue } from "../src/entities/Venue.ts";
import {
  Availability,
  ConditionFreshness,
  CrowdingLevel,
  NoiseLevel,
  UserRole,
} from "../src/entities/enums.ts";

const now = new Date("2026-10-17T12:00:00Z");

describe("condition freshness", () => {
  it.each([null, undefined, new Date("invalid"), new Date(now.getTime() + 1)])(
    "treats missing/invalid/future confirmations as unverified: %s",
    (confirmedAt) => {
      expect(getConditionFreshness(confirmedAt, now)).toBe(
        ConditionFreshness.UNVERIFIED,
      );
    },
  );

  it("expires at exactly one hour", () => {
    expect(getConditionFreshness(now, now)).toBe(ConditionFreshness.CURRENT);
    expect(
      getConditionFreshness(
        new Date(now.getTime() - CONDITION_TTL_MS + 1),
        now,
      ),
    ).toBe(ConditionFreshness.CURRENT);
    expect(
      getConditionFreshness(new Date(now.getTime() - CONDITION_TTL_MS), now),
    ).toBe(ConditionFreshness.STALE);
    expect(
      getConditionFreshness(
        new Date(now.getTime() - CONDITION_TTL_MS - 1),
        now,
      ),
    ).toBe(ConditionFreshness.STALE);
  });

  it("returns an explicit unverified response for a venue with no confirmation", () => {
    expect(VenueConditionsResponseDto.fromVenue(new Venue(), now)).toEqual({
      noiseLevel: null,
      crowdingLevel: null,
      availability: null,
      notes: null,
      confirmedAt: null,
      freshness: ConditionFreshness.UNVERIFIED,
    });
  });

  it("retains the original timestamp and values when a confirmation becomes stale", () => {
    const confirmedAt = new Date(now.getTime() - CONDITION_TTL_MS);
    const venue = Object.assign(new Venue(), {
      noiseLevel: NoiseLevel.QUIET,
      crowdingLevel: CrowdingLevel.LOW,
      availability: Availability.AVAILABLE,
      notes: "Upstairs",
      confirmedAt,
    });
    const result = VenueConditionsResponseDto.fromVenue(venue, now);
    expect(result).toMatchObject({
      noiseLevel: NoiseLevel.QUIET,
      confirmedAt,
      freshness: ConditionFreshness.STALE,
    });
    expect(venue.confirmedAt).toBe(confirmedAt);
  });

  it("does not renew confirmation freshness when other venue details are edited", () => {
    const confirmedAt = new Date(now.getTime() - CONDITION_TTL_MS);
    const venue = Object.assign(new Venue(), {
      confirmedAt,
      name: "Original name",
    });
    Object.assign(venue, { name: "Updated name", updatedAt: now });
    expect(VenueConditionsResponseDto.fromVenue(venue, now).freshness).toBe(
      ConditionFreshness.STALE,
    );
    expect(venue.confirmedAt).toBe(confirmedAt);
  });

  it("returns the latest values after conditions on the same venue are updated", () => {
    const venue = Object.assign(new Venue(), {
      noiseLevel: NoiseLevel.QUIET,
      crowdingLevel: CrowdingLevel.LOW,
      availability: Availability.AVAILABLE,
      confirmedAt: new Date(now.getTime() - CONDITION_TTL_MS),
    });
    Object.assign(venue, {
      noiseLevel: NoiseLevel.LOUD,
      crowdingLevel: CrowdingLevel.HIGH,
      availability: Availability.FULL,
      confirmedAt: now,
    });
    expect(VenueConditionsResponseDto.fromVenue(venue, now)).toMatchObject({
      noiseLevel: NoiseLevel.LOUD,
      crowdingLevel: CrowdingLevel.HIGH,
      availability: Availability.FULL,
      confirmedAt: now,
      freshness: ConditionFreshness.CURRENT,
    });
  });
});

describe("safe account responses", () => {
  const user = Object.assign(new User(), {
    id: 1,
    name: "Maya",
    email: "maya@example.com",
    phone: null,
    role: UserRole.USER,
    passwordHash: "sensitive-hash",
    createdAt: now,
    updatedAt: now,
    favorites: [],
    staffAssignments: [],
  });

  it("allowlists public fields even when a password hash and relations were loaded", () => {
    const response = UserResponseDto.fromEntity(user);
    expect(response).toMatchObject({
      id: user.id,
      email: user.email,
      role: UserRole.USER,
    });
    expect(JSON.stringify(response)).not.toContain("sensitive-hash");
    expect(response).not.toHaveProperty("passwordHash");
    expect(response).not.toHaveProperty("staffAssignments");
  });

  it("also excludes password hashes when using class-transformer serialization", () => {
    expect(instanceToPlain(user)).not.toHaveProperty("passwordHash");
  });
});
