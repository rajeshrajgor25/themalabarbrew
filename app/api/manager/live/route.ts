import { NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ensureSeed, sortBy } from "@/lib/data";
import { dayStartIST } from "@/lib/time";
import { countable, getGuard, needsApproval } from "@/lib/guard";
export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const db = fs(), start = dayStartIST().toISOString();
  const [t, se, pa, oc] = await Promise.all([
    db.collection("tables").get(),
    db.collection("sessions").where("status", "==", "open").get(),
    db.collection("payments").where("createdAt", ">=", start).get(),
    db.collection("orders").where("createdAt", ">=", start).count().get(),
  ]);
  const osnaps = await Promise.all(se.docs.map((s) => db.collection("orders").where("sessionId", "==", s.id).get()));
  const feed: any[] = [];
  const tables = sortBy(t.docs.map((d) => ({ id: d.id, slug: d.id, label: d.data().label as string, sort: d.data().sort as number, joinUntil: (d.data().joinUntil as string) || null })));
  const tv = tables.map((tb) => {
    const idx = se.docs.findIndex((s) => s.data().tableSlug === tb.slug);
    if (idx < 0) return { ...tb, session: null };
    const ss = se.docs[idx];
    const os = osnaps[idx].docs.map((d) => ({ id: d.id, ...(d.data() as any) })).sort((a, b) => a.seq - b.seq);
    os.filter((o) => o.status !== "cancelled").forEach((o) => feed.push({ id: o.id, seq: o.seq, status: o.status, created_at: o.createdAt, table_label: tb.label, customer_name: ss.data().customerName, items: o.items, total: o.total }));
    return { ...tb, session: { id: ss.id, customer_name: ss.data().customerName, orders: os.filter(countable).length, total: os.filter(countable).reduce((x, o) => x + o.total, 0) } };
  });
  const pays = pa.docs.map((d) => d.data());
  const by = (m: string) => pays.filter((x) => x.method === m).reduce((a, x) => a + x.amount, 0);
  const occupied = tv.filter((x) => x.session).length;
  const g = await getGuard();
  return NextResponse.json({
    stats: { sales: by("cash") + by("upi"), cash: by("cash"), upi: by("upi"), orders: oc.data().count, occupied, available: tv.length - occupied, pending: tv.reduce((a, x) => a + (x.session?.total || 0), 0) },
    security: { geoSet: g.geoSet, approval: needsApproval(g), qrLock: g.qrLock, joinMode: g.joinMode },
    tables: tv, orders: feed.sort((a, b) => a.seq - b.seq),
  });
}
