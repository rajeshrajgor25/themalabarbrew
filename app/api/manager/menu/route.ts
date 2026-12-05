import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID, ensureSeed, sortBy } from "@/lib/data";
export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const db = fs();
  const [c, i] = await Promise.all([db.collection("categories").get(), db.collection("menuItems").get()]);
  const categories = sortBy(c.docs.map((d) => ({ id: d.id, slug: d.id, ...(d.data() as { name: string; sort: number }) })));
  const items = i.docs.map((d) => { const x = d.data(); return { id: d.id, category_id: x.categoryId, name: x.name, description: x.description || "", price: x.price, veg: !!x.veg, available: !!x.available, image_url: x.imageUrl || null, sort: x.sort ?? 0 }; }).sort((a, b) => a.sort - b.sort);
  return NextResponse.json({ categories, items });
}
export async function POST(req: NextRequest) {
  const b = (await req.json()) as any;
  if (!b.name || !ID.test(String(b.category_id)) || !(Number(b.price) >= 0)) return NextResponse.json({ error: "Name, category and price are required" }, { status: 400 });
  const ref = fs().collection("menuItems").doc();
  await ref.set({ categoryId: String(b.category_id), name: String(b.name).slice(0, 80), description: String(b.description || "").slice(0, 200), price: Number(b.price), veg: b.veg !== false, available: true, imageUrl: null, sort: Date.now() });
  return NextResponse.json({ id: ref.id });
}
