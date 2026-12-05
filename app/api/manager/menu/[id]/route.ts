import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID } from "@/lib/data";

// Item edits never touch past orders: orders keep their own name and price snapshot.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = (await req.json()) as any;
  if (!ID.test(id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  const patch: Record<string, any> = {};
  if ("name" in b) patch.name = String(b.name).slice(0, 80);
  if ("description" in b) patch.description = String(b.description).slice(0, 200);
  if ("price" in b && Number(b.price) >= 0) patch.price = Number(b.price);
  if ("veg" in b) patch.veg = !!b.veg;
  if ("available" in b) patch.available = !!b.available;
  if ("image_url" in b) patch.imageUrl = b.image_url ? String(b.image_url) : null;
  if ("category_id" in b && ID.test(String(b.category_id))) patch.categoryId = String(b.category_id);
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  try { await fs().collection("menuItems").doc(id).update(patch); } catch { return NextResponse.json({ error: "Item not found" }, { status: 404 }); }
  return NextResponse.json({ ok: true });
}
