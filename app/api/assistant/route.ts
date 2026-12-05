import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ensureSeed } from "@/lib/data";
import { findDishes } from "@/lib/match";

export async function POST(req: NextRequest) {
  const { message } = (await req.json() as any);
  const text = String(message || "").slice(0, 300);
  await ensureSeed();
  const db = fs();
  const [ms, cs] = await Promise.all([db.collection("menuItems").where("available", "==", true).get(), db.collection("categories").get()]);
  const cname = new Map(cs.docs.map((d) => [d.id, d.data().name as string]));
  const items = ms.docs.map((d) => { const x = d.data(); return { id: d.id, name: x.name as string, description: x.description as string, price: x.price as number, veg: !!x.veg, categories: { name: cname.get(x.categoryId) } }; });
  const local = findDishes(text, items as any);
  const fallback = { reply: local.length ? "Here is what I found. Tap Add to put it in your cart." : "I could not find that on our menu. Try another dish name.", ids: local };
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json(fallback);
  try {
    const menu = items.map((i: any) => `${i.id}|${i.name}|${i.categories?.name}|${i.price}|${i.veg ? "veg" : "non-veg"}`).join("\n");
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: "claude-haiku-5-5", max_tokens: 300,
        system: "You are the friendly ordering assistant for The Malabar Brew, a cafe. Menu lines are id|name|category|price in rupees|diet. Reply with JSON only: {\"reply\":\"one or two short friendly sentences\",\"ids\":[up to 4 menu ids that match or suit the request]}. Use only ids from the menu. The customer adds items to the cart themselves.\n" + menu,
        messages: [{ role: "user", content: text }],
      }),
    });
    const j = await r.json() as any;
    const raw: string = j?.content?.[0]?.text || "";
    const parsed = JSON.parse(raw.match(/\{[\s\S]*\}/)?.[0] || "{}");
    const valid = new Set(items.map((i: any) => i.id));
    const ids = (parsed.ids || []).map(String).filter((n: string) => valid.has(n)).slice(0, 4);
    return NextResponse.json({ reply: String(parsed.reply || fallback.reply), ids: ids.length ? ids : local });
  } catch {
    return NextResponse.json(fallback);
  }
}
