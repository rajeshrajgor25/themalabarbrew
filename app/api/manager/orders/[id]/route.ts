import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID } from "@/lib/data";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { status } = (await req.json()) as any;
  if (!ID.test(id) || !["pending", "received", "preparing", "ready", "served", "cancelled"].includes(status)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  try { await fs().collection("orders").doc(id).update({ status }); } catch { return NextResponse.json({ error: "Order not found" }, { status: 404 }); }
  return NextResponse.json({ ok: true });
}
