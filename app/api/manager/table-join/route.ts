import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID } from "@/lib/data";

// "Let another phone join": the next phone that scans this table's QR within 10 minutes joins the open session.
export async function POST(req: NextRequest) {
  const { slug } = (await req.json()) as any;
  if (!ID.test(String(slug))) return NextResponse.json({ error: "Unknown table" }, { status: 404 });
  const ref = fs().collection("tables").doc(slug);
  if (!(await ref.get()).exists) return NextResponse.json({ error: "Unknown table" }, { status: 404 });
  await ref.update({ joinUntil: new Date(Date.now() + 10 * 60_000).toISOString() });
  return NextResponse.json({ ok: true });
}
