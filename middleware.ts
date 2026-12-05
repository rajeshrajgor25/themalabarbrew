import { NextRequest, NextResponse } from "next/server";
import { COOKIE, verifyToken } from "@/lib/auth";

// /manager stays on the same URL: logged-out visitors get the login form rendered
// at /manager (rewrite, not redirect), so refresh never changes the route.
export async function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (p === "/manager/login" || p === "/api/manager/login") return NextResponse.next();
  if (await verifyToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (p.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.rewrite(new URL("/manager/login", req.url));
}
export const config = { matcher: ["/manager/:path*", "/api/manager/:path*"] };
