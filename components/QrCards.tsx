"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function QrCards({ tables }: { tables: { slug: string; label: string; k: string }[] }) {
  const [base, setBase] = useState("");
  const [imgs, setImgs] = useState<Record<string, string>>({});
  useEffect(() => { setBase((process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, "")); }, []);
  useEffect(() => {
    if (!base) return;
    Promise.all(tables.map(async (t) => [t.slug, await QRCode.toDataURL(`${base}/${t.slug}${t.k ? `?k=${t.k}` : ""}`, { margin: 1, width: 360, color: { dark: "#24443B", light: "#FFFFFF" } })] as const)).then((r) => setImgs(Object.fromEntries(r)));
  }, [base, tables]);
  return (
    <div>
      <div className="no-print mb-4"><p className="text-sm text-mute">Each QR opens <b>{base || "..."}/tableNN</b> with a secret code for that table, so typing another table's link does not work. Print these after your final domain is connected, and keep them on their own tables.</p><button className="btn mt-2" onClick={() => window.print()}>Print all</button></div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {tables.map((t) => (
          <div key={t.slug} className="rounded-2xl border border-brand/20 bg-white p-4 text-center">
            <img src="/logo.png" alt="" className="mx-auto h-10 w-10 rounded-full" />
            {imgs[t.slug] && <img src={imgs[t.slug]} alt={`QR for ${t.label}`} className="mx-auto mt-2 w-full" />}
            <b className="block font-serif text-lg text-brand">{t.label}</b>
            <small className="text-mute">Scan to order</small>
          </div>
        ))}
      </div>
    </div>
  );
}
