import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID, iso } from "@/lib/data";
import { clientIp, countable, distanceM, getGuard, rateLimit } from "@/lib/guard";
import { validToken } from "@/lib/qrtoken";
export const dynamic = "force-dynamic";

const newKey = () => randomBytes(18).toString("base64url");

// Start a table session. The phone that scans first becomes the table's ordering phone and gets a secret
// device key. Other phones are refused unless staff allow them to join (or "friends can join" is on).
export async function POST(req: NextRequest) {
  const { slug, name, lat, lng, acc, k, deviceId } = (await req.json()) as any;
  const clean = String(name || "").trim().slice(0, 40);
  if (!clean) return NextResponse.json({ error: "Name required" }, { status: 400 });
  if (!ID.test(String(slug))) return NextResponse.json({ error: "Unknown table" }, { status: 404 });
  const db = fs();
  const t = await db.collection("tables").doc(slug).get();
  if (!t.exists) return NextResponse.json({ error: "Unknown table" }, { status: 404 });

  const g = await getGuard();
  // The table QR code carries a secret code, so a typed or shared link for another table is refused.
  if (g.qrLock && !validToken(slug, k, g.qrVersion)) return NextResponse.json({ code: "need_scan", error: "Please scan the QR code on your table" }, { status: 403 });

  // Location check: only guests physically inside the cafe may start or join a table session.
  if (g.geoSet) {
    if (typeof lat !== "number" || typeof lng !== "number") return NextResponse.json({ code: "need_location", error: "Location needed" }, { status: 428 });
    const dist = distanceM(lat, lng, g.lat, g.lng);
    if (dist > g.radius + Math.min(Math.max(Number(acc) || 0, 0), 100))
      return NextResponse.json({ code: "too_far", distance: Math.round(dist), error: "You are not at the cafe" }, { status: 403 });
  }
  // One open table per phone: a device already seated at another table cannot start a second one.
  const dev = /^[A-Za-z0-9_-]{8,64}$/.test(String(deviceId)) ? String(deviceId) : "";
  if (dev) {
    const mine = await db.collection("sessions").where("deviceId", "==", dev).where("status", "==", "open").get();
    const other = mine.docs.find((d) => d.data().tableSlug !== slug);
    if (other) return NextResponse.json({ code: "other_table", error: `You already have an open order at ${other.data().tableLabel}. Please ask our staff.` }, { status: 409 });
  }
  if (!(await rateLimit(`sess_${clientIp(req)}`, 12, 3600_000))) return NextResponse.json({ error: "Too many attempts. Please ask our staff." }, { status: 429 });

  let out: { id: string; name: string; key: string };
  try {
    out = await db.runTransaction(async (tx) => {
      const openRef = db.collection("openSessions").doc(slug), tRef = db.collection("tables").doc(slug);
      const [o, td] = await Promise.all([tx.get(openRef), tx.get(tRef)]);
      if (o.exists) {
        const sRef = db.collection("sessions").doc(o.data()!.sessionId);
        const s = await tx.get(sRef);
        if (s.exists && s.data()!.status === "open") {
          const sd = s.data()!;
          if (dev && sd.deviceId === dev) return { id: s.id, name: sd.customerName as string, key: (sd.keys as string[])[0] }; // same phone again
          const allowed = g.joinMode === "open" || (td.data()?.joinUntil && td.data()!.joinUntil > iso());
          if (!allowed) throw new Error("busy");
          const key = newKey(); // this phone gets its own key; all keys stop working when the table is paid
          tx.update(sRef, { keys: [...((sd.keys as string[]) || []), key] });
          if (g.joinMode !== "open") tx.update(tRef, { joinUntil: null });
          return { id: s.id, name: sd.customerName as string, key };
        }
      }
      const ref = db.collection("sessions").doc(), key = newKey();
      tx.set(ref, { tableSlug: slug, tableLabel: t.data()!.label, customerName: clean, status: "open", openedAt: iso(), closedAt: null, deviceId: dev, keys: [key] });
      tx.set(openRef, { sessionId: ref.id });
      tx.update(tRef, { joinUntil: null });
      return { id: ref.id, name: clean, key };
    });
  } catch (e: any) {
    if (e?.message === "busy") return NextResponse.json({ code: "table_busy", error: "Someone at this table is already ordering from their phone. Please order together with them, or ask our staff to let your phone join." }, { status: 409 });
    throw e;
  }
  return NextResponse.json(out);
}

// Session state with all its orders. Needs the phone's own key.
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") || "", key = req.nextUrl.searchParams.get("key") || "";
  if (!ID.test(id)) return NextResponse.json({ open: false });
  const db = fs();
  const s = await db.collection("sessions").doc(id).get();
  if (!s.exists || s.data()!.status !== "open" || !((s.data()!.keys as string[]) || []).includes(key)) return NextResponse.json({ open: false });
  const os = await db.collection("orders").where("sessionId", "==", id).get();
  const orders = os.docs.map((d) => d.data()).sort((a, b) => a.seq - b.seq)
    .map((o) => ({ seq: o.seq, status: o.status, created_at: o.createdAt, items: o.items, total: o.total }));
  return NextResponse.json({ open: true, name: s.data()!.customerName, orders, total: orders.filter(countable).reduce((x, o) => x + o.total, 0) });
}
