import { NextRequest, NextResponse } from "next/server";
import { fs } from "@/lib/firebase";
import { ID, iso } from "@/lib/data";

// Closes a session without payment (fake or mistaken orders). Its orders are cancelled and never counted in reports.
export async function POST(req: NextRequest) {
  const { sessionId } = (await req.json()) as any;
  if (!ID.test(String(sessionId))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = fs();
  try {
    await db.runTransaction(async (tx) => {
      const sRef = db.collection("sessions").doc(sessionId);
      const [s, os] = await Promise.all([tx.get(sRef), tx.get(db.collection("orders").where("sessionId", "==", sessionId))]);
      if (!s.exists || s.data()!.status !== "open") throw new Error("notopen");
      os.docs.forEach((d) => tx.update(d.ref, { status: "cancelled" }));
      tx.update(sRef, { status: "closed", cancelled: true, closedAt: iso() });
      tx.delete(db.collection("openSessions").doc(s.data()!.tableSlug));
    });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Session is not open" }, { status: 409 }); }
}
