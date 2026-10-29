import "reflect-metadata";
import { PasswordService } from "../src/users/password.service.ts";

describe("PasswordService", () => {
  const passwords = new PasswordService();
  let firstHash: string;
  let secondHash: string;

  beforeAll(async () => {
    firstHash = await passwords.hash(" my study password ");
    secondHash = await passwords.hash(" my study password ");
  });

  it("uses different random salts for the same password without storing plaintext", () => {
    expect(firstHash).not.toBe(secondHash);
    expect(firstHash).not.toContain("my study password");
    expect(firstHash).toMatch(
      /^scrypt\$32768\$8\$3\$[0-9a-f]{32}\$[0-9a-f]{128}$/,
    );
  });

  it("verifies the correct password", async () => {
    expect(await passwords.verify(" my study password ", firstHash)).toBe(true);
  });

  it("rejects wrong passwords and does not trim away significant spaces", async () => {
    expect(await passwords.verify("wrong password", firstHash)).toBe(false);
    expect(await passwords.verify("my study password", firstHash)).toBe(false);
  });

  it.each([
    "",
    "plaintext",
    "scrypt$32768$8$3$invalid$invalid",
    "scrypt$32768$8$3$00$00",
    `scrypt$999999999$8$3$${"a".repeat(32)}$${"b".repeat(128)}`,
    `scrypt$32768$8$3$${"a".repeat(32)}$${"z".repeat(128)}`,
  ])("rejects malformed or unsupported stored hashes: %s", async (hash) => {
    expect(await passwords.verify("password", hash)).toBe(false);
  });
});
