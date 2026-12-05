"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import DishImg from "./DishImg";

type Item = { id: string; category_id: string; name: string; description: string; price: number; veg: boolean; available: boolean; image: string | null };
type Cat = { id: string; name: string; slug: string };
const rs = (n: number) => "₹" + Math.round(n * 100) / 100;

function Dot({ veg }: { veg: boolean }) {
  const c = veg ? "#2E8B57" : "#C0392B";
  return <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px]" style={{ borderColor: c }}><i className="h-1.5 w-1.5 rounded-full" style={{ background: c }} /></span>;
}
function Qty({ q, onChange, disabled }: { q: number; onChange: (d: number) => void; disabled?: boolean }) {
  if (disabled) return <span className="text-xs text-mute">Unavailable</span>;
  return q ? (
    <span className="inline-flex items-center rounded-xl bg-brand text-cream">
      <button aria-label="Remove one" className="px-3 py-1 text-lg" onClick={() => onChange(-1)}>−</button>
      <b className="min-w-5 text-center text-sm">{q}</b>
      <button aria-label="Add one" className="px-3 py-1 text-lg" onClick={() => onChange(1)}>+</button>
    </span>
  ) : <button className="rounded-xl border border-brand px-5 py-1 text-sm font-semibold text-brand" onClick={() => onChange(1)}>Add</button>;
}

export default function TableMenu({ slug, label, k, scanOk }: { slug: string; label: string; k: string; scanOk: boolean }) {
  const key = `tmb-session-${slug}`;
  const [cats, setCats] = useState<Cat[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [sess, setSess] = useState<{ id: string; name: string; key: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [sheet, setSheet] = useState<null | "cart" | "orders" | "ai">(null);
  const [nameIn, setNameIn] = useState("");
  const [toast, setToast] = useState("");
  const [active, setActive] = useState(0);
  const [q, setQ] = useState("");
  const [chat, setChat] = useState<{ r: "u" | "b"; t: string; ids?: string[] }[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const say = (t: string, ms = 2800) => { setToast(t); setTimeout(() => setToast(""), ms); };

  useEffect(() => { fetch("/api/menu").then((r) => r.json()).then((d) => { setCats(d.categories); setItems(d.items); }); }, []);

  const poll = useCallback(async (id: string, skey: string) => {
    const d = await fetch(`/api/session?id=${id}&key=${encodeURIComponent(skey)}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (!d) return;
    if (!d.open) { localStorage.removeItem(key); setSess(null); setOrders([]); setCart({}); say("Your session is closed. Thank you for visiting!"); return; }
    setOrders(d.orders);
  }, [key]);

  useEffect(() => {
    const s = localStorage.getItem(key);
    if (s) { try { const o = JSON.parse(s); setSess(o); poll(o.id, o.key || ""); } catch {} }
    setReady(true);
  }, [key, poll]);
  useEffect(() => { if (!sess) return; const t = setInterval(() => poll(sess.id, sess.key), 5000); return () => clearInterval(t); }, [sess, poll]);

  async function start() {
    if (!nameIn.trim()) return;
    let deviceId = localStorage.getItem("tmb-device") || ""; if (!deviceId) { deviceId = crypto.randomUUID(); localStorage.setItem("tmb-device", deviceId); }
    const post = async (extra: object = {}) => { const r = await fetch("/api/session", { method: "POST", body: JSON.stringify({ slug, name: nameIn, k, deviceId, ...extra }) }); return { status: r.status, d: await r.json() }; };
    let r = await post();
    if (r.status === 428) { // the cafe asks guests to confirm they are inside
      const pos = await new Promise<GeolocationPosition | null>((res) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(res, () => res(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }) : res(null));
      if (!pos) { say("Please allow location access so we know you are at the cafe, or ask our staff for help.", 7000); return; }
      r = await post({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy });
    }
    if (r.status === 403 && r.d.code === "need_scan") { say("Please scan the QR code on your own table to order.", 7000); return; }
    if (r.status === 409 && r.d.code === "table_busy") { say(r.d.error, 9000); return; }
    if (r.status === 403 && r.d.code === "too_far") { say(`You seem to be about ${r.d.distance} m away from the cafe. Ordering is only for guests sitting inside.`, 7000); return; }
    const d = r.d;
    if (d.id) { const o = { id: d.id, name: d.name, key: d.key }; localStorage.setItem(key, JSON.stringify(o)); setSess(o); poll(d.id, d.key); } else say(d.error || "Could not start", 5000);
  }
  const chg = (id: string, d: number) => setCart((c) => { const n = Math.max(0, (c[id] || 0) + d); const x = { ...c }; if (n) x[id] = n; else delete x[id]; return x; });
  const locked = ready && !sess && !scanOk;
  const lines = items.filter((i) => cart[i.id]);
  const count = lines.reduce((x, i) => x + cart[i.id], 0);
  const total = lines.reduce((x, i) => x + cart[i.id] * i.price, 0);

  async function place() {
    if (!sess || !lines.length) return;
    const r = await fetch("/api/order", { method: "POST", body: JSON.stringify({ sessionId: sess.id, key: sess.key, items: lines.map((i) => ({ id: i.id, qty: cart[i.id] })) }) });
    const d = await r.json();
    if (r.ok) { setCart({}); setSheet(null); say(d.pending ? `Order #${String(d.seq).padStart(3, "0")} sent. Our staff will confirm it shortly.` : `Order #${String(d.seq).padStart(3, "0")} placed. You can order again anytime.`, 4000); poll(sess.id, sess.key); }
    else say(d.error || "Could not place order");
  }

  async function ask(text: string) {
    if (!text.trim()) return;
    setChat((c) => [...c, { r: "u", t: text }]); setQ(""); setSheet("ai"); setBusy(true);
    const d = await fetch("/api/assistant", { method: "POST", body: JSON.stringify({ message: text }) }).then((r) => r.json()).catch(() => ({ reply: "Sorry, something went wrong.", ids: [] }));
    setBusy(false); setChat((c) => [...c, { r: "b", t: d.reply, ids: d.ids }]);
  }
  const recRef = useRef<any>(null);
  function listen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { say("Voice is not supported on this browser. Please type your dish."); return; }
    if (listening) { recRef.current?.stop(); return; }
    const r = new SR(); recRef.current = r; r.lang = "en-IN";
    r.onresult = (e: any) => ask(e.results[0][0].transcript);
    r.onend = () => setListening(false); r.onerror = () => { setListening(false); say("Could not hear you. Please try again."); };
    setListening(true); r.start();
  }

  const row = (i: Item) => (
    <div key={i.id} className="glass flex gap-3 p-3">
      <DishImg src={i.image} cat={i.category_id} alt={i.name} className={`h-20 w-20 shrink-0 rounded-xl object-cover ${i.available ? "" : "grayscale opacity-60"}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 font-semibold"><Dot veg={i.veg} />{i.name}</div>
        <p className="mb-2 text-[13px] text-mute">{i.description}</p>
        <div className="flex items-center justify-between"><span className="font-semibold">{rs(i.price)}</span>{locked ? null : <Qty q={cart[i.id] || 0} onChange={(d) => chg(i.id, d)} disabled={!i.available} />}</div>
      </div>
    </div>
  );

  return (
    <div className="px-4">
      <header className="pt-5">
        <div className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-4 text-cream shadow-glass">
          <img src="/logo.png" alt="" className="h-16 w-16 rounded-full" />
          <div className="flex-1"><h1 className="font-serif text-2xl font-bold leading-tight">The Malabar Brew</h1><p className="text-sm text-cream/70">Chai, coffee and comfort food</p></div>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="rounded-full bg-brand/10 px-3 py-1 font-semibold text-brand">{label}{sess ? ` · ${sess.name}` : ""}</span>
          {sess && <button className="rounded-full bg-brand/10 px-3 py-1 font-semibold text-brand" onClick={() => setSheet("orders")}>My orders{orders.length ? ` (${orders.length})` : ""}</button>}
        </div>
        <div className="glass mt-3 flex items-center gap-2 p-2">
          <input className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-none" placeholder="Say or type a dish, e.g. cappuccino" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask(q)} aria-label="Search dishes" />
          <button onClick={listen} aria-label="Speak your order" className={`flex h-10 w-10 items-center justify-center rounded-full bg-brand text-cream ${listening ? "animate-pulse" : ""}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
          </button>
          <button className="btn !py-2 !px-4 text-sm" onClick={() => ask(q)}>Ask</button>
        </div>
      </header>

      <nav className="sticky top-0 z-10 -mx-4 mt-3 flex gap-2 overflow-x-auto border-b border-brand/10 bg-cream/60 px-4 py-3 backdrop-blur-xl [scrollbar-width:none]">
        {cats.map((c, i) => (
          <button key={c.id} className={`chip ${i === active ? "chip-on" : ""}`} onClick={() => { setActive(i); document.getElementById(`c${c.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>{c.name}</button>
        ))}
      </nav>

      {cats.map((c) => (
        <section key={c.id} id={`c${c.id}`} className="scroll-mt-16">
          <h2 className="mb-2 mt-6 font-serif text-xl font-bold text-brand">{c.name}</h2>
          <div className="space-y-2.5">{items.filter((i) => i.category_id === c.id).map(row)}</div>
        </section>
      ))}

      {locked && <div className="mt-3 rounded-2xl border border-gold bg-gold/15 p-4 text-sm text-brand"><b>Scan the QR code on your table to order.</b> You can browse the menu here, but ordering opens only from the QR code at your own table.</div>}
      {count > 0 && !locked && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-cream/60 p-3 backdrop-blur-xl" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
          <button className="btn mx-auto w-full max-w-xl justify-between !py-3.5" onClick={() => setSheet("cart")}><span>{count} {count === 1 ? "item" : "items"}</span><span>View cart {rs(total)}</span></button>
        </div>
      )}

      {ready && !sess && scanOk && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 backdrop-blur-sm">
          <div className="glass w-full max-w-xl rounded-b-none bg-cream/90 p-5" style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom))" }}>
            <h2 className="font-serif text-2xl font-bold text-brand">Welcome to The Malabar Brew</h2>
            <p className="mt-1 text-sm text-mute">You are at {label}. What should we call you?</p>
            <input className="input mt-3" placeholder="Your name" value={nameIn} onChange={(e) => setNameIn(e.target.value)} onKeyDown={(e) => e.key === "Enter" && start()} autoComplete="given-name" />
            <button className="btn mt-3 w-full" onClick={start}>Start ordering</button>
          </div>
        </div>
      )}

      {sheet && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && setSheet(null)}>
          <div className="max-h-[85vh] w-full max-w-xl overflow-auto rounded-t-3xl border border-white/70 bg-cream/90 p-5 backdrop-blur-xl" style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom))" }}>
            {sheet === "cart" && (<>
              <h3 className="font-serif text-xl font-bold text-brand">Your cart</h3>
              {lines.map((i) => (
                <div key={i.id} className="flex items-center justify-between gap-2 border-b border-brand/10 py-3"><span className="flex-1">{i.name}<br /><small className="text-mute">{rs(i.price)}</small></span><Qty q={cart[i.id]} onChange={(d) => chg(i.id, d)} /><b className="w-16 text-right">{rs(i.price * cart[i.id])}</b></div>
              ))}
              {!lines.length && <p className="py-4 text-mute">Your cart is empty.</p>}
              <div className="flex justify-between py-3 text-lg font-semibold"><span>Total</span><span>{rs(total)}</span></div>
              <button className="btn w-full" disabled={!lines.length} onClick={place}>Place order</button>
              <button className="btn-ghost mt-2 w-full" onClick={() => setSheet(null)}>Keep browsing</button>
            </>)}
            {sheet === "orders" && (<>
              <h3 className="font-serif text-xl font-bold text-brand">Your orders{sess ? ` · ${sess.name}` : ""}</h3>
              {!orders.length && <p className="py-4 text-mute">No orders yet.</p>}
              {orders.map((o) => (
                <div key={o.seq} className="border-b border-brand/10 py-3">
                  <div className="flex justify-between"><b>Order #{String(o.seq).padStart(3, "0")}</b><span className="rounded-full bg-brand/10 px-3 py-0.5 text-xs font-semibold text-brand">{o.status === "pending" ? "Waiting for staff" : o.status === "cancelled" ? "Cancelled" : o.status.charAt(0).toUpperCase() + o.status.slice(1)}</span></div>
                  <p className="mt-1 text-sm text-mute">{o.items.map((i: any) => `${i.qty} × ${i.name}`).join(", ")}</p>
                  <p className="text-right font-semibold">{rs(o.total)}</p>
                </div>
              ))}
              {orders.length > 0 && <><div className="flex justify-between py-3 text-lg font-semibold"><span>Running total</span><span>{rs(orders.filter((o) => o.status !== "pending" && o.status !== "cancelled").reduce((x, o) => x + o.total, 0))}</span></div><p className="text-sm text-mute">Ask our staff for the final bill when you are done.</p></>}
              <button className="btn-ghost mt-3 w-full" onClick={() => setSheet(null)}>Close</button>
            </>)}
            {sheet === "ai" && (<>
              <h3 className="font-serif text-xl font-bold text-brand">Ask The Malabar Brew</h3>
              <div className="mt-3 flex flex-col gap-2.5">
                {chat.map((m, k) => (
                  <div key={k} className={m.r === "u" ? "max-w-[85%] self-end rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-cream" : "max-w-[95%] self-start rounded-2xl rounded-bl-sm border border-brand/10 bg-white/60 px-3 py-2"}>
                    {m.t}
                    {m.ids?.map((id) => { const i = items.find((x) => x.id === id); return i ? <div key={id} className="glass mt-2 flex items-center justify-between gap-2 p-2.5"><span className="flex items-center gap-1.5 font-semibold"><Dot veg={i.veg} />{i.name}<small className="font-normal text-mute">{rs(i.price)}</small></span><Qty q={cart[i.id] || 0} onChange={(d) => chg(i.id, d)} /></div> : null; })}
                  </div>
                ))}
                {busy && <div className="self-start text-sm text-mute">Thinking...</div>}
              </div>
              <div className="glass mt-3 flex items-center gap-2 p-2">
                <input className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-none" placeholder="Ask for a dish or a suggestion" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask(q)} />
                <button onClick={listen} aria-label="Speak" className={`flex h-10 w-10 items-center justify-center rounded-full bg-brand text-cream ${listening ? "animate-pulse" : ""}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                </button>
                <button className="btn !py-2 !px-4 text-sm" onClick={() => ask(q)}>Send</button>
              </div>
              <div className="mt-2 flex gap-2">{count > 0 && <button className="btn flex-1" onClick={() => setSheet("cart")}>View cart {rs(total)}</button>}<button className="btn-ghost flex-1" onClick={() => setSheet(null)}>Close</button></div>
            </>)}
          </div>
        </div>
      )}
      {toast && <div className="fixed bottom-24 left-1/2 z-40 max-w-[90%] -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm text-cream">{toast}</div>}
    </div>
  );
}
