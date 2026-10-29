import { nextId } from "./ids.ts";
import { FindOperator, QueryFailedError } from "typeorm";
import type { EntityManager, ObjectLiteral } from "typeorm";
import { AdminModule } from "../../src/admin/admin.module.ts";
import { ConditionsModule } from "../../src/conditions/conditions.module.ts";
import { FavoritesModule } from "../../src/favorites/favorites.module.ts";
import { StaffAssignmentsModule } from "../../src/staff-assignments/staff-assignments.module.ts";
import { SuggestionsModule } from "../../src/suggestions/suggestions.module.ts";
import { VenuesModule } from "../../src/venues/venues.module.ts";
import {
  Favorite,
  StaffAssignment,
  User,
  Venue,
  VenueSuggestion,
} from "../../src/entities/index.ts";
import { UserRole, VenueType } from "../../src/entities/enums.ts";
import { createUsersApiFixture } from "./users-api.fixture.ts";

type Row = Record<string, unknown>;
type FindOptions = {
  where?: Row | Row[];
  skip?: number;
  take?: number;
  order?: Record<string, "ASC" | "DESC">;
  lock?: { mode: string };
};

function matches(row: Row, where: Row | Row[] = {}): boolean {
  if (Array.isArray(where)) return where.some((item) => matches(row, item));
  return Object.entries(where).every(([key, value]) => {
    if (value instanceof FindOperator)
      throw new Error("SQL operators are not simulated by this fixture");
    if (value && typeof value === "object" && !(value instanceof Date))
      return matches((row[key] ?? {}) as Row, value as Row);
    return row[key] === value;
  });
}

function memoryRepository<T extends ObjectLiteral & { id: number }>(
  entity: new () => T,
  rows: Map<number, T>,
  venues: Map<number, Venue>,
  duplicate?: (row: T, other: T) => boolean,
) {
  const materialize = (row: T) =>
    Object.assign(
      new entity(),
      row,
      "venueId" in row ? { venue: venues.get(row.venueId as number) } : {},
    );
  const selected = (where?: Row | Row[]) =>
    [...rows.values()].map(materialize).filter((row) => matches(row, where));
  const repository = {
    create: vi.fn((input: Partial<T>) => Object.assign(new entity(), input)),
    save: vi.fn(async (row: T) => {
      if (
        duplicate &&
        [...rows.values()].some(
          (other) => other.id !== row.id && duplicate(row, other),
        )
      ) {
        throw new QueryFailedError(
          "test",
          [],
          Object.assign(new Error("duplicate"), { code: "23505" }),
        );
      }
      const saved = Object.assign(row, {
        id: row.id ?? nextId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        assignedAt: new Date(),
      });
      rows.set(saved.id, saved);
      return materialize(saved);
    }),
    findOne: vi.fn(
      async (options: FindOptions) => selected(options.where)[0] ?? null,
    ),
    findOneBy: vi.fn(async (where: Row) => selected(where)[0] ?? null),
    existsBy: vi.fn(async (where: Row) => selected(where).length > 0),
    countBy: vi.fn(async (where: Row) => selected(where).length),
    findAndCount: vi.fn(
      async (options: FindOptions): Promise<[T[], number]> => {
        const items = selected(options.where);
        if (options.order)
          items.sort((left, right) => {
            for (const [key, direction] of Object.entries(options.order!)) {
              const a = left[key] as string | Date;
              const b = right[key] as string | Date;
              const compared = a < b ? -1 : a > b ? 1 : 0;
              if (compared) return direction === "ASC" ? compared : -compared;
            }
            return 0;
          });
        return [
          items.slice(
            options.skip ?? 0,
            (options.skip ?? 0) + (options.take ?? items.length),
          ),
          items.length,
        ];
      },
    ),
    update: vi.fn(async (where: Row, changes: Partial<T>) => {
      const found = selected(where);
      for (const row of found)
        Object.assign(rows.get(row.id)!, changes, { updatedAt: new Date() });
      return { affected: found.length };
    }),
    delete: vi.fn(async (where: Row) => {
      const found = selected(where);
      for (const row of found) rows.delete(row.id);
      return { affected: found.length };
    }),
  };
  return repository;
}

export async function createFeaturesApiFixture() {
  const venues = new Map<number, Venue>();
  const favorites = new Map<number, Favorite>();
  const assignments = new Map<number, StaffAssignment>();
  const suggestions = new Map<number, VenueSuggestion>();
  const repositories = {
    venues: memoryRepository(Venue, venues, venues),
    favorites: memoryRepository(
      Favorite,
      favorites,
      venues,
      (a, b) => a.userId === b.userId && a.venueId === b.venueId,
    ),
    assignments: memoryRepository(
      StaffAssignment,
      assignments,
      venues,
      (a, b) => a.staffId === b.staffId && a.venueId === b.venueId,
    ),
    suggestions: memoryRepository(VenueSuggestion, suggestions, venues),
  };
  let fixture: Awaited<ReturnType<typeof createUsersApiFixture>>;
  const manager = {
    query: vi.fn(async () => []),
    getRepository: (entity: unknown) => {
      if (entity === User) return fixture.repository;
      if (entity === Venue) return repositories.venues;
      if (entity === Favorite) return repositories.favorites;
      if (entity === StaffAssignment) return repositories.assignments;
      if (entity === VenueSuggestion) return repositories.suggestions;
      throw new Error("Unknown entity");
    },
  };
  // Simulates rollback to test service transaction boundaries, not PostgreSQL
  // locking/isolation, SQL constraints, foreign keys or real concurrent writes.
  const source = {
    transaction: vi.fn(
      async <T>(work: (manager: EntityManager) => Promise<T>): Promise<T> => {
        const stores = [
          venues,
          favorites,
          assignments,
          suggestions,
          fixture.accounts,
        ] as Map<number, ObjectLiteral>[];
        const snapshots = stores.map(
          (store) =>
            new Map([...store].map(([id, row]) => [id, structuredClone(row)])),
        );
        try {
          return await work(manager as unknown as EntityManager);
        } catch (error) {
          stores.forEach((store, index) => {
            store.clear();
            snapshots[index].forEach((row, id) => store.set(id, row));
          });
          throw error;
        }
      },
    ),
  };
  fixture = await createUsersApiFixture(
    false,
    [
      VenuesModule,
      FavoritesModule,
      StaffAssignmentsModule,
      ConditionsModule,
      SuggestionsModule,
      AdminModule,
    ],
    [
      { entity: Venue, repository: repositories.venues },
      { entity: Favorite, repository: repositories.favorites },
      { entity: StaffAssignment, repository: repositories.assignments },
      { entity: VenueSuggestion, repository: repositories.suggestions },
    ],
    source,
  );
  const accountRepository = memoryRepository(User, fixture.accounts, venues);
  Object.assign(fixture.repository, {
    findOne: accountRepository.findOne,
    countBy: accountRepository.countBy,
    findAndCount: accountRepository.findAndCount,
  });
  const ids: Record<
    "admin" | "otherAdmin" | "user" | "otherUser" | "staff" | "otherStaff",
    number
  > = {} as never;
  for (const name of [
    "admin",
    "otherAdmin",
    "user",
    "otherUser",
    "staff",
    "otherStaff",
  ] as const) {
    const user = await fixture.users.create({
      name,
      email: `${name.toLowerCase()}@example.com`,
      password: "my study password",
    });
    ids[name] = user.id;
    fixture.accounts.get(user.id)!.role = name.toLowerCase().includes("admin")
      ? UserRole.ADMIN
      : name.toLowerCase().includes("staff")
        ? UserRole.STAFF
        : UserRole.USER;
  }
  const baseline = new Map(
    [...fixture.accounts].map(([id, user]) => [
      id,
      Object.assign(new User(), user),
    ]),
  );
  let active: Venue;
  let hidden: Venue;
  let otherVenue: Venue;
  async function reset() {
    vi.clearAllMocks();
    [venues, favorites, assignments, suggestions].forEach((store) =>
      store.clear(),
    );
    fixture.accounts.clear();
    baseline.forEach((user, id) =>
      fixture.accounts.set(id, Object.assign(new User(), user)),
    );
    const venue = {
      name: "Study Cafe",
      type: VenueType.CAFE,
      description: null,
      address: "Hamra Street",
      city: "Beirut",
      imageUrl: null,
      hasWifi: true,
      hasPowerOutlets: false,
      isActive: true,
      noiseLevel: null,
      crowdingLevel: null,
      availability: null,
      notes: null,
      confirmedAt: null,
      confirmedById: null,
    };
    active = await repositories.venues.save(Object.assign(new Venue(), venue));
    hidden = await repositories.venues.save(
      Object.assign(new Venue(), venue, { isActive: false }),
    );
    otherVenue = await repositories.venues.save(
      Object.assign(new Venue(), venue, { name: "Other Cafe" }),
    );
  }
  await reset();
  return {
    ...fixture,
    ids,
    repositories,
    source,
    manager,
    reset,
    venues,
    favorites,
    assignments,
    suggestions,
    get active() {
      return active;
    },
    get hidden() {
      return hidden;
    },
    get otherVenue() {
      return otherVenue;
    },
    auth: (id: number) => `Bearer ${fixture.jwt.sign({ sub: String(id) })}`,
  };
}
