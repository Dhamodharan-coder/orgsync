import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { orgId } = body;

  if (!orgId) return NextResponse.json({ error: "orgId is required" }, { status: 400 });

  const cookieStore = await cookies();
  cookieStore.set("currentOrgId", orgId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  return NextResponse.json({ success: true });
}
