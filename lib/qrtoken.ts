import { createHmac, timingSafeEqual } from "crypto";

// Each table's printed QR carries a secret code (?k=...). Someone sitting at Table 02 cannot guess the
// code for Table 01, so typing /table01 does not let them order there. Server-only.
export const tableToken = (slug: string, version: number) =>
  createHmac("sha256", process.env.SESSION_SECRET || "dev-secret").update(`table:${slug}:${version}`).digest("base64url").slice(0, 16);

export function validToken(slug: string, k: unknown, version: number) {
  const good = Buffer.from(tableToken(slug, version)), got = Buffer.from(String(k || ""));
  return good.length === got.length && timingSafeEqual(good, got);
}
