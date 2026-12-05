"use client";
import { useState } from "react";

export default function ManagerLogin() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/manager/login", { method: "POST", body: JSON.stringify({ password: pw }) });
    if (r.ok) window.location.href = "/manager"; else { setErr("Wrong password. Please try again."); setBusy(false); }
  }
  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <form onSubmit={go} className="glass w-full max-w-sm p-7 text-center">
        <img src="/logo.png" alt="" className="mx-auto h-20 w-20 rounded-full" />
        <h1 className="mt-3 font-serif text-2xl font-bold text-brand">Manager login</h1>
        <p className="mt-1 text-sm text-mute">The Malabar Brew</p>
        <input type="password" className="input mt-5" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus autoComplete="current-password" />
        {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
        <button className="btn mt-4 w-full" disabled={busy || !pw}>{busy ? "Checking..." : "Log in"}</button>
      </form>
    </main>
  );
}
