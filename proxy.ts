import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export const proxy = auth((request) => {
  if (!request.auth) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/onboarding",
    "/groups/:path*",
    "/groups",
    "/sprint-board/:path*",
    "/sprint-board",
    "/members",
    "/settings/:path*",
    "/settings",
    "/notifications",
    "/admin",
    "/admin/:path*",
  ],
};
