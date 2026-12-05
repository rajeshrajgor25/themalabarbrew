import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID, money } from "@/lib/data";
import { countable } from "@/lib/guard";
export const dynamic = "force-dynamic";

// Combined bill of every order in a session (open or closed, so invoices can be reprinted).
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("sessionId") || "";
  if (!ID.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = fs();
  const [s, os, st, inv, pay] = await Promise.all([
    db.collection("sessions").doc(id).get(), db.collection("orders").where("sessionId", "==", id).get(),
    db.collection("settings").doc("main").get(), db.collection("invoices").doc(id).get(), db.collection("payments").doc(id).get(),
  ]);
  if (!s.exists) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const map = new Map<string, { name: string; price: number; qty: number }>();
  os.docs.map((d) => d.data()).filter(countable).sort((a, b) => a.seq - b.seq).forEach((o) => o.items.forEach((i: any) => {
    const k = `${i.name}|${i.price}`; const m = map.get(k) || { name: i.name, price: i.price, qty: 0 }; m.qty += i.qty; map.set(k, m);
  }));
  const lines = [...map.values()];
  const ss = s.data()!, i = inv.data(), p = pay.data();
  return NextResponse.json({
    session: { id, status: ss.status, customer: ss.customerName, opened_at: ss.openedAt, table: ss.tableLabel },
    pending: os.docs.filter((d) => d.data().status === "pending").length, lines, subtotal: money(lines.reduce((x, l) => x + l.price * l.qty, 0)), settings: st.data() || {},
    invoice: i ? { id, inv_no: i.invNo, subtotal: i.subtotal, discount: i.discount, tax: i.tax, total: i.total, created_at: i.createdAt } : null,
    payment: p ? { method: p.method, amount: p.amount, billed: !!p.billed, upi_ref: p.upiRef } : null,
  });
}
