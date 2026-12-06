import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export default function (request: NextRequest): NextResponse {
  const cookies = request.cookies.getAll();
  const hasSession = cookies.some((c) => c.name.includes("session") || c.name.includes("auth"));

  // If accessing root while logged in, redirect to dashboard
  if (request.nextUrl.pathname === "/" && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // If accessing login while logged in, redirect to dashboard
  if (request.nextUrl.pathname === "/login" && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login"],
};
