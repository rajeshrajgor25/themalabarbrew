import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { iso } from "@/lib/data";

// Dish photos are stored as small images inside Firestore (no paid Storage bucket needed).
// The menu page shrinks photos to about 100 KB before uploading.
export async function POST(req: NextRequest) {
  const f = (await req.formData()).get("file") as File | null;
  if (!f || !f.type.startsWith("image/") || f.size > 800_000) return NextResponse.json({ error: "Image too large. Use a photo under 800 KB." }, { status: 400 });
  const ref = fs().collection("images").doc();
  await ref.set({ contentType: f.type, data: Buffer.from(await f.arrayBuffer()), createdAt: iso() });
  return NextResponse.json({ url: `/api/img/${ref.id}` });
}
