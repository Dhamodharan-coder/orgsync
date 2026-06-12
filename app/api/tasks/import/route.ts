import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseTaskBreakdownExcel } from "@/lib/excel/import-tasks";
import type { TaskStatus } from "@prisma/client";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const taskBoardId = formData.get("taskBoardId") as string | null;

  if (!file) return NextResponse.json({ error: "file is required" }, { status: 400 });
  if (!taskBoardId) return NextResponse.json({ error: "taskBoardId is required" }, { status: 400 });

  // Verify access
  const board = await prisma.taskBoard.findUnique({ where: { id: taskBoardId } });
  if (!board) return NextResponse.json({ error: "Task board not found" }, { status: 404 });

  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: board.orgId, userId: session.user.id } },
  });
  if (!orgMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const parsed = parseTaskBreakdownExcel(buffer);

  // Get all org members for name-to-userId resolution
  const orgUsers = await prisma.user.findMany({
    where: {
      orgs: { some: { orgId: board.orgId } },
    },
    select: { id: true, name: true },
  });

  function resolveUserId(name: string): string | null {
    if (!name) return null;
    const found = orgUsers.find(
      (u) => u.name?.toLowerCase() === name.toLowerCase()
    );
    return found?.id ?? null;
  }

  let tasksImported = 0;
  let doubtsImported = 0;
  let milestonesImported = 0;
  let migrationsImported = 0;

  // Import tasks
  for (const t of parsed.tasks) {
    await prisma.task.create({
      data: {
        taskBoardId,
        feature: t.feature || null,
        phase: t.phase || null,
        taskId: t.taskId || null,
        subTask: t.subTask || null,
        acceptanceCriteria: t.acceptanceCriteria || null,
        eta: t.eta,
        comments: t.comments || null,
        status: t.status as TaskStatus,
        assignedUserId: resolveUserId(t.assignedTo),
        etd: t.etd,
        atd: t.atd,
      },
    });
    tasksImported++;
  }

  // Import doubts
  for (const d of parsed.doubts) {
    await prisma.taskDoubt.create({
      data: {
        taskBoardId,
        sNo: d.sNo,
        doubt: d.doubt,
        answer: d.answer || null,
      },
    });
    doubtsImported++;
  }

  // Import milestones
  for (const m of parsed.milestones) {
    await prisma.taskMilestone.create({
      data: {
        taskBoardId,
        date: m.date,
        milestone: m.milestone,
        status: m.status || null,
        comments: m.comments || null,
      },
    });
    milestonesImported++;
  }

  // Import migrations — group by tableName
  const migrationsByTable = new Map<
    string,
    { column: string; type: string; constraints: string }[]
  >();
  for (const mg of parsed.migrations) {
    if (!migrationsByTable.has(mg.tableName)) {
      migrationsByTable.set(mg.tableName, []);
    }
    migrationsByTable.get(mg.tableName)!.push({
      column: mg.column,
      type: mg.type,
      constraints: mg.constraints,
    });
  }

  for (const [tableName, schemaItems] of migrationsByTable) {
    await prisma.taskMigration.create({
      data: {
        taskBoardId,
        tableName,
        schema: schemaItems,
      },
    });
    migrationsImported++;
  }

  return NextResponse.json({
    imported: {
      tasks: tasksImported,
      doubts: doubtsImported,
      milestones: milestonesImported,
      migrations: migrationsImported,
    },
  });
}
