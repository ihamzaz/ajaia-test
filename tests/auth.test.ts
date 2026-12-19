import { describe, expect, it } from "vitest";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";

describe("Password hashing & session tokens", () => {
  it("hashes and verifies passwords correctly", () => {
    const hash = hashPassword("super-secret-123");
    expect(hash).toContain(":");
    expect(verifyPassword("super-secret-123", hash)).toBe(true);
    expect(verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("signs and verifies session tokens", () => {
    const token = signSessionToken({
      userId: "507f1f77bcf86cd799439011",
      email: "maya@ajaia.demo",
    });

    const verified = verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe("507f1f77bcf86cd799439011");
    expect(verified?.email).toBe("maya@ajaia.demo");
  });

  it("rejects tampered and expired tokens", () => {
    const token = signSessionToken({
      userId: "507f1f77bcf86cd799439011",
      email: "maya@ajaia.demo",
    });
    const tampered = `${token.slice(0, -3)}xxx`;
    expect(verifySessionToken(tampered)).toBeNull();

    const expired = signSessionToken(
      { userId: "507f1f77bcf86cd799439011", email: "maya@ajaia.demo" },
      -10
    );
    expect(verifySessionToken(expired)).toBeNull();
  });
});
