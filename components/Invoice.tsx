"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

const rs = (n: number) => "₹" + Number(n).toFixed(2);
export default function Invoice({ data, totals, size, copy, paid }: { data: any; totals: any; size: string; copy: string; paid: boolean }) {
  const [qr, setQr] = useState("");
  const upi = data.settings?.upi_id;
  useEffect(() => {
    if (upi && !paid) QRCode.toDataURL(`upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent("The Malabar Brew")}&am=${totals.total}&cu=INR`, { margin: 1, width: 180 }).then(setQr);
    else setQr("");
  }, [upi, paid, totals.total]);
  const w = size === "58" ? "w-[58mm] text-[10px]" : size === "80" ? "w-[80mm] text-[12px]" : "w-[190mm] text-[14px]";
  const when = new Date(data.invoice?.created_at || data.session.opened_at).toLocaleString("en-IN");
  return (
    <div className={`print-area mx-auto bg-white p-3 text-black ${w}`} style={{ fontFamily: "ui-monospace, Menlo, monospace" }}>
      <div className="text-center">
        <b className="text-[1.3em]">THE MALABAR BREW</b>
        {data.settings?.address && <div>{data.settings.address}</div>}
        {data.settings?.phone && <div>{data.settings.phone}</div>}
        <div className="mt-1 uppercase">{copy}</div>
      </div>
      <hr className="my-2 border-dashed border-black" />
      <div>{data.invoice ? `Invoice INV-${String(data.invoice.inv_no).padStart(4, "0")}` : "Bill preview (not yet an invoice)"}</div>
      <div>{when}</div>
      <div>{data.session.table} · {data.session.customer}</div>
      <hr className="my-2 border-dashed border-black" />
      {data.lines.map((l: any, i: number) => (
        <div key={i} className="flex justify-between gap-2"><span>{l.name} x{l.qty}</span><span>{rs(l.price * l.qty)}</span></div>
      ))}
      <hr className="my-2 border-dashed border-black" />
      <div className="flex justify-between"><span>Subtotal</span><span>{rs(totals.subtotal)}</span></div>
      {totals.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{rs(totals.discount)}</span></div>}
      {totals.tax > 0 && <div className="flex justify-between"><span>GST</span><span>{rs(totals.tax)}</span></div>}
      <div className="mt-1 flex justify-between text-[1.2em] font-bold"><span>TOTAL</span><span>{rs(totals.total)}</span></div>
      {qr && <div className="mt-3 text-center"><img src={qr} alt="Pay by UPI" className="mx-auto h-28 w-28" /><div>Scan to pay by UPI</div></div>}
      {paid && <div className="mt-2 text-center font-bold">PAID</div>}
      <div className="mt-3 text-center">Thank you. Visit again!</div>
    </div>
  );
}
