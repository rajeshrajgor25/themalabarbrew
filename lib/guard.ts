import { fs } from "./firebase";

// Protection against ordering from outside the cafe (anyone can open /table01 from home).
export type Guard = { geoSet: boolean; lat: number; lng: number; radius: number; approval: "auto" | "always" | "never"; qrLock: boolean; qrVersion: number; joinMode: "owner" | "open" };

export async function getGuard(): Promise<Guard> {
  const d = (await fs().collection("settings").doc("main").get()).data() || {};
  const lat = Number(d.geo_lat), lng = Number(d.geo_lng);
  return {
    geoSet: d.geo_lat != null && d.geo_lng != null && Number.isFinite(lat) && Number.isFinite(lng), lat, lng,
    radius: Number(d.geo_radius) || 150, approval: d.approval === "always" || d.approval === "never" ? d.approval : "auto", qrLock: d.qr_lock !== false, qrVersion: Number(d.qr_version) || 1, joinMode: d.join_mode === "open" ? "open" : "owner",
  };
}
/** "auto" = orders wait for staff approval until the location check is set up. */
export const needsApproval = (g: Guard) => g.approval === "always" || (g.approval === "auto" && !g.geoSet);
/** Orders that count toward bills and totals. */
export const countable = (o: { status?: string } | Record<string, any>) => o.status !== "cancelled" && o.status !== "pending";

export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000, r = (x: number) => (x * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
export const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";

/** Allows at most `max` calls per `windowMs` for a key. Stored in Firestore so it works across servers. */
export async function rateLimit(key: string, max: number, windowMs: number) {
  const db = fs(), ref = db.collection("rates").doc(key.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 100));
  return db.runTransaction(async (tx) => {
    const s = await tx.get(ref), now = Date.now();
    let n = 0, reset = now + windowMs;
    if (s.exists && s.data()!.reset > now) { n = s.data()!.n; reset = s.data()!.reset; }
    if (n >= max) return false;
    tx.set(ref, { n: n + 1, reset });
    return true;
  });
}
