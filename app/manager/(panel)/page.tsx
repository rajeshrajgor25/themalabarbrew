"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

const rs = (n: number) => "₹" + Math.round(n * 100) / 100;
const NEXT: Record<string, string> = { pending: "received", received: "preparing", preparing: "ready", ready: "served" };
const tm = (s: string) => new Date(s).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

export default function Dashboard() {
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState<"live" | "tables">("live");
  const last = useRef(0);
  const load = useCallback(async () => {
    const r = await fetch("/api/manager/live", { cache: "no-store" });
    if (r.status === 401) { window.location.reload(); return; }
    const j = await r.json();
    const max = Math.max(0, ...j.orders.map((o: any) => o.seq));
    if (last.current && max > last.current) { try { const a = new AudioContext(), o = a.createOscillator(); o.connect(a.destination); o.frequency.value = 880; o.start(); o.stop(a.currentTime + 0.25); } catch {} }
    last.current = Math.max(last.current, max); setD(j);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [load]);
  async function allowJoin(slug: string) { await fetch("/api/manager/table-join", { method: "POST", body: JSON.stringify({ slug }) }); load(); }
  async function adv(id: string, status: string) { await fetch(`/api/manager/orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); load(); }
  if (!d) return <p className="py-10 text-center text-mute">Loading...</p>;
  const s = d.stats;
  const cards = [["Today's sales", rs(s.sales)], ["Cash", rs(s.cash)], ["UPI", rs(s.upi)], ["Orders today", s.orders], ["Occupied tables", s.occupied], ["Available tables", s.available], ["Pending payments", rs(s.pending)]];
  const live = d.orders.filter((o: any) => o.status !== "served").reverse();
  return (
    <div>
      {!d.security?.geoSet && <div className="mb-4 rounded-2xl border border-gold bg-gold/15 p-4 text-sm text-brand"><b>Location check is off.</b> Anyone with a table link could try to order from home, so new orders wait for your approval. <Link href="/manager/settings" className="font-semibold underline">Turn on the location check in Settings</Link> and stand inside the cafe once to set it.</div>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(([l, v]) => <div key={l as string} className="glass p-4"><small className="text-mute">{l}</small><div className="text-xl font-bold text-brand">{v}</div></div>)}
      </div>
      <div className="mt-5 flex gap-2">
        <button className={`chip ${tab === "live" ? "chip-on" : ""}`} onClick={() => setTab("live")}>Live orders ({live.length})</button>
        <button className={`chip ${tab === "tables" ? "chip-on" : ""}`} onClick={() => setTab("tables")}>Tables</button>
      </div>
      {tab === "live" ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {!live.length && <p className="text-mute">No live orders. New orders appear here automatically.</p>}
          {live.map((o: any) => (
            <div key={o.id} className={`glass p-4 ${o.status === "pending" ? "ring-2 ring-gold" : ""}`}>
              <div className="flex items-center justify-between"><b>#{String(o.seq).padStart(3, "0")} · {o.table_label}</b><span className="rounded-full bg-gold/20 px-3 py-0.5 text-xs font-semibold text-brand">{o.status === "pending" ? "Needs approval" : o.status.charAt(0).toUpperCase() + o.status.slice(1)}</span></div>
              <p className="text-sm text-mute">{o.customer_name} · {tm(o.created_at)}</p>
              <ul className="my-2 text-sm">{o.items.map((i: any, k: number) => <li key={k}>{i.qty} × {i.name}</li>)}</ul>
              <div className="flex flex-wrap items-center justify-between gap-2"><b>{rs(o.total)}</b><span className="flex gap-2"><button className="btn-ghost !px-3 !py-1.5 text-sm" onClick={() => confirm("Cancel this order?") && adv(o.id, "cancelled")}>{o.status === "pending" ? "Reject" : "Cancel"}</button>{NEXT[o.status] && <button className="btn !py-1.5 text-sm capitalize" onClick={() => adv(o.id, NEXT[o.status])}>{o.status === "pending" ? "Accept" : `Mark ${NEXT[o.status]}`}</button>}</span></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {d.tables.map((t: any) => t.session ? (
            <div key={t.id} className="glass border-brand bg-brand/10 p-4">
              <Link href={`/manager/bill/${t.session.id}`} className="block">
                <b>{t.label}</b><p className="text-sm">{t.session.customer_name}</p><p className="text-sm text-mute">{t.session.orders} {t.session.orders === 1 ? "order" : "orders"} · {rs(t.session.total)}</p>
                <span className="mt-2 inline-block text-sm font-semibold text-brand">Bill and payment</span>
              </Link>
              {d.security?.joinMode === "owner" && (t.joinUntil && new Date(t.joinUntil) > new Date()
                ? <p className="mt-2 text-xs text-brand">One more phone may join until {tm(t.joinUntil)}</p>
                : <button className="btn-ghost mt-2 !px-3 !py-1.5 text-xs" onClick={() => allowJoin(t.slug)}>Let another phone join</button>)}
            </div>
          ) : (
            <div key={t.id} className="glass p-4"><b>{t.label}</b><p className="text-sm text-mute">Available</p></div>
          ))}
        </div>
      )}
    </div>
  );
}
