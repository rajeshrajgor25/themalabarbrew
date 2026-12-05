"use client";
import { useCallback, useEffect, useState } from "react";

const rs = (n: number) => "₹" + Math.round(n * 100) / 100;
const iso = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
const ago = (n: number) => iso(new Date(Date.now() - n * 864e5));

export default function Reports() {
  const [from, setFrom] = useState(ago(0));
  const [to, setTo] = useState(ago(0));
  const [d, setD] = useState<any>(null);
  const load = useCallback(async () => { setD(await fetch(`/api/manager/report?from=${from}&to=${to}`).then((r) => r.json())); }, [from, to]);
  useEffect(() => { load(); }, [load]);
  const range = (n: number) => { setFrom(ago(n)); setTo(ago(0)); };
  const List = ({ title, rows }: { title: string; rows: any[] }) => (
    <div className="glass p-4"><h3 className="font-semibold text-brand">{title}</h3>
      {!rows?.length ? <p className="mt-2 text-sm text-mute">No data</p> : rows.map((r, i) => <div key={i} className="flex justify-between border-b border-brand/10 py-1.5 text-sm"><span>{r.name}</span><b>{r.qty != null ? `${r.qty} sold` : rs(r.revenue)}</b></div>)}
    </div>
  );
  return (
    <div>
      <h1 className="no-print font-serif text-2xl font-bold text-brand">Sales reports</h1>
      <div className="no-print mt-3 flex flex-wrap items-center gap-2">
        <button className="chip" onClick={() => range(0)}>Today</button><button className="chip" onClick={() => range(6)}>Last 7 days</button><button className="chip" onClick={() => range(29)}>Last 30 days</button>
        <input type="date" className="input !w-auto" value={from} onChange={(e) => setFrom(e.target.value)} /><span>to</span><input type="date" className="input !w-auto" value={to} onChange={(e) => setTo(e.target.value)} />
        <a className="btn-ghost" href={`/api/manager/report?from=${from}&to=${to}&format=csv`}>Export Excel (CSV)</a>
        <button className="btn-ghost" onClick={() => window.print()}>Export PDF</button>
      </div>
      {!d ? <p className="py-8 text-mute">Loading...</p> : (<>
        <p className="mt-4 text-sm text-mute">{d.from} to {d.to}. Collected money counts confirmed payments only, so nothing is counted twice.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Collected", rs(d.total)], ["Cash", rs(d.cash)], ["UPI", rs(d.upi)], ["Payments", d.payments], ["No-bill payments", `${d.noBillCount} (${rs(d.noBillAmount)})`]].map(([l, v]) => <div key={l as string} className="glass p-4"><small className="text-mute">{l}</small><div className="text-lg font-bold text-brand">{v}</div></div>)}
        </div>
        <div className="glass mt-4 p-4"><h3 className="font-semibold text-brand">Daily comparison</h3>
          {Object.keys(d.daily).length ? Object.entries(d.daily).map(([k, v]: any) => <div key={k} className="flex justify-between border-b border-brand/10 py-1.5 text-sm"><span>{k}</span><span>Cash {rs(v.cash)} · UPI {rs(v.upi)} · <b>{rs(v.total)}</b></span></div>) : <p className="mt-2 text-sm text-mute">No payments in this range.</p>}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2"><List title="Top 10 items" rows={d.top} /><List title="Least-selling items" rows={d.least} /><List title="Category-wise sales" rows={d.categories} /></div>
      </>)}
    </div>
  );
}
