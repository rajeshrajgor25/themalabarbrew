import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ensureSeed } from "@/lib/data";
export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const d = await fs().collection("settings").doc("main").get();
  return NextResponse.json({ address: "", phone: "", upi_id: "", gst_percent: 5, geo_radius: 150, approval: "auto", qr_lock: true, join_mode: "owner", ...(d.data() || {}) });
}
export async function PATCH(req: NextRequest) {
  const b = (await req.json()) as any;
  const patch: Record<string, any> = {};
  if ("address" in b) patch.address = String(b.address || "").slice(0, 200);
  if ("phone" in b) patch.phone = String(b.phone || "").slice(0, 30);
  if ("upi_id" in b) patch.upi_id = String(b.upi_id || "").trim().slice(0, 80);
  if ("gst_percent" in b) patch.gst_percent = Math.min(Math.max(Number(b.gst_percent) || 0, 0), 28);
  if ("geo_radius" in b) patch.geo_radius = Math.min(Math.max(Number(b.geo_radius) || 150, 30), 2000);
  if ("approval" in b && ["auto", "always", "never"].includes(b.approval)) patch.approval = b.approval;
  if ("join_mode" in b && ["owner", "open"].includes(b.join_mode)) patch.join_mode = b.join_mode;
  if ("qr_lock" in b) patch.qr_lock = !!b.qr_lock;
  if ("geo_lat" in b) { // null clears the location check
    if (b.geo_lat === null) { patch.geo_lat = null; patch.geo_lng = null; }
    else if (Math.abs(Number(b.geo_lat)) <= 90 && Math.abs(Number(b.geo_lng)) <= 180) { patch.geo_lat = Number(b.geo_lat); patch.geo_lng = Number(b.geo_lng); }
  }
  await fs().collection("settings").doc("main").set(patch, { merge: true });
  return NextResponse.json({ ok: true });
}
