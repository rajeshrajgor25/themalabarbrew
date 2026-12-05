import { NextResponse } from "next/server";
import { fs } from "@/lib/firebase";

// Makes every printed QR code stop working (use if a table's QR was photographed or leaked). Then reprint.
export async function POST() {
  const ref = fs().collection("settings").doc("main");
  await fs().runTransaction(async (tx) => { const s = await tx.get(ref); tx.set(ref, { qr_version: ((s.data()?.qr_version as number) || 1) + 1 }, { merge: true }); });
  return NextResponse.json({ ok: true });
}
