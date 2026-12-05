import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { money } from "@/lib/data";
import { dateStrIST, rangeIST, todayStr } from "@/lib/time";
export const dynamic = "force-dynamic";

// Revenue comes ONLY from confirmed payments. Item analytics come from the lines copied into each payment,
// so every item is counted exactly once.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const from = /^\d{4}-\d{2}-\d{2}$/.test(q.get("from") || "") ? q.get("from")! : todayStr();
  const to = /^\d{4}-\d{2}-\d{2}$/.test(q.get("to") || "") ? q.get("to")! : from;
  const { start, end } = rangeIST(from, to);
  const db = fs();
  const [ps, cs] = await Promise.all([db.collection("payments").where("createdAt", ">=", start).where("createdAt", "<", end).get(), db.collection("categories").get()]);
  const cname = new Map(cs.docs.map((d) => [d.id, d.data().name as string]));
  const P = ps.docs.map((d) => d.data()).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  const sumOf = (a: any[]) => money(a.reduce((x, p) => x + p.amount, 0));
  const daily: Record<string, { total: number; cash: number; upi: number; count: number }> = {};
  P.forEach((p) => { const d = dateStrIST(p.createdAt); const r = (daily[d] ||= { total: 0, cash: 0, upi: 0, count: 0 }); r.total += p.amount; r[p.method as "cash" | "upi"] += p.amount; r.count++; });
  const sold = new Map<string, { name: string; qty: number; revenue: number; cat: string }>();
  P.forEach((p) => (p.lines || []).forEach((i: any) => {
    const r = sold.get(i.name) || { name: i.name, qty: 0, revenue: 0, cat: cname.get(i.categoryId) || "Other" };
    r.qty += i.qty; r.revenue += i.qty * i.price; sold.set(i.name, r);
  }));
  const items = [...sold.values()].sort((a, b) => b.qty - a.qty);
  const catSales: Record<string, number> = {};
  items.forEach((i) => (catSales[i.cat] = (catSales[i.cat] || 0) + i.revenue));
  const nb = P.filter((p) => !p.billed);
  const out = {
    from, to, total: sumOf(P), cash: sumOf(P.filter((p) => p.method === "cash")), upi: sumOf(P.filter((p) => p.method === "upi")),
    payments: P.length, noBillCount: nb.length, noBillAmount: sumOf(nb), daily, top: items.slice(0, 10), least: [...items].reverse().slice(0, 10),
    categories: Object.entries(catSales).map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue),
  };
  if (q.get("format") === "csv") {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["Date", "Time", "Table", "Customer", "Method", "Amount", "Bill", "UPI ref"], ...P.map((p) => { const d = new Date(new Date(p.createdAt).getTime() + 5.5 * 3600e3).toISOString(); return [d.slice(0, 10), d.slice(11, 16), p.tableLabel, p.customerName, p.method, p.amount, p.billed ? "Invoice" : "No bill", p.upiRef || ""]; })];
    return new NextResponse(rows.map((r) => r.map(esc).join(",")).join("\n"), { headers: { "content-type": "text/csv", "content-disposition": `attachment; filename="sales-${from}-to-${to}.csv"` } });
  }
  return NextResponse.json(out);
}
