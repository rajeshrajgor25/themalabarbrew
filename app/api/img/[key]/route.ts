import { fs } from "@/lib/firebase";
import { ID } from "@/lib/data";

// Public: customers see dish photos.
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!ID.test(key)) return new Response("Not found", { status: 404 });
  const d = await fs().collection("images").doc(key).get();
  if (!d.exists) return new Response("Not found", { status: 404 });
  const x = d.data()!;
  return new Response(new Uint8Array(x.data), { headers: { "content-type": x.contentType || "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
}
