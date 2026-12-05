import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID, iso, money } from "@/lib/data";
import { countable } from "@/lib/guard";

// Generate the invoice once per session (document id = session id). Printing never calls this.
export async function POST(req: NextRequest) {
  const { sessionId, discount, applyGst } = (await req.json()) as any;
  if (!ID.test(String(sessionId))) return NextResponse.json({ error: "Session is not open" }, { status: 409 });
  const db = fs();
  try {
    const invoice = await db.runTransaction(async (tx) => {
      const sRef = db.collection("sessions").doc(sessionId), iRef = db.collection("invoices").doc(sessionId), cRef = db.collection("counters").doc("invoices");
      const [s, inv, c, os, st] = await Promise.all([tx.get(sRef), tx.get(iRef), tx.get(cRef), tx.get(db.collection("orders").where("sessionId", "==", sessionId)), tx.get(db.collection("settings").doc("main"))]);
      if (!s.exists || s.data()!.status !== "open") throw new Error("notopen");
      const out = (x: any) => ({ id: sessionId, inv_no: x.invNo, subtotal: x.subtotal, discount: x.discount, tax: x.tax, total: x.total, created_at: x.createdAt });
      if (inv.exists) return out(inv.data());
      if (os.docs.some((d) => d.data().status === "pending")) throw new Error("pending");
      const sub = money(os.docs.filter((d) => countable(d.data())).reduce((a, d) => a + d.data().total, 0));
      if (!sub) throw new Error("empty");
      const disc = money(Math.min(Math.max(Number(discount) || 0, 0), sub));
      const tax = applyGst ? Math.round(((sub - disc) * Number(st.data()?.gst_percent || 0)) / 100) : 0;
      const n = ((c.data()?.n as number) || 0) + 1;
      const doc = { invNo: n, subtotal: sub, discount: disc, tax, total: money(sub - disc + tax), createdAt: iso() };
      tx.set(cRef, { n }); tx.set(iRef, doc);
      return out(doc);
    });
    return NextResponse.json({ invoice });
  } catch (e: any) {
    if (e?.message === "notopen") return NextResponse.json({ error: "Session is not open" }, { status: 409 });
    if (e?.message === "pending") return NextResponse.json({ error: "Accept or reject the waiting orders first" }, { status: 409 });
    if (e?.message === "empty") return NextResponse.json({ error: "No orders to bill" }, { status: 400 });
    return NextResponse.json({ error: "Could not create invoice" }, { status: 500 });
  }
}
