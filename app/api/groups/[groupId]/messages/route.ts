import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function verifyGroupAccess(groupId: string, userId: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) return null;
  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: group.orgId, userId } },
  });
  return orgMember ? group : null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId } = await params;
  const group = await verifyGroupAccess(groupId, session.user.id);
  if (!group) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get("limit") ?? "50", 10);

  const messages = await prisma.groupMessage.findMany({
    where: { groupId },
    include: {
      sender: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return NextResponse.json({ messages: messages.reverse() });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId } = await params;
  const group = await verifyGroupAccess(groupId, session.user.id);
  if (!group) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { content, mentionedUserIds } = body;

  if (!content) return NextResponse.json({ error: "content is required" }, { status: 400 });

  const message = await prisma.groupMessage.create({
    data: {
      groupId,
      senderId: session.user.id,
      content,
      mentionedUserIds: mentionedUserIds ?? [],
    },
    include: {
      sender: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  });

  // Emit socket event via internal fetch to socket server
  try {
    const socketServerUrl = process.env.SOCKET_SERVER_URL ?? "http://localhost:3001";
    await fetch(`${socketServerUrl}/emit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "message:new", room: groupId, data: message }),
    });
  } catch {
    // Non-critical: socket emit failure should not fail the request
  }

  return NextResponse.json(message, { status: 201 });
}
