import "reflect-metadata";
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { getRepositoryToken } from "@nestjs/typeorm";
import { QueryFailedError } from "typeorm";
import type { Repository } from "typeorm";
import { CreateUserDto } from "../src/dtos/users/create-user.dto.ts";
import { UpdateUserDto } from "../src/dtos/users/update-user.dto.ts";
import { User } from "../src/entities/User.ts";
import { UserRole } from "../src/entities/enums.ts";
import { PasswordService } from "../src/users/password.service.ts";
import { UsersModule } from "../src/users/users.module.ts";
import { UsersService } from "../src/users/users.service.ts";

const USER_ID = 1;
const timestamp = new Date("2026-10-20T12:00:00Z");
const registration = {
  name: " Maya ",
  email: " MAYA@EXAMPLE.COM ",
  password: " my study password ",
};

function makeUser(overrides: Partial<User> = {}): User {
  return Object.assign(
    new User(),
    {
      id: USER_ID,
      name: "Maya",
      email: "maya@example.com",
      phone: null,
      role: UserRole.USER,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    overrides,
  );
}

function databaseError(code: string): QueryFailedError {
  return new QueryFailedError(
    "test query",
    [],
    Object.assign(new Error("database failure"), { code }),
  );
}

describe("UsersService", () => {
  let service: UsersService;
  let repository: {
    existsBy: ReturnType<typeof vi.fn<Repository<User>["existsBy"]>>;
    create: ReturnType<typeof vi.fn<(input: Partial<User>) => User>>;
    save: ReturnType<typeof vi.fn<(user: User) => Promise<User>>>;
    findOneBy: ReturnType<typeof vi.fn<Repository<User>["findOneBy"]>>;
    update: ReturnType<typeof vi.fn<Repository<User>["update"]>>;
  };
  const passwords = { hash: vi.fn<PasswordService["hash"]>() };

  beforeEach(async () => {
    repository = {
      existsBy: vi.fn<Repository<User>["existsBy"]>().mockResolvedValue(false),
      create: vi.fn((input: Partial<User>) => Object.assign(new User(), input)),
      save: vi.fn(async (user: User) =>
        Object.assign(user, {
          id: USER_ID,
          createdAt: timestamp,
          updatedAt: timestamp,
        }),
      ),
      findOneBy: vi
        .fn<Repository<User>["findOneBy"]>()
        .mockResolvedValue(makeUser()),
      update: vi
        .fn<Repository<User>["update"]>()
        .mockResolvedValue({ affected: 1, raw: [], generatedMaps: [] }),
    };
    passwords.hash.mockReset().mockResolvedValue("stored-password-hash");

    // Exercise the real feature module and repository injection without opening PostgreSQL.
    const module = await Test.createTestingModule({ imports: [UsersModule] })
      .overrideProvider(ConfigService)
      .useValue(
        new ConfigService({
          JWT_SECRET: "unit-test-only-secret-that-is-at-least-32-bytes",
        }),
      )
      .overrideProvider(getRepositoryToken(User))
      .useValue(repository)
      .overrideProvider(PasswordService)
      .useValue(passwords)
      .compile();
    service = module.get(UsersService);
  });

  it("creates an ordinary user, hashes the original password and returns only safe fields", async () => {
    const response = await service.create(registration);
    expect(repository.existsBy).toHaveBeenCalledWith({
      email: "maya@example.com",
    });
    expect(passwords.hash).toHaveBeenCalledWith(" my study password ");
    expect(repository.create).toHaveBeenCalledWith({
      name: "Maya",
      email: "maya@example.com",
      phone: null,
      passwordHash: "stored-password-hash",
      role: UserRole.USER,
    });
    expect(response).toMatchObject({
      id: USER_ID,
      name: "Maya",
      email: "maya@example.com",
      role: UserRole.USER,
    });
    expect(response).not.toHaveProperty("passwordHash");
    expect(response).not.toHaveProperty("password");
  });

  it("does not mass-assign privileged or server-generated fields even from a direct internal call", async () => {
    const dto = Object.assign(new CreateUserDto(), registration, {
      id: "forged-id",
      role: UserRole.ADMIN,
      passwordHash: "injected-hash",
      staffAssignments: [],
    });
    await service.create(dto);
    const created = repository.create.mock.calls[0]![0];
    expect(created.role).toBe(UserRole.USER);
    expect(created.passwordHash).toBe("stored-password-hash");
    expect(created).not.toHaveProperty("id");
    expect(created).not.toHaveProperty("staffAssignments");
  });

  it("preserves an optional phone", async () => {
    await service.create({ ...registration, phone: " +96170123456 " });
    expect(repository.create.mock.calls[0]![0].phone).toBe("+96170123456");
  });

  it("rejects a known duplicate before hashing or saving", async () => {
    repository.existsBy.mockResolvedValueOnce(true);
    await expect(service.create(registration)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(passwords.hash).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  it("maps a duplicate email caused by a concurrent registration to a conflict", async () => {
    repository.save.mockRejectedValueOnce(databaseError("23505"));
    await expect(service.create(registration)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it("does not disguise unrelated database failures as duplicate emails", async () => {
    const error = databaseError("08006");
    repository.save.mockRejectedValueOnce(error);
    await expect(service.create(registration)).rejects.toBe(error);
  });

  it("never saves plaintext if password hashing fails", async () => {
    const error = new Error("hash failure");
    passwords.hash.mockRejectedValueOnce(error);
    await expect(service.create(registration)).rejects.toBe(error);
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
  });

  it("returns a safe user by ID even if a repository result includes a hash", async () => {
    repository.findOneBy.mockResolvedValueOnce(
      makeUser({ passwordHash: "sensitive" }),
    );
    const response = await service.findById(USER_ID);
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: USER_ID });
    expect(response.id).toBe(USER_ID);
    expect(response).not.toHaveProperty("passwordHash");
  });

  it("returns not-found for an unknown ID", async () => {
    repository.findOneBy.mockResolvedValueOnce(null);
    await expect(service.findById(USER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it.each([undefined, null, "", "not-a-uuid"])(
    "rejects missing/malformed IDs before querying or updating: %s",
    async (id) => {
      await expect(
        service.findById(id as unknown as number),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.updateProfile(id as unknown as number, { name: "New name" }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.findOneBy).not.toHaveBeenCalled();
      expect(repository.update).not.toHaveBeenCalled();
    },
  );

  it("normalizes email lookups and returns null for an unknown email", async () => {
    repository.findOneBy.mockResolvedValueOnce(null);
    expect(await service.findByEmail(" NOUSER@EXAMPLE.COM ")).toBeNull();
    expect(repository.findOneBy).toHaveBeenCalledWith({
      email: "nouser@example.com",
    });
  });

  it("also excludes hashes from successful email lookups", async () => {
    repository.findOneBy.mockResolvedValueOnce(
      makeUser({ passwordHash: "sensitive" }),
    );
    const response = await service.findByEmail("maya@example.com");
    expect(response?.id).toBe(USER_ID);
    expect(response).not.toHaveProperty("passwordHash");
  });

  it("patches only profile fields and allows clearing the phone", async () => {
    const dto = Object.assign(new UpdateUserDto(), {
      name: " New name ",
      email: " NEW@EXAMPLE.COM ",
      phone: null,
      role: UserRole.ADMIN,
      passwordHash: "injected",
      id: "different-id",
    });
    repository.findOneBy.mockResolvedValueOnce(
      makeUser({ name: "New name", email: "new@example.com" }),
    );
    const response = await service.updateProfile(USER_ID, dto);
    expect(repository.update).toHaveBeenCalledWith(
      { id: USER_ID },
      { name: "New name", email: "new@example.com", phone: null },
    );
    expect(repository.save).not.toHaveBeenCalled();
    expect(response).toMatchObject({
      name: "New name",
      email: "new@example.com",
    });
  });

  it("does not replace fields omitted in a partial update", async () => {
    await service.updateProfile(USER_ID, { phone: "+96170123456" });
    expect(repository.update).toHaveBeenCalledWith(
      { id: USER_ID },
      { phone: "+96170123456" },
    );
  });

  it("treats an empty patch as a read without issuing an empty UPDATE", async () => {
    await service.updateProfile(USER_ID, {});
    expect(repository.update).not.toHaveBeenCalled();
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: USER_ID });
  });

  it("returns not-found when updating a missing user", async () => {
    repository.update.mockResolvedValueOnce({
      affected: 0,
      raw: [],
      generatedMaps: [],
    });
    await expect(
      service.updateProfile(USER_ID, { name: "New name" }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("maps duplicate emails on profile updates to conflicts", async () => {
    repository.update.mockRejectedValueOnce(databaseError("23505"));
    await expect(
      service.updateProfile(USER_ID, { email: "taken@example.com" }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("propagates other update errors", async () => {
    const error = databaseError("08006");
    repository.update.mockRejectedValueOnce(error);
    await expect(
      service.updateProfile(USER_ID, { name: "New name" }),
    ).rejects.toBe(error);
  });
});
