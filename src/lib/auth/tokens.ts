import { createHash, randomBytes } from "node:crypto";

/** 32 random bytes, encoded for cookies and email links. Generated with the platform CSPRNG. */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Only hashes of tokens are stored. A database leak does not reveal usable session or reset tokens. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
