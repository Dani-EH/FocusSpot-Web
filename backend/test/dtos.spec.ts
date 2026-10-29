import "reflect-metadata";
import { BadRequestException, ValidationPipe } from "@nestjs/common";
import type { Type } from "@nestjs/common";
import { CreateUserDto } from "../src/dtos/users/create-user.dto.js";
import { UpdateUserDto } from "../src/dtos/users/update-user.dto.js";
import { LoginDto } from "../src/dtos/users/login.dto.js";
import { ChangePasswordDto } from "../src/dtos/users/change-password.dto.js";
import { UpdateUserRoleDto } from "../src/dtos/users/update-user-role.dto.js";
import { CreateVenueDto } from "../src/dtos/venues/create-venue.dto.js";
import { UpdateVenueDto } from "../src/dtos/venues/update-venue.dto.js";
import { ListVenuesDto } from "../src/dtos/venues/list-venues.dto.js";
import { CreateFavoriteDto } from "../src/dtos/favorites/create-favorite.dto.js";
import { CreateVenueSuggestionDto } from "../src/dtos/suggestions/create-venue-suggestion.dto.js";
import { UpdateVenueSuggestionDto } from "../src/dtos/suggestions/update-venue-suggestion.dto.js";
import { ReviewVenueSuggestionDto } from "../src/dtos/suggestions/review-venue-suggestion.dto.js";
import { ListVenueSuggestionsDto } from "../src/dtos/suggestions/list-venue-suggestions.dto.js";
import { CreateStaffAssignmentDto } from "../src/dtos/staff-assignments/create-staff-assignment.dto.js";
import { UpdateVenueConditionsDto } from "../src/dtos/conditions/update-venue-conditions.dto.ts";
import {
  Availability,
  CrowdingLevel,
  NoiseLevel,
  SuggestionStatus,
  UserRole,
  VenueType,
} from "../src/entities/enums.ts";

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
const venueId = 1;
const userId = 2;
const account = {
  name: "  Maya  ",
  email: "  MAYA@EXAMPLE.COM  ",
  password: "  study time  ",
};
const venue = {
  name: "  Study Cafe  ",
  address: "  Hamra Street  ",
  city: "  Beirut  ",
};
const confirmation = {
  noiseLevel: NoiseLevel.QUIET,
  crowdingLevel: CrowdingLevel.LOW,
  availability: Availability.AVAILABLE,
};

async function parse<T>(
  dto: Type<T>,
  value: object,
  type: "body" | "query" = "body",
): Promise<T> {
  return pipe.transform(value, { metatype: dto, type });
}

describe("account DTOs", () => {
  it("normalizes names/emails without changing the password", async () => {
    const result = await parse(CreateUserDto, {
      ...account,
      phone: "  +96170123456  ",
    });
    expect(result).toMatchObject({
      name: "Maya",
      email: "maya@example.com",
      password: "  study time  ",
      phone: "+96170123456",
    });
  });

  it.each([
    { role: UserRole.ADMIN },
    { id: userId },
    { passwordHash: "client-controlled" },
    { createdAt: new Date().toISOString() },
    { staffAssignments: [] },
  ])(
    "rejects registration fields controlled by the server: %j",
    async (extra) => {
      await expect(
        parse(CreateUserDto, { ...account, ...extra }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it.each([
    { name: "   " },
    { name: "x".repeat(101) },
    { email: "bad-address" },
    { email: null },
    { password: "short" },
    { password: null },
    { password: "x".repeat(129) },
    { phone: "hello" },
    { phone: "70123456" },
  ])("rejects invalid registration data: %j", async (extra) => {
    await expect(
      parse(CreateUserDto, { ...account, ...extra }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("supports partial profile updates and clearing an optional phone", async () => {
    expect(await parse(UpdateUserDto, { phone: null })).toMatchObject({
      phone: null,
    });
    expect(
      await parse(UpdateUserDto, { email: " NEW@EXAMPLE.COM " }),
    ).toMatchObject({ email: "new@example.com" });
    expect(await parse(UpdateUserDto, {})).toBeInstanceOf(UpdateUserDto);
  });

  it.each([
    { name: null },
    { email: null },
    { role: UserRole.STAFF },
    { password: "new password" },
  ])("rejects invalid/protected profile changes: %j", async (input) => {
    await expect(parse(UpdateUserDto, input)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it("validates login and password-change input", async () => {
    expect(
      await parse(LoginDto, { email: account.email, password: "unchanged" }),
    ).toMatchObject({ email: "maya@example.com" });
    expect(
      await parse(ChangePasswordDto, {
        currentPassword: "old password",
        newPassword: "a new password",
      }),
    ).toBeInstanceOf(ChangePasswordDto);
    await expect(
      parse(LoginDto, { email: account.email, password: "" }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      parse(ChangePasswordDto, {
        currentPassword: "old",
        newPassword: "short",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("limits the separate administrative role DTO to known roles", async () => {
    expect(
      await parse(UpdateUserRoleDto, { role: UserRole.STAFF }),
    ).toMatchObject({ role: UserRole.STAFF });
    await expect(
      parse(UpdateUserRoleDto, { role: "OWNER" }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      parse(UpdateUserRoleDto, { role: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("venue and suggestion DTOs", () => {
  it("accepts venue details with address, city and boolean amenities", async () => {
    expect(
      await parse(CreateVenueDto, {
        ...venue,
        type: VenueType.CAFE,
        hasWifi: true,
        hasPowerOutlets: false,
        imageUrl: "https://example.com/cafe.jpg",
      }),
    ).toMatchObject({
      name: "Study Cafe",
      address: "Hamra Street",
      city: "Beirut",
      hasPowerOutlets: false,
    });
  });

  it.each([
    { name: "  " },
    { address: null },
    { city: "" },
    { type: "UNKNOWN" },
    { type: null },
    { latitude: 91 },
    { longitude: -181 },
    { latitude: "33.89" },
    { latitude: Infinity },
    { latitude: NaN },
    { hasWifi: "false" },
    { hasWifi: null },
    { hasPowerOutlets: 1 },
    { isActive: null },
    { imageUrl: "javascript:alert(1)" },
    { imageUrl: "ftp://example.com/photo.jpg" },
    { description: "x".repeat(5001) },
  ])("rejects invalid venue details: %j", async (extra) => {
    await expect(
      parse(CreateVenueDto, { ...venue, ...extra }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("only allows null for nullable update fields", async () => {
    expect(
      await parse(UpdateVenueDto, {
        description: null,
        imageUrl: null,
      }),
    ).toMatchObject({ description: null });
    expect(await parse(UpdateVenueDto, { isActive: false })).toMatchObject({
      isActive: false,
    });
    for (const field of [
      "name",
      "address",
      "city",
      "type",
      "hasWifi",
      "hasPowerOutlets",
      "isActive",
    ]) {
      await expect(
        parse(UpdateVenueDto, { [field]: null }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it("accepts ordinary suggestions and partial owner edits", async () => {
    expect(await parse(CreateVenueSuggestionDto, venue)).toBeInstanceOf(
      CreateVenueSuggestionDto,
    );
    expect(
      await parse(UpdateVenueSuggestionDto, { name: " New name " }),
    ).toMatchObject({ name: "New name" });
    await expect(
      parse(UpdateVenueSuggestionDto, { name: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([
    CreateVenueDto,
    UpdateVenueDto,
    CreateVenueSuggestionDto,
    UpdateVenueSuggestionDto,
  ])(
    "%s rejects coordinates that are not part of the address/city model",
    async (dto) => {
      await expect(
        parse(dto, { ...venue, latitude: 33.89, longitude: 35.5 }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it.each([
    { status: SuggestionStatus.APPROVED },
    { submittedById: userId },
    { reviewedById: userId },
    { approvedVenueId: venueId },
    { reviewedAt: new Date().toISOString() },
    { reviewNote: "approved by me" },
    { isActive: true },
  ])(
    "rejects injected suggestion ownership/review fields: %j",
    async (extra) => {
      await expect(
        parse(CreateVenueSuggestionDto, { ...venue, ...extra }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        parse(UpdateVenueSuggestionDto, extra),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it("only accepts final review decisions, without client review metadata", async () => {
    expect(
      await parse(ReviewVenueSuggestionDto, {
        status: SuggestionStatus.REJECTED,
        reviewNote: " Duplicate venue ",
      }),
    ).toMatchObject({ reviewNote: "Duplicate venue" });
    expect(
      await parse(ReviewVenueSuggestionDto, {
        status: SuggestionStatus.APPROVED,
      }),
    ).toBeInstanceOf(ReviewVenueSuggestionDto);
    await expect(
      parse(ReviewVenueSuggestionDto, { status: SuggestionStatus.PENDING }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      parse(ReviewVenueSuggestionDto, {
        status: SuggestionStatus.APPROVED,
        reviewedById: userId,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      parse(ReviewVenueSuggestionDto, {
        status: SuggestionStatus.REJECTED,
        reviewNote: "x".repeat(1001),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("query DTOs", () => {
  it.each([
    { noiseLevel: "QUIET", crowdingLevel: "LOW", availability: "AVAILABLE" },
    {
      noiseLevel: "MODERATE",
      crowdingLevel: "MODERATE",
      availability: "LIMITED",
    },
    { noiseLevel: "LOUD", crowdingLevel: "HIGH", availability: "FULL" },
  ])("accepts condition filters %j", async (input) => {
    expect(await parse(ListVenuesDto, input, "query")).toMatchObject(input);
  });

  it("provides pagination defaults and parses true/false query strings correctly", async () => {
    const defaults = await parse(ListVenuesDto, {}, "query");
    expect(defaults).toMatchObject({ page: 1, limit: 20 });
    expect(
      await parse(
        ListVenuesDto,
        {
          page: "2",
          limit: "10",
          hasWifi: "false",
          hasPowerOutlets: "true",
          search: " cafe ",
        },
        "query",
      ),
    ).toMatchObject({
      page: 2,
      limit: 10,
      hasWifi: false,
      hasPowerOutlets: true,
      search: "cafe",
    });
  });

  it.each([
    { page: "0" },
    { page: "-1" },
    { page: "1.5" },
    { page: "" },
    { page: null },
    { limit: "101" },
    { limit: "NaN" },
    { limit: null },
    { hasWifi: "yes" },
    { hasWifi: "" },
    { hasWifi: null },
    { hasWifi: ["true", "false"] },
    { search: "   " },
    { isActive: false },
    { noiseLevel: null },
    { noiseLevel: "quiet" },
    { noiseLevel: ["QUIET", "LOUD"] },
    { crowdingLevel: null },
    { crowdingLevel: "QUIET" },
    { crowdingLevel: ["LOW", "HIGH"] },
    { availability: null },
    { availability: "OPEN" },
    { availability: ["AVAILABLE", "FULL"] },
  ])("rejects invalid/unbounded public filters: %j", async (input) => {
    await expect(parse(ListVenuesDto, input, "query")).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it("validates review-list status filters", async () => {
    expect(
      await parse(
        ListVenueSuggestionsDto,
        { status: SuggestionStatus.PENDING, limit: "5" },
        "query",
      ),
    ).toMatchObject({ status: SuggestionStatus.PENDING, limit: 5 });
    await expect(
      parse(ListVenueSuggestionsDto, { status: "OTHER" }, "query"),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("favorite, staff assignment and condition DTOs", () => {
  it.each([0, -1, 1.5, 2147483648, "1", true, null, undefined, "a3b4c5d6-1234-4321-8123-123456789abc"])(
    "rejects non-integer or out-of-range body ID %s", async (id) => {
      await expect(parse(CreateFavoriteDto, { venueId: id })).rejects.toBeInstanceOf(BadRequestException);
      await expect(parse(CreateStaffAssignmentDto, { venueId, staffId: id })).rejects.toBeInstanceOf(BadRequestException);
      await expect(parse(CreateStaffAssignmentDto, { venueId: id, staffId: userId })).rejects.toBeInstanceOf(BadRequestException);
    },
  );
  it("validates integer IDs and prevents choosing the owner/granting actor", async () => {
    expect(await parse(CreateFavoriteDto, { venueId })).toBeInstanceOf(
      CreateFavoriteDto,
    );
    expect(
      await parse(CreateStaffAssignmentDto, { venueId, staffId: userId }),
    ).toBeInstanceOf(CreateStaffAssignmentDto);
    await expect(
      parse(CreateFavoriteDto, { venueId: "bad-id" }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      parse(CreateFavoriteDto, { venueId, userId }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      parse(CreateStaffAssignmentDto, {
        venueId,
        staffId: userId,
        assignedById: userId,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      parse(CreateStaffAssignmentDto, { venueId, staffId: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("requires all three condition values", async () => {
    expect(
      await parse(UpdateVenueConditionsDto, {
        ...confirmation,
        notes: " Quiet upstairs ",
      }),
    ).toMatchObject({ notes: "Quiet upstairs" });
    await expect(
      parse(UpdateVenueConditionsDto, {
        noiseLevel: NoiseLevel.QUIET,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([
    { confirmedById: userId },
    { confirmedAt: new Date().toISOString() },
    { freshness: "CURRENT" },
    { noiseLevel: "SILENT" },
    { crowdingLevel: null },
    { availability: "EMPTY" },
    { venueId: "not-a-uuid" },
    { venueId },
    { notes: "x".repeat(1001) },
  ])("rejects invalid or forged condition data: %j", async (extra) => {
    await expect(
      parse(UpdateVenueConditionsDto, { ...confirmation, ...extra }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([
    { noiseLevel: NoiseLevel.QUIET },
    { crowdingLevel: CrowdingLevel.LOW },
    { availability: Availability.AVAILABLE },
    { notes: "Confirmed by me" },
    { confirmedAt: new Date().toISOString() },
    { confirmedById: userId },
  ])(
    "keeps staff condition updates separate from ordinary venue edits: %j",
    async (extra) => {
      await expect(
        parse(CreateVenueDto, { ...venue, ...extra }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(parse(UpdateVenueDto, extra)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    },
  );
});
