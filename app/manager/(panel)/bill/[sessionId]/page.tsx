"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Invoice from "@/components/Invoice";

export default function BillPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [d, setD] = useState<any>(null);
  const [disc, setDisc] = useState("");
  const [gst, setGst] = useState(true);
  const [method, setMethod] = useState<"cash" | "upi">("cash");
  const [ref, setRef] = useState("");
  const [size, setSize] = useState("80");
  const [copy, setCopy] = useState("Customer copy");
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => { const r = await fetch(`/api/manager/bill?sessionId=${sessionId}`); setD(r.ok ? await r.json() : { error: true }); }, [sessionId]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <p className="py-10 text-center text-mute">Loading...</p>;
  if (d.error) return <p className="py-10 text-center">Bill not found. <Link href="/manager" className="underline">Back</Link></p>;

  const open = d.session.status === "open", inv = d.invoice, pay = d.payment;
  const pct = Number(d.settings?.gst_percent || 0);
  const dv = Math.min(Math.max(Number(disc) || 0, 0), d.subtotal);
  const tax = gst ? Math.round(((d.subtotal - dv) * pct) / 100) : 0;
  const totals = inv ? { subtotal: Number(inv.subtotal), discount: Number(inv.discount), tax: Number(inv.tax), total: Number(inv.total) } : { subtotal: d.subtotal, discount: dv, tax, total: d.subtotal - dv + tax };

  async function post(url: string, body: any) {
    const r = await fetch(url, { method: "POST", body: JSON.stringify(body) }); const j = await r.json();
    if (!r.ok) setMsg(j.error || "Failed"); else setMsg("");
    await load(); return r.ok;
  }
  const wa = `https://wa.me/?text=${encodeURIComponent(`The Malabar Brew bill\n${d.session.table} · ${d.session.customer}\n${d.lines.map((l: any) => `${l.name} x${l.qty} = ₹${l.price * l.qty}`).join("\n")}\nTotal: ₹${totals.total}${d.settings?.upi_id ? `\nPay via UPI: ${d.settings.upi_id}` : ""}`)}`;
  const paySection = (billed: boolean) => (
    <div className="mt-3">
      <div className="flex gap-2">{(["cash", "upi"] as const).map((m) => <button key={m} className={`chip flex-1 uppercase ${method === m ? "chip-on" : ""}`} onClick={() => setMethod(m)}>{m}</button>)}</div>
      {method === "upi" && <input className="input mt-2" placeholder="UPI reference (optional). Verify the payment first" value={ref} onChange={(e) => setRef(e.target.value)} />}
      <button className="btn mt-3 w-full" onClick={() => confirm(`Confirm ${method.toUpperCase()} payment of ₹${totals.total} received?`) && post("/api/manager/pay", { sessionId, method, billed, discount: dv, upiRef: ref })}>
        {billed ? "Confirm payment received" : "Confirm payment without bill"}
      </button>
    </div>
  );

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="no-print space-y-4">
        <Link href="/manager" className="text-sm text-brand underline">← Dashboard</Link>
        <div className="glass p-5">
          <h1 className="font-serif text-xl font-bold text-brand">{d.session.table} · {d.session.customer}</h1>
          {!open && <p className="mt-1 text-sm text-mute">{pay ? `Paid ${pay.method.toUpperCase()} ₹${pay.amount} · ${pay.billed ? "with invoice" : "no bill"}. Session closed.` : "Session closed."}</p>}
          {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
          {open && d.pending > 0 && <p className="mt-2 text-sm text-red-700">{d.pending} order(s) are waiting for approval. Accept or reject them on the dashboard before billing.</p>}
          {open && <button className="mt-3 block text-sm text-red-700 underline" onClick={async () => { if (confirm("Cancel this whole session? Its orders are cancelled and nothing is recorded as sales.")) { const r = await fetch("/api/manager/cancel-session", { method: "POST", body: JSON.stringify({ sessionId }) }); if (r.ok) window.location.href = "/manager"; else setMsg("Could not cancel"); } }}>Cancel this session (fake or mistaken orders)</button>}

          {open && !inv && (<>
            <div className="mt-4 flex items-center gap-3">
              <input className="input" type="number" min="0" placeholder="Discount ₹" value={disc} onChange={(e) => setDisc(e.target.value)} />
              <label className="flex items-center gap-1.5 whitespace-nowrap text-sm"><input type="checkbox" checked={gst} onChange={(e) => setGst(e.target.checked)} />GST {pct}%</label>
            </div>
            <button className="btn mt-3 w-full" onClick={() => post("/api/manager/invoice", { sessionId, discount: dv, applyGst: gst })}>Generate invoice</button>
            <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold text-brand">Payment without bill</summary>{paySection(false)}</details>
          </>)}

          {open && inv && (<>
            <p className="mt-3 text-sm text-mute">Invoice generated. Print or share it, then confirm payment.</p>
            {paySection(true)}
          </>)}

          {inv && (
            <div className="mt-5 border-t border-brand/10 pt-4">
              <div className="grid grid-cols-2 gap-2">
                <select className="input" value={size} onChange={(e) => setSize(e.target.value)}><option value="58">58mm thermal</option><option value="80">80mm thermal</option><option value="a4">A4</option></select>
                <select className="input" value={copy} onChange={(e) => setCopy(e.target.value)}><option>Customer copy</option><option>Restaurant copy</option></select>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2"><button className="btn" onClick={() => window.print()}>{open ? "Print bill" : "Reprint"}</button><a className="btn-ghost" href={wa} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a></div>
              <p className="mt-2 text-xs text-mute">Tip: choose "Save as PDF" in the print window to download a PDF. Printing never creates a new invoice.</p>
            </div>
          )}
        </div>
      </div>
      <div className="overflow-auto"><style>{`@media print{@page{margin:${size === "a4" ? "12mm" : "2mm"}}}`}</style>
        <Invoice data={d} totals={totals} size={size} copy={copy} paid={!open} />
      </div>
    </div>
  );
}
