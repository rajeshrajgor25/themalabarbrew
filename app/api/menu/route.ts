import { NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ensureSeed, sortBy } from "@/lib/data";
export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const db = fs();
  const [c, i] = await Promise.all([db.collection("categories").get(), db.collection("menuItems").get()]);
  const categories = sortBy(c.docs.map((d) => ({ id: d.id, slug: d.id, ...(d.data() as { name: string; sort: number }) })));
  const items = sortBy(i.docs.map((d) => {
    const x = d.data();
    return { id: d.id, category_id: x.categoryId, name: x.name, description: x.description || "", price: x.price, veg: !!x.veg, available: !!x.available, sort: x.sort ?? 0, image: x.imageUrl || null };
  }));
  return NextResponse.json({ categories, items });
}
