// Signed cookie auth that works in both middleware (edge) and route handlers.
const enc = new TextEncoder();
export const COOKIE = "tmb_manager";

async function sign(v: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(process.env.SESSION_SECRET || "dev-secret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(v));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function makeToken() {
  const exp = String(Date.now() + 12 * 60 * 60 * 1000);
  return `${exp}.${await sign(exp)}`;
}
export async function verifyToken(t?: string) {
  if (!t) return false;
  const [exp, sig] = t.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = await sign(exp);
  if (good.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < good.length; i++) diff |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
