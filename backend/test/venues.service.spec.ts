import "reflect-metadata";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { ILike } from "typeorm";
import type { Repository } from "typeorm";
import { ListVenuesDto } from "../src/dtos/venues/list-venues.dto.ts";
import { Venue } from "../src/entities/Venue.ts";
import {
  Availability,
  CrowdingLevel,
  NoiseLevel,
  VenueType,
} from "../src/entities/enums.ts";
import { VenuesService } from "../src/venues/venues.service.ts";

const id = 1;
const details = {
  name: " Study Cafe ",
  address: " Hamra Street ",
  city: " Beirut ",
};
const confirmedAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
const makeVenue = () =>
  Object.assign(new Venue(), {
    id,
    name: "Study Cafe",
    address: "Hamra Street",
    city: "Beirut",
    type: VenueType.CAFE,
    description: null,
    imageUrl: null,
    isActive: true,
    hasWifi: true,
    hasPowerOutlets: false,
    noiseLevel: NoiseLevel.QUIET,
    crowdingLevel: CrowdingLevel.LOW,
    availability: Availability.AVAILABLE,
    notes: "Quiet upstairs",
    confirmedById: 2,
    confirmedAt,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

describe("venue service", () => {
  let service: VenuesService;
  let venue: Venue;
  let repository: {
    findAndCount: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    venue = makeVenue();
    repository = {
      findAndCount: vi.fn().mockResolvedValue([[venue], 1]),
      findOneBy: vi.fn().mockResolvedValue(venue),
      create: vi.fn((input) => Object.assign(new Venue(), input)),
      save: vi.fn(async (input) =>
        Object.assign(input, {
          id,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ),
      update: vi.fn(async (_criteria, changes) => {
        Object.assign(venue, changes);
        return { affected: 1 };
      }),
    };
    service = new VenuesService(repository as unknown as Repository<Venue>);
  });

  it("scopes public lists, paginates and keeps false amenity filters", async () => {
    const result = await service.findAll(
      Object.assign(new ListVenuesDto(), {
        page: 2,
        limit: 5,
        search: " 50%_cafe\\ ",
        city: " Beirut ",
        type: VenueType.CAFE,
        noiseLevel: NoiseLevel.QUIET,
        crowdingLevel: CrowdingLevel.LOW,
        availability: Availability.AVAILABLE,
        hasWifi: false,
        hasPowerOutlets: true,
      }),
    );
    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: {
        isActive: true,
        name: ILike("%50\\%\\_cafe\\\\%"),
        city: ILike("Beirut"),
        type: VenueType.CAFE,
        noiseLevel: NoiseLevel.QUIET,
        crowdingLevel: CrowdingLevel.LOW,
        availability: Availability.AVAILABLE,
        hasWifi: false,
        hasPowerOutlets: true,
      },
      order: { name: "ASC", id: "ASC" },
      skip: 5,
      take: 5,
    });
    expect(result).toMatchObject({ total: 1, page: 2, limit: 5 });
    expect(result.items[0].conditions).toMatchObject({
      freshness: "STALE",
      confirmedAt,
    });
  });

  it("includes inactive records only for the management list", async () => {
    await service.findAll(new ListVenuesDto(), true);
    expect(repository.findAndCount.mock.calls[0][0].where).not.toHaveProperty(
      "isActive",
    );
  });

  it("only looks up active public venues and returns a safe response", async () => {
    Object.assign(venue, {
      confirmedBy: { passwordHash: "secret" },
      staffAssignments: [{ staffId: "private" }],
    });
    const result = await service.findOne(id);
    expect(repository.findOneBy).toHaveBeenCalledWith({ id, isActive: true });
    expect(result).not.toHaveProperty("confirmedBy");
    expect(result).not.toHaveProperty("staffAssignments");
    expect(JSON.stringify(result)).not.toContain("secret");
  });

  it("creates normalized unverified venues with server-controlled defaults", async () => {
    const result = await service.create(
      Object.assign({}, details, {
        confirmedAt,
        confirmedById: "injected",
        noiseLevel: NoiseLevel.LOUD,
        staffAssignments: [{ staffId: "injected" }],
        id: "injected",
      }),
    );
    expect(repository.create).toHaveBeenCalledWith({
      name: "Study Cafe",
      address: "Hamra Street",
      city: "Beirut",
      type: VenueType.OTHER,
      description: null,
      imageUrl: null,
      hasWifi: false,
      hasPowerOutlets: false,
      isActive: true,
      noiseLevel: null,
      crowdingLevel: null,
      availability: null,
      notes: null,
      confirmedById: null,
      confirmedAt: null,
    });
    expect(result.conditions).toMatchObject({
      freshness: "UNVERIFIED",
      confirmedAt: null,
    });
  });

  it("patches details without overwriting concurrent condition data", async () => {
    await service.update(
      id,
      Object.assign(
        { name: " Renamed ", description: null, hasWifi: false },
        {
          confirmedAt: new Date(),
          confirmedById: "injected",
          noiseLevel: NoiseLevel.LOUD,
        },
      ),
    );
    expect(repository.update).toHaveBeenCalledWith(
      { id },
      {
        name: "Renamed",
        description: null,
        hasWifi: false,
      },
    );
    expect(venue.confirmedAt).toBe(confirmedAt);
    expect(venue.noiseLevel).toBe(NoiseLevel.QUIET);
  });

  it("lets admins hide and reactivate a venue", async () => {
    expect((await service.update(id, { isActive: false })).isActive).toBe(
      false,
    );
    expect((await service.update(id, { isActive: true })).isActive).toBe(true);
    expect(repository.findOneBy).toHaveBeenLastCalledWith({ id });
  });

  it("performs no database update for an empty patch", async () => {
    await service.update(id, {});
    expect(repository.update).not.toHaveBeenCalled();
    expect(repository.findOneBy).toHaveBeenCalledWith({ id });
  });

  it("returns 404 for missing/hidden public venues and missing admin targets", async () => {
    repository.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(id)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.update(id, {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
    repository.update.mockResolvedValue({ affected: 0 });
    await expect(
      service.update(id, { name: "Missing" }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each(["bad", undefined, null, ""])(
    "rejects invalid ID %s before querying",
    async (invalid) => {
      await expect(service.findOne(invalid as unknown as number)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      await expect(
        service.update(invalid as unknown as number, {}),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.findOneBy).not.toHaveBeenCalled();
      expect(repository.update).not.toHaveBeenCalled();
    },
  );
});
