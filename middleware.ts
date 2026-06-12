import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: ["/dashboard/:path*", "/groups/:path*", "/groups", "/sprint-board/:path*", "/sprint-board", "/members", "/settings/:path*", "/settings", "/notifications"],
};
