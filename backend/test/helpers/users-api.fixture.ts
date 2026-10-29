import "reflect-metadata";
import { Module } from "@nestjs/common";
import type { ModuleMetadata } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import { ThrottlerGuard } from "@nestjs/throttler";
import { getRepositoryToken } from "@nestjs/typeorm";
import { nextId } from "./ids.ts";
import { DataSource, QueryFailedError } from "typeorm";
import { configureApp } from "../../src/app.setup.ts";
import { User } from "../../src/entities/User.ts";
import { UsersModule } from "../../src/users/users.module.ts";
import { UsersService } from "../../src/users/users.service.ts";

export const TEST_JWT_SECRET = "test-only-jwt-secret-with-at-least-32-bytes";

@Module({})
class TestPersistenceModule {}

// An HTTP test fixture, NOT a PostgreSQL replacement. Only the repository is
// mocked; controllers, validation, guards, JWTs and password hashing are real.
export async function createUsersApiFixture(
  rateLimiting = false,
  additionalImports: NonNullable<ModuleMetadata["imports"]> = [],
  repositoryOverrides: {
    entity: Parameters<typeof getRepositoryToken>[0];
    repository: object;
  }[] = [],
  dataSource?: object,
) {
  const accounts = new Map<number, User>();
  const duplicate = () =>
    new QueryFailedError(
      "test",
      [],
      Object.assign(new Error("duplicate"), { code: "23505" }),
    );
  const byEmail = (email: string) =>
    [...accounts.values()].find((user) => user.email === email);
  const withoutPassword = (user: User | undefined) => {
    if (!user) return null;
    const result = Object.assign(new User(), user);
    delete (result as Partial<User>).passwordHash;
    return result;
  };

  const repository = {
    existsBy: async ({ email }: { email: string }) => Boolean(byEmail(email)),
    create: (input: Partial<User>) => Object.assign(new User(), input),
    save: async (user: User) => {
      if (byEmail(user.email)) throw duplicate();
      Object.assign(user, {
        id: nextId(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      accounts.set(user.id, user);
      return user;
    },
    findOneBy: async (criteria: { id?: number; email?: string }) =>
      withoutPassword(
        criteria.id ? accounts.get(criteria.id) : byEmail(criteria.email!),
      ),
    update: async (
      { id, passwordHash }: { id: number; passwordHash?: string },
      changes: Partial<User>,
    ) => {
      const user = accounts.get(id);
      if (
        !user ||
        (passwordHash !== undefined && user.passwordHash !== passwordHash)
      )
        return { affected: 0 };
      if (
        changes.email &&
        [...accounts.values()].some(
          (other) => other.id !== id && other.email === changes.email,
        )
      )
        throw duplicate();
      Object.assign(user, changes, { updatedAt: new Date() });
      return { affected: 1 };
    },
    createQueryBuilder: () => {
      let email: string;
      let id: number | undefined;
      const builder = {
        addSelect: () => builder,
        where: (_sql: string, parameters: { email: string; id?: number }) => {
          email = parameters.email;
          id = parameters.id;
          return builder;
        },
        getOne: async () => (id ? accounts.get(id) : byEmail(email)) ?? null,
      };
      return builder;
    },
  };

  const builder = Test.createTestingModule({
    imports: [
      ...(dataSource
        ? [
            {
              module: TestPersistenceModule,
              global: true,
              providers: [{ provide: DataSource, useValue: dataSource }],
              exports: [DataSource],
            },
          ]
        : []),
      UsersModule,
      ...additionalImports,
    ],
  })
    .overrideProvider(ConfigService)
    .useValue(new ConfigService({ JWT_SECRET: TEST_JWT_SECRET }))
    .overrideProvider(getRepositoryToken(User))
    .useValue(repository);
  for (const override of repositoryOverrides) {
    builder
      .overrideProvider(getRepositoryToken(override.entity))
      .useValue(override.repository);
  }
  if (!rateLimiting)
    builder.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true });
  const module = await builder.compile();
  const app = module.createNestApplication();
  configureApp(app);
  await app.init();
  return {
    app,
    accounts,
    repository,
    module,
    users: module.get(UsersService),
    jwt: module.get(JwtService),
  };
}
