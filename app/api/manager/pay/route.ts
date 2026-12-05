import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID, iso, money } from "@/lib/data";
import { countable } from "@/lib/guard";

// Records the confirmed payment and closes the session in ONE transaction. Payment doc id = session id,
// so a session can never be paid twice. The sold lines are copied into the payment for exact analytics.
export async function POST(req: NextRequest) {
  const { sessionId, method, billed, discount, upiRef } = (await req.json()) as any;
  if (!["cash", "upi"].includes(method)) return NextResponse.json({ error: "Choose Cash or UPI" }, { status: 400 });
  if (!ID.test(String(sessionId))) return NextResponse.json({ error: "Session is not open" }, { status: 409 });
  const db = fs();
  try {
    const amount = await db.runTransaction(async (tx) => {
      const sRef = db.collection("sessions").doc(sessionId), iRef = db.collection("invoices").doc(sessionId), pRef = db.collection("payments").doc(sessionId);
      const [s, inv, pay, os] = await Promise.all([tx.get(sRef), tx.get(iRef), tx.get(pRef), tx.get(db.collection("orders").where("sessionId", "==", sessionId))]);
      if (!s.exists || s.data()!.status !== "open" || pay.exists) throw new Error("notopen");
      if (os.docs.some((d) => d.data().status === "pending")) throw new Error("pending");
      const paid = os.docs.filter((d) => countable(d.data()));
      let amt: number;
      if (billed) { if (!inv.exists) throw new Error("noinvoice"); amt = inv.data()!.total; }
      else {
        if (inv.exists) throw new Error("hasinvoice");
        const sub = paid.reduce((a, d) => a + d.data().total, 0);
        amt = money(sub - Math.min(Math.max(Number(discount) || 0, 0), sub));
      }
      if (!amt) throw new Error("zero");
      const lines = paid.flatMap((d) => d.data().items.map((i: any) => ({ name: i.name, categoryId: i.categoryId, qty: i.qty, price: i.price })));
      const now = iso();
      tx.set(pRef, { sessionId, invoiceId: billed ? sessionId : null, tableLabel: s.data()!.tableLabel, customerName: s.data()!.customerName, method, amount: amt, billed: !!billed, upiRef: method === "upi" ? String(upiRef || "").slice(0, 60) : null, staff: "Manager", createdAt: now, lines });
      tx.update(sRef, { status: "closed", closedAt: now });
      tx.delete(db.collection("openSessions").doc(s.data()!.tableSlug));
      return amt;
    });
    return NextResponse.json({ ok: true, amount });
  } catch (e: any) {
    const m: Record<string, [string, number]> = { notopen: ["Session is not open", 409], noinvoice: ["Generate the invoice first", 400], hasinvoice: ["An invoice exists. Confirm payment with the bill.", 400], zero: ["Nothing to collect", 400], pending: ["Accept or reject the waiting orders first", 409] };
    const r = m[e?.message];
    return NextResponse.json({ error: r ? r[0] : "Could not record payment" }, { status: r ? r[1] : 500 });
  }
}
