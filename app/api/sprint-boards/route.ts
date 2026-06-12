import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const orgId = searchParams.get("orgId");

  if (!orgId) return NextResponse.json({ error: "orgId is required" }, { status: 400 });

  const callerMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!callerMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const boards = await prisma.sprintBoard.findMany({
    where: { orgId },
    orderBy: [{ sprintNumber: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json(boards);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { orgId, groupId, sprintName, sprintNumber, startDate, endDate } = body;

  if (!orgId || !sprintName || sprintNumber == null) {
    return NextResponse.json({ error: "orgId, sprintName and sprintNumber are required" }, { status: 400 });
  }

  const callerMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId, userId: session.user.id } },
  });
  if (!callerMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const board = await prisma.sprintBoard.create({
    data: {
      orgId,
      groupId: groupId ?? null,
      sprintName,
      sprintNumber,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
  });

  return NextResponse.json(board, { status: 201 });
}
