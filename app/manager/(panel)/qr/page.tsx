import { fs } from "@/lib/firebase";
import { ensureSeed, sortBy } from "@/lib/data";
import QrCards from "@/components/QrCards";
import { getGuard } from "@/lib/guard";
import { tableToken } from "@/lib/qrtoken";
export const dynamic = "force-dynamic";

export default async function QrPage() {
  await ensureSeed();
  const snap = await fs().collection("tables").get();
  const tables = sortBy(snap.docs.map((d) => ({ slug: d.id, label: d.data().label as string, sort: d.data().sort as number })));
  const g = await getGuard();
  const withKeys = tables.map((t) => ({ ...t, k: g.qrLock ? tableToken(t.slug, g.qrVersion) : "" }));
  return (<div><h1 className="no-print mb-3 font-serif text-2xl font-bold text-brand">Table QR codes</h1><QrCards tables={withKeys} /></div>);
}
