import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID, iso, money } from "@/lib/data";
import { getGuard, needsApproval } from "@/lib/guard";

export async function POST(req: NextRequest) {
  const { sessionId, key, items } = (await req.json()) as any;
  if (!ID.test(String(sessionId))) return NextResponse.json({ error: "Session closed" }, { status: 409 });
  const lines = (Array.isArray(items) ? items : []).slice(0, 30)
    .map((i: any) => ({ id: String(i.id), qty: Math.min(20, Math.max(1, Math.floor(Number(i.qty)))) }))
    .filter((i: any) => ID.test(i.id) && i.qty);
  if (!lines.length) return NextResponse.json({ error: "Empty order" }, { status: 400 });
  const db = fs();
  // Prices always come from the database, never from the browser.
  const snaps = await db.getAll(...lines.map((l: any) => db.collection("menuItems").doc(l.id)));
  const orderItems: any[] = [];
  for (let k = 0; k < lines.length; k++) {
    const m = snaps[k].data();
    if (!m || !m.available) return NextResponse.json({ error: `${m?.name || "An item"} is not available` }, { status: 409 });
    orderItems.push({ itemId: lines[k].id, categoryId: m.categoryId, name: m.name, price: m.price, qty: lines[k].qty });
  }
  const total = money(orderItems.reduce((x, i) => x + i.price * i.qty, 0));
  if (total > 5000) return NextResponse.json({ error: "This order is too large. Please ask our staff." }, { status: 400 });
  const made = await db.collection("orders").where("sessionId", "==", sessionId).count().get();
  if (made.data().count >= 25) return NextResponse.json({ error: "Order limit reached for this table. Please ask our staff." }, { status: 429 });
  const status = needsApproval(await getGuard()) ? "pending" : "received";
  try {
    const seq = await db.runTransaction(async (tx) => {
      const sRef = db.collection("sessions").doc(sessionId), cRef = db.collection("counters").doc("orders");
      const [s, c] = await Promise.all([tx.get(sRef), tx.get(cRef)]);
      if (!s.exists || s.data()!.status !== "open" || !((s.data()!.keys as string[]) || []).includes(String(key))) throw new Error("closed");
      const n = ((c.data()?.n as number) || 0) + 1;
      tx.set(cRef, { n });
      tx.set(db.collection("orders").doc(), { seq: n, sessionId, tableLabel: s.data()!.tableLabel, customerName: s.data()!.customerName, status, createdAt: iso(), items: orderItems, total });
      return n;
    });
    return NextResponse.json({ ok: true, seq, pending: status === "pending" });
  } catch (e: any) {
    return e?.message === "closed" ? NextResponse.json({ error: "Session closed" }, { status: 409 }) : NextResponse.json({ error: "Could not place order" }, { status: 500 });
  }
}
