import { NextRequest, NextResponse } from "next/server";
import { COOKIE, makeToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { password } = (await req.json() as any);
  await new Promise((r) => setTimeout(r, 400)); // slows down password guessing
  if (!process.env.MANAGER_PASSWORD || password !== process.env.MANAGER_PASSWORD)
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await makeToken(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 12 * 3600 });
  return res;
}
