"use client";
import { useEffect, useState } from "react";

export default function Settings() {
  const [s, setS] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const load = () => fetch("/api/manager/settings").then((r) => r.json()).then(setS);
  useEffect(() => { load(); }, []);
  if (!s) return <p className="py-8 text-mute">Loading...</p>;
  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(""), 4000); };
  async function save(patch: any = s) { const r = await fetch("/api/manager/settings", { method: "PATCH", body: JSON.stringify(patch) }); flash(r.ok ? "Saved" : "Could not save"); if (r.ok) load(); }
  function setHere() {
    if (!navigator.geolocation) { flash("This browser cannot share location."); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => save({ geo_lat: p.coords.latitude, geo_lng: p.coords.longitude }),
      () => flash("Location was blocked. Allow location for this site and try again."), { enableHighAccuracy: true, timeout: 15000 });
  }
  const f = (k: string, label: string, type = "text") => (
    <label className="block text-sm font-medium">{label}<input type={type} className="input mt-1" value={s[k] ?? ""} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></label>
  );
  const geo = s.geo_lat != null && s.geo_lng != null;
  return (
    <div className="max-w-md space-y-5">
      <h1 className="font-serif text-2xl font-bold text-brand">Restaurant settings</h1>
      <div className="glass space-y-3 p-5">
        {f("address", "Address (printed on bills)")}{f("phone", "Phone")}{f("upi_id", "UPI ID (shown as QR on bills)")}{f("gst_percent", "GST %", "number")}
        <button className="btn w-full" onClick={() => save({ address: s.address, phone: s.phone, upi_id: s.upi_id, gst_percent: s.gst_percent })}>Save settings</button>
      </div>
      <div className="glass space-y-3 p-5">
        <h2 className="font-serif text-lg font-bold text-brand">Ordering protection</h2>
        <p className="text-sm text-mute">Stops people from ordering from home using a table link.</p>
        <p className="text-sm"><b>Location check:</b> {geo ? <span className="text-brand">ON. Guests must be near your saved spot.</span> : <span className="text-red-700">OFF</span>}</p>
        <button className="btn w-full" onClick={setHere}>{geo ? "Update: use where I am standing now" : "Set cafe location to where I am standing now"}</button>
        <p className="text-xs text-mute">Do this on your phone, inside the cafe, with location allowed.</p>
        {f("geo_radius", "Allowed distance in metres", "number")}
        {geo && <button className="btn-ghost w-full" onClick={() => confirm("Turn the location check off?") && save({ geo_lat: null })}>Turn location check off</button>}
        <label className="flex items-start gap-2 text-sm font-medium"><input type="checkbox" className="mt-1" checked={s.qr_lock !== false} onChange={(e) => setS({ ...s, qr_lock: e.target.checked })} /><span>Only the QR code opens ordering (recommended)<span className="block font-normal text-mute">Each table's QR carries a secret code. A typed link such as /table01 only shows the menu.</span></span></label>
        <label className="block text-sm font-medium">Phones at one table
          <select className="input mt-1" value={s.join_mode || "owner"} onChange={(e) => setS({ ...s, join_mode: e.target.value })}>
            <option value="owner">One phone per table: the phone that scans first orders until payment (recommended)</option>
            <option value="open">Everyone at the table can order from their own phone</option>
          </select>
          <span className="mt-1 block text-xs font-normal text-mute">In "one phone" mode, a friend's phone is refused unless you tap "Let another phone join" on the Tables screen.</span></label>
        <button className="btn-ghost w-full" onClick={async () => { if (confirm("All printed QR codes will stop working until you print the new ones. Continue?")) { const r = await fetch("/api/manager/qr-regenerate", { method: "POST" }); flash(r.ok ? "New codes created. Print them from the QR codes page." : "Could not do that"); } }}>Create new QR codes (old ones stop working)</button>
        <label className="block text-sm font-medium">Staff approval of new orders
          <select className="input mt-1" value={s.approval || "auto"} onChange={(e) => setS({ ...s, approval: e.target.value })}>
            <option value="auto">Automatic: needed only while the location check is off</option>
            <option value="always">Always: every order waits for me to accept</option>
            <option value="never">Never: orders go straight to the kitchen</option>
          </select></label>
        <button className="btn w-full" onClick={() => save({ geo_radius: s.geo_radius, approval: s.approval, qr_lock: s.qr_lock !== false, join_mode: s.join_mode || "owner" })}>Save protection settings</button>
      </div>
      <p className="text-sm text-brand">{msg}</p>
    </div>
  );
}
