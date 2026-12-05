import { notFound } from "next/navigation";
import { fs } from "@/lib/firebase";
import { ensureSeed, ID } from "@/lib/data";
import TableMenu from "@/components/TableMenu";
import { getGuard } from "@/lib/guard";
import { validToken } from "@/lib/qrtoken";

export const dynamic = "force-dynamic";

export default async function TablePage({ params, searchParams }: { params: Promise<{ table: string }>; searchParams: Promise<{ k?: string }> }) {
  const { table } = await params;
  const { k } = await searchParams;
  if (!ID.test(table)) notFound();
  await ensureSeed();
  const t = await fs().collection("tables").doc(table).get();
  if (!t.exists) notFound();
  const g = await getGuard();
  const scanOk = !g.qrLock || validToken(table, k, g.qrVersion);
  return <TableMenu slug={table} label={t.data()!.label} k={scanOk ? String(k || "") : ""} scanOk={scanOk} />;
}
