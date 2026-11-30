import { randomBytes, randomInt, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { accountConfig } from "../config";

/*
 * Passwords (ACC-02, ADR 0009) are stored only as salted scrypt hashes, in the form
 * "scrypt$<cost>$<blockSize>$<parallelization>$<salt>$<hash>" (salt and hash in base64). Each hash
 * keeps its own settings, so raising the cost later still accepts older hashes.
 */

export interface ScryptSettings {
  cost: number;
  blockSize: number;
  parallelization: number;
  keyLength: number;
  saltBytes: number;
}

function derive(password: string, salt: Buffer, s: Omit<ScryptSettings, "saltBytes">): Promise<Buffer> {
  const options: ScryptOptions = {
    N: s.cost,
    r: s.blockSize,
    p: s.parallelization,
    // scrypt needs 128 × N × r bytes; Node's default ceiling (32 MiB) is just below that for N = 2^15.
    maxmem: 256 * s.cost * s.blockSize,
  };
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, s.keyLength, options, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hashPassword(password: string, settings: ScryptSettings = accountConfig.scrypt): Promise<string> {
  const salt = randomBytes(settings.saltBytes);
  const key = await derive(password, salt, settings);
  const { cost, blockSize, parallelization } = settings;
  return ["scrypt", cost, blockSize, parallelization, salt.toString("base64"), key.toString("base64")].join("$");
}

/** True when `password` matches the stored hash. A malformed hash never matches. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [cost, blockSize, parallelization] = parts.slice(1, 4).map(Number);
  if (![cost, blockSize, parallelization].every((n) => Number.isInteger(n) && n > 0)) return false;
  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");
  if (salt.length === 0 || expected.length === 0) return false;
  const key = await derive(password, salt, { cost, blockSize, parallelization, keyLength: expected.length });
  return timingSafeEqual(key, expected);
}

/** Letters and digits that can't be mistaken for each other when read out or copied by hand. */
const readable = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A random password for the admin page to hand out when someone forgets theirs (ACC-06). */
export function temporaryPassword(length: number = accountConfig.temporaryPasswordChars): string {
  let out = "";
  for (let i = 0; i < length; i++) out += readable[randomInt(readable.length)];
  return out;
}
