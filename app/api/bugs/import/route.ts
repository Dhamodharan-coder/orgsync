import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseSprintBugExcel } from "@/lib/excel/import-bugs";
import type { BugStatus } from "@prisma/client";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const sprintBoardId = formData.get("sprintBoardId") as string | null;

  if (!file) return NextResponse.json({ error: "file is required" }, { status: 400 });
  if (!sprintBoardId) return NextResponse.json({ error: "sprintBoardId is required" }, { status: 400 });

  // Verify access
  const board = await prisma.sprintBoard.findUnique({ where: { id: sprintBoardId } });
  if (!board) return NextResponse.json({ error: "Sprint board not found" }, { status: 404 });

  const orgMember = await prisma.organizationMember.findUnique({
    where: { orgId_userId: { orgId: board.orgId, userId: session.user.id } },
  });
  if (!orgMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const sheets = parseSprintBugExcel(buffer);

  let imported = 0;
  const errors: string[] = [];

  for (const { userName, bugs } of sheets) {
    // Find user by name (sheet name = user name)
    const user = await prisma.user.findFirst({
      where: { name: { equals: userName, mode: "insensitive" } },
    });

    for (const bug of bugs) {
      try {
        // Check if bug already exists (match by bugId + sprintBoardId)
        const existing = await prisma.bugTask.findFirst({
          where: { bugId: bug.bugId, sprintBoardId },
        });

        if (existing) {
          await prisma.bugTask.update({
            where: { id: existing.id },
            data: {
              branchName: bug.branchName,
              status: bug.status as BugStatus,
              repositories: bug.repositories,
              migrationCommands: bug.migrationCommands,
              testCases: bug.testCases,
              purgeBranch: bug.purgeBranch,
              ...(user && { assignedUserId: user.id }),
            },
          });
        } else {
          await prisma.bugTask.create({
            data: {
              sprintBoardId,
              bugId: bug.bugId,
              branchName: bug.branchName,
              status: bug.status as BugStatus,
              repositories: bug.repositories,
              migrationCommands: bug.migrationCommands,
              testCases: bug.testCases,
              purgeBranch: bug.purgeBranch,
              assignedUserId: user?.id ?? null,
            },
          });
        }
        imported++;
      } catch (err) {
        errors.push(`Bug ${bug.bugId} (sheet: ${userName}): ${(err as Error).message}`);
      }
    }
  }

  return NextResponse.json({ imported, errors });
}
