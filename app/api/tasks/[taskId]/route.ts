import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { TaskStatus } from "@prisma/client";

async function verifyTaskAccess(taskId: string, userId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { taskBoard: true },
  });
  if (!task) return null;
  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: task.taskBoard.orgId, userId } },
  });
  return orgMember ? task : null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  const task = await verifyTaskAccess(taskId, session.user.id);
  if (!task) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const {
    feature,
    phase,
    taskId: newTaskId,
    subTask,
    acceptanceCriteria,
    eta,
    comments,
    status,
    assignedUserId,
    etd,
    atd,
  } = body;

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...(feature !== undefined && { feature }),
      ...(phase !== undefined && { phase }),
      ...(newTaskId !== undefined && { taskId: newTaskId }),
      ...(subTask !== undefined && { subTask }),
      ...(acceptanceCriteria !== undefined && { acceptanceCriteria }),
      ...(eta !== undefined && { eta: eta ? new Date(eta) : null }),
      ...(comments !== undefined && { comments }),
      ...(status !== undefined && { status: status as TaskStatus }),
      ...(assignedUserId !== undefined && { assignedUserId }),
      ...(etd !== undefined && { etd: etd ? new Date(etd) : null }),
      ...(atd !== undefined && { atd: atd ? new Date(atd) : null }),
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskId } = await params;
  const task = await verifyTaskAccess(taskId, session.user.id);
  if (!task) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.task.delete({ where: { id: taskId } });

  return NextResponse.json({ success: true });
}
