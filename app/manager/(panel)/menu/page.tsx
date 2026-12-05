"use client";
import { useCallback, useEffect, useState } from "react";
import DishImg from "@/components/DishImg";

// Shrinks a photo to max 800px JPEG (about 100 KB) before upload.
async function shrink(f: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(f); const k = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/jpeg", 0.82));
    return new File([blob], "dish.jpg", { type: "image/jpeg" });
  } catch { return f; }
}

export default function MenuManager() {
  const [cats, setCats] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [nw, setNw] = useState({ name: "", price: "", category_id: "", veg: true, description: "" });
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => { const j = await fetch("/api/manager/menu").then((r) => r.json()); setCats(j.categories); setItems(j.items); }, []);
  useEffect(() => { load(); }, [load]);
  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(""), 2500); };
  async function save(id: string, patch: any) {
    setItems((x) => x.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    const r = await fetch(`/api/manager/menu/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    flash(r.ok ? "Saved" : "Could not save");
  }
  async function upload(id: string, f?: File) {
    if (!f) return; const fd = new FormData(); fd.append("file", await shrink(f));
    const r = await fetch("/api/manager/upload", { method: "POST", body: fd }); const j = await r.json();
    if (r.ok) save(id, { image_url: j.url }); else flash(j.error || "Upload failed");
  }
  async function add() {
    const r = await fetch("/api/manager/menu", { method: "POST", body: JSON.stringify({ ...nw, category_id: nw.category_id }) });
    if (r.ok) { setNw({ name: "", price: "", category_id: nw.category_id, veg: true, description: "" }); load(); flash("Added"); } else flash((await r.json()).error);
  }
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="font-serif text-2xl font-bold text-brand">Menu management</h1><span className="text-sm text-brand">{msg}</span></div>
      <p className="text-sm text-mute">Changes apply to customer menus immediately. Past orders and invoices keep their original prices.</p>
      <div className="glass mt-4 grid gap-2 p-4 sm:grid-cols-6">
        <input className="input sm:col-span-2" placeholder="New item name" value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} />
        <select className="input" value={nw.category_id} onChange={(e) => setNw({ ...nw, category_id: e.target.value })}><option value="">Category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <input className="input" type="number" placeholder="Price ₹" value={nw.price} onChange={(e) => setNw({ ...nw, price: e.target.value })} />
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={nw.veg} onChange={(e) => setNw({ ...nw, veg: e.target.checked })} />Veg</label>
        <button className="btn" onClick={add} disabled={!nw.name || !nw.price || !nw.category_id}>Add item</button>
      </div>
      {cats.map((c) => (
        <section key={c.id} className="mt-6">
          <h2 className="mb-2 font-serif text-lg font-bold text-brand">{c.name}</h2>
          <div className="space-y-2">
            {items.filter((i) => i.category_id === c.id).map((i) => (
              <div key={i.id} className="glass flex flex-wrap items-center gap-3 p-3">
                <label className="cursor-pointer" title="Upload photo">
                  <DishImg src={i.image_url} cat={c.slug} alt="" className="h-14 w-14 rounded-xl object-cover" />
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(i.id, e.target.files?.[0])} />
                </label>
                <input className="input min-w-40 flex-1" defaultValue={i.name} onBlur={(e) => e.target.value !== i.name && save(i.id, { name: e.target.value })} />
                <input className="input w-24" type="number" defaultValue={i.price} onBlur={(e) => Number(e.target.value) !== Number(i.price) && save(i.id, { price: Number(e.target.value) })} />
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={i.veg} onChange={(e) => save(i.id, { veg: e.target.checked })} />Veg</label>
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={i.available} onChange={(e) => save(i.id, { available: e.target.checked })} />Available</label>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
