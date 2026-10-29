import { Injectable } from "@nestjs/common";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// One of OWASP's scrypt configurations: N=2^15, r=8, p=3 (32 MiB).
const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const HASH_PREFIX = "scrypt$32768$8$3";
const SALT_BYTES = 16;
const KEY_BYTES = 64;

@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES);
    const key = await this.deriveKey(password, salt);
    return `${HASH_PREFIX}$${salt.toString("hex")}$${key.toString("hex")}`;
  }

  async verify(password: string, storedHash: string): Promise<boolean> {
    const parts = storedHash.split("$");
    if (
      parts.length !== 6 ||
      parts.slice(0, 4).join("$") !== HASH_PREFIX ||
      !/^[0-9a-f]{32}$/.test(parts[4] ?? "") ||
      !/^[0-9a-f]{128}$/.test(parts[5] ?? "")
    ) {
      return false;
    }

    // Only supported, fixed-cost hashes are accepted; stored text cannot request
    // arbitrary scrypt parameters or unbounded memory/CPU work.
    const salt = Buffer.from(parts[4]!, "hex");
    const expected = Buffer.from(parts[5]!, "hex");
    const actual = await this.deriveKey(password, salt);
    return timingSafeEqual(actual, expected);
  }

  private deriveKey(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(password, salt, KEY_BYTES, SCRYPT_OPTIONS, (error, key) => {
        if (error) reject(error);
        else resolve(key);
      });
    });
  }
}
