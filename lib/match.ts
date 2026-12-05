const STOP = new Set("add order me a an the of and i want please get some one two three four five to my cart for like would have can you give".split(" "));
export function findDishes(text: string, items: { id: string | number; name: string; description?: string; categories?: any }[]) {
  const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/)
    .filter((w) => w && !STOP.has(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
  if (!words.length) return [];
  return items
    .map((i) => {
      const name = i.name.toLowerCase();
      const all = `${name} ${i.categories?.name || ""} ${i.description || ""}`.toLowerCase();
      let s = 0;
      for (const w of words) { if (w.length < 3) continue; if (name.includes(w)) s += 3; else if (all.includes(w)) s += 1; }
      return { id: i.id, s };
    })
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4).map((x) => x.id);
}
