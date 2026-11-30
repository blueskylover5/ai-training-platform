import { describe, expect, it, vi } from "vitest";
import { hashPassword, temporaryPassword, verifyPassword } from "../../src/accounts/password";
import { accountConfig } from "../../src/config";

// Password hashing at full strength is slow by design; give it room on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

/** Cheaper settings, so most tests run quickly; one test uses the real ones. */
const QUICK = { ...accountConfig.scrypt, cost: 2 ** 10 };

describe("passwords (ACC-02)", () => {
  it("stores a salted scrypt hash that only the right password matches", async () => {
    const stored = await hashPassword("correct horse battery", QUICK);

    expect(stored).toMatch(/^scrypt\$1024\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(stored).not.toContain("correct horse battery");
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("correct horse batterY", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("salts every hash, so the same password never gives the same hash", async () => {
    const [a, b] = await Promise.all([hashPassword("same password", QUICK), hashPassword("same password", QUICK)]);
    expect(a).not.toBe(b);
    expect(await verifyPassword("same password", a)).toBe(true);
    expect(await verifyPassword("same password", b)).toBe(true);
  });

  it("works with the real settings, which need more memory than Node allows by default", async () => {
    const stored = await hashPassword("a real password", accountConfig.scrypt);
    expect(stored.startsWith(`scrypt$${2 ** 15}$8$1$`)).toBe(true);
    expect(await verifyPassword("a real password", stored)).toBe(true);
  });

  it("never matches a damaged or unknown hash", async () => {
    for (const stored of ["", "plain text", "scrypt$1024$8$1$$", "bcrypt$1024$8$1$c2FsdA==$aGFzaA==", "scrypt$x$8$1$c2FsdA==$aGFzaA=="]) {
      expect(await verifyPassword("anything", stored)).toBe(false);
    }
  });

  it("hands out temporary passwords that are easy to read out (ACC-06)", () => {
    const passwords = new Set(Array.from({ length: 50 }, () => temporaryPassword()));
    expect(passwords.size).toBe(50);
    for (const p of passwords) {
      expect(p).toHaveLength(accountConfig.temporaryPasswordChars);
      expect(p).toMatch(/^[a-km-np-zA-HJ-NP-Z2-9]+$/);
    }
  });
});
