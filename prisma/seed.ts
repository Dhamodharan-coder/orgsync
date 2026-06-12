import { OrgRole, GroupRole, BugStatus, TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

async function main() {
  console.log("🌱 Seeding database...");

  // ── Organization ──────────────────────────────────────────────────────────
  const org = await prisma.organization.upsert({
    where: { slug: "acme-corp" },
    update: {},
    create: {
      name: "Acme Corp",
      slug: "acme-corp",
      plan: "pro",
    },
  });

  // ── Users ─────────────────────────────────────────────────────────────────
  const hash = await bcrypt.hash("password123", 10);

  const alice = await prisma.user.upsert({
    where: { email: "alice@acme.com" },
    update: {},
    create: {
      email: "alice@acme.com",
      name: "Alice Johnson",
      passwordHash: hash,
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=alice",
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@acme.com" },
    update: {},
    create: {
      email: "bob@acme.com",
      name: "Bob Smith",
      passwordHash: hash,
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=bob",
    },
  });

  const carol = await prisma.user.upsert({
    where: { email: "carol@acme.com" },
    update: {},
    create: {
      email: "carol@acme.com",
      name: "Carol White",
      passwordHash: hash,
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=carol",
    },
  });

  const david = await prisma.user.upsert({
    where: { email: "david@acme.com" },
    update: {},
    create: {
      email: "david@acme.com",
      name: "David Lee",
      passwordHash: hash,
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=david",
    },
  });

  const emma = await prisma.user.upsert({
    where: { email: "emma@acme.com" },
    update: {},
    create: {
      email: "emma@acme.com",
      name: "Emma Davis",
      passwordHash: hash,
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=emma",
    },
  });

  const users = [alice, bob, carol, david, emma];

  // ── Org Members ───────────────────────────────────────────────────────────
  const memberRoles: OrgRole[] = ["MANAGER", "TL", "TL", "MEMBER", "MEMBER"];
  for (let i = 0; i < users.length; i++) {
    await prisma.organizationMember.upsert({
      where: { orgId_userId: { orgId: org.id, userId: users[i].id } },
      update: {},
      create: { orgId: org.id, userId: users[i].id, role: memberRoles[i] },
    });
  }

  // ── Group ─────────────────────────────────────────────────────────────────
  const group = await prisma.group.upsert({
    where: { id: "group-frontend-team" },
    update: {},
    create: {
      id: "group-frontend-team",
      orgId: org.id,
      name: "Frontend Team",
      description: "Main frontend development group",
      createdByUserId: alice.id,
    },
  });

  const groupRoles: GroupRole[] = [
    "LEAD",
    "LEAD",
    "MEMBER",
    "MEMBER",
    "MEMBER",
  ];
  for (let i = 0; i < users.length; i++) {
    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: group.id, userId: users[i].id } },
      update: {},
      create: { groupId: group.id, userId: users[i].id, role: groupRoles[i] },
    });
  }

  // ── Group Repo ─────────────────────────────────────────────────────────────
  await prisma.groupRepo.upsert({
    where: { id: "repo-manager-app" },
    update: {},
    create: {
      id: "repo-manager-app",
      groupId: group.id,
      name: "manager-app",
      url: "https://github.com/acme/manager-app",
      branches: ["main", "develop", "sprint49/bugfix-17016"],
      backendCommands: ["npm run migrate", "npm run seed", "npm run dev"],
      notes: "Main manager application. Always run migrations before starting.",
    },
  });

  await prisma.groupRepo.upsert({
    where: { id: "repo-backend-server" },
    update: {},
    create: {
      id: "repo-backend-server",
      groupId: group.id,
      name: "backend-server",
      url: "https://github.com/acme/backend-server",
      branches: ["main", "develop", "sprint49/feature-auth"],
      backendCommands: ["npm install", "npm run build", "npm start"],
      notes: "Backend REST API server.",
    },
  });

  // ── Sprint Board ───────────────────────────────────────────────────────────
  const sprint = await prisma.sprintBoard.upsert({
    where: { id: "sprint-49" },
    update: {},
    create: {
      id: "sprint-49",
      orgId: org.id,
      groupId: group.id,
      sprintName: "Sprint 49",
      sprintNumber: 49,
      startDate: new Date("2026-05-26"),
      endDate: new Date("2026-06-06"),
    },
  });

  const bugSeed = [
    {
      id: "bug-17016",
      bugId: "17016",
      branchName: "sprint49/bugfix-17016",
      status: BugStatus.DEPLOYED_TO_TEST,
      repositories: ["manager-app", "backend-server"],
      migrationCommands: "npm run migrate:latest",
      testCases: "1. Login flow\n2. Dashboard loads\n3. Permissions check",
      purgeBranch: false,
      assignedUserId: david.id,
    },
    {
      id: "bug-17020",
      bugId: "17020",
      branchName: "sprint49/bugfix-17020",
      status: BugStatus.IN_PROGRESS,
      repositories: ["manager-app"],
      migrationCommands: null,
      testCases: "1. Verify table sorting\n2. Pagination works",
      purgeBranch: false,
      assignedUserId: emma.id,
    },
    {
      id: "bug-17025",
      bugId: "17025",
      branchName: "sprint49/bugfix-17025",
      status: BugStatus.YET_TO_START,
      repositories: ["backend-server"],
      migrationCommands: null,
      testCases: null,
      purgeBranch: false,
      assignedUserId: david.id,
    },
    {
      id: "bug-17030",
      bugId: "17030",
      branchName: "sprint49/bugfix-17030",
      status: BugStatus.COMPLETED,
      repositories: ["manager-app", "backend-server"],
      migrationCommands: "npm run seed:roles",
      testCases: "Full regression on auth module",
      purgeBranch: true,
      assignedUserId: emma.id,
    },
    {
      id: "bug-17035",
      bugId: "17035",
      branchName: "sprint49/bugfix-17035",
      status: BugStatus.HOLD,
      repositories: ["manager-app"],
      migrationCommands: null,
      testCases: "Waiting for design confirmation",
      purgeBranch: false,
      assignedUserId: bob.id,
    },
  ];

  for (const bug of bugSeed) {
    await prisma.bugTask.upsert({
      where: { id: bug.id },
      update: {},
      create: {
        id: bug.id,
        sprintBoardId: sprint.id,
        bugId: bug.bugId,
        branchName: bug.branchName,
        status: bug.status,
        repositories: bug.repositories,
        migrationCommands: bug.migrationCommands,
        testCases: bug.testCases,
        purgeBranch: bug.purgeBranch,
        assignedUserId: bug.assignedUserId,
      },
    });
  }

  // ── Task Board ─────────────────────────────────────────────────────────────
  const taskBoard = await prisma.taskBoard.upsert({
    where: { id: "taskboard-quotation" },
    update: {},
    create: {
      id: "taskboard-quotation",
      orgId: org.id,
      groupId: group.id,
      featureName: "Customize Quotation & Rent Escalation",
    },
  });

  const taskSeed = [
    {
      id: "task-001",
      feature: "Quotation",
      phase: "Design",
      taskId: "T-001",
      subTask: "Create wireframes for quotation template",
      acceptanceCriteria: "Wireframes approved by product team",
      status: TaskStatus.COMPLETED,
      assignedUserId: alice.id,
      eta: new Date("2026-05-15"),
      etd: new Date("2026-05-15"),
      atd: new Date("2026-05-14"),
    },
    {
      id: "task-002",
      feature: "Quotation",
      phase: "Backend",
      taskId: "T-002",
      subTask: "Create quotation DB schema and migrations",
      acceptanceCriteria: "Migrations run without errors in all envs",
      status: TaskStatus.COMPLETED,
      assignedUserId: bob.id,
      eta: new Date("2026-05-17"),
      etd: new Date("2026-05-17"),
      atd: new Date("2026-05-17"),
    },
    {
      id: "task-003",
      feature: "Quotation",
      phase: "Backend",
      taskId: "T-003",
      subTask: "Build quotation CRUD API endpoints",
      acceptanceCriteria: "All endpoints pass Postman tests",
      status: TaskStatus.IN_PROGRESS,
      assignedUserId: bob.id,
      eta: new Date("2026-05-22"),
      etd: new Date("2026-05-22"),
      atd: null,
    },
    {
      id: "task-004",
      feature: "Quotation",
      phase: "Frontend",
      taskId: "T-004",
      subTask: "Build quotation form UI",
      acceptanceCriteria: "Form renders correctly, all validations pass",
      status: TaskStatus.IN_PROGRESS,
      assignedUserId: david.id,
      eta: new Date("2026-05-24"),
      etd: new Date("2026-05-24"),
      atd: null,
    },
    {
      id: "task-005",
      feature: "Rent Escalation",
      phase: "Design",
      taskId: "T-005",
      subTask: "Define rent escalation rules and formulas",
      acceptanceCriteria: "Business rules documented and signed off",
      status: TaskStatus.COMPLETED,
      assignedUserId: carol.id,
      eta: new Date("2026-05-18"),
      etd: new Date("2026-05-18"),
      atd: new Date("2026-05-18"),
    },
    {
      id: "task-006",
      feature: "Rent Escalation",
      phase: "Backend",
      taskId: "T-006",
      subTask: "Implement escalation calculation service",
      acceptanceCriteria: "Unit tests cover all escalation scenarios",
      status: TaskStatus.NOT_STARTED,
      assignedUserId: bob.id,
      eta: new Date("2026-05-28"),
      etd: new Date("2026-05-28"),
      atd: null,
    },
    {
      id: "task-007",
      feature: "Rent Escalation",
      phase: "Frontend",
      taskId: "T-007",
      subTask: "Build escalation schedule table component",
      acceptanceCriteria:
        "Table displays schedule correctly with edit capability",
      status: TaskStatus.NOT_STARTED,
      assignedUserId: emma.id,
      eta: new Date("2026-05-30"),
      etd: new Date("2026-05-30"),
      atd: null,
    },
    {
      id: "task-008",
      feature: "Quotation",
      phase: "Integration",
      taskId: "T-008",
      subTask: "Integrate PDF generation for quotation export",
      acceptanceCriteria: "PDF exports match the approved template",
      status: TaskStatus.HOLD,
      assignedUserId: david.id,
      eta: new Date("2026-06-02"),
      etd: new Date("2026-06-02"),
      atd: null,
      comments: "Blocked: waiting for PDF library license approval",
    },
    {
      id: "task-009",
      feature: "Rent Escalation",
      phase: "QA",
      taskId: "T-009",
      subTask: "End-to-end testing of escalation flow",
      acceptanceCriteria: "All test cases pass in staging",
      status: TaskStatus.NOT_STARTED,
      assignedUserId: carol.id,
      eta: new Date("2026-06-05"),
      etd: new Date("2026-06-05"),
      atd: null,
    },
    {
      id: "task-010",
      feature: "Quotation",
      phase: "QA",
      taskId: "T-010",
      subTask: "User acceptance testing for quotation module",
      acceptanceCriteria: "UAT sign-off from client",
      status: TaskStatus.NOT_STARTED,
      assignedUserId: carol.id,
      eta: new Date("2026-06-06"),
      etd: new Date("2026-06-06"),
      atd: null,
    },
  ];

  for (const t of taskSeed) {
    await prisma.task.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        taskBoardId: taskBoard.id,
        feature: t.feature,
        phase: t.phase,
        taskId: t.taskId,
        subTask: t.subTask,
        acceptanceCriteria: t.acceptanceCriteria,
        status: t.status,
        assignedUserId: t.assignedUserId,
        eta: t.eta,
        etd: t.etd,
        atd: t.atd ?? null,
        comments: (t as any).comments ?? null,
      },
    });
  }

  // ── Task Doubts ─────────────────────────────────────────────────────────────
  await prisma.taskDoubt.createMany({
    skipDuplicates: true,
    data: [
      {
        taskBoardId: taskBoard.id,
        sNo: 1,
        doubt: "Should the quotation support multiple currencies?",
        answer: "Yes, support USD and INR. Currency selector on form.",
      },
      {
        taskBoardId: taskBoard.id,
        sNo: 2,
        doubt: "What is the maximum escalation percentage allowed?",
        answer: "Maximum 20% per year as per business rules doc v2.",
      },
      {
        taskBoardId: taskBoard.id,
        sNo: 3,
        doubt: "Can a quotation be edited after it is sent to the client?",
        answer: "No. A new version must be created.",
      },
    ],
  });

  // ── Milestones ─────────────────────────────────────────────────────────────
  await prisma.taskMilestone.createMany({
    skipDuplicates: true,
    data: [
      {
        taskBoardId: taskBoard.id,
        date: new Date("2026-05-18"),
        milestone: "Design Complete",
        status: "Done",
        comments: "Approved by product team",
      },
      {
        taskBoardId: taskBoard.id,
        date: new Date("2026-05-25"),
        milestone: "Backend APIs Ready",
        status: "In Progress",
        comments: "T-003 still in progress",
      },
      {
        taskBoardId: taskBoard.id,
        date: new Date("2026-06-06"),
        milestone: "Sprint Delivery",
        status: "Pending",
        comments: "",
      },
    ],
  });

  // ── Migrations ─────────────────────────────────────────────────────────────
  await prisma.taskMigration.createMany({
    skipDuplicates: true,
    data: [
      {
        taskBoardId: taskBoard.id,
        tableName: "quotations",
        description: "Main quotation table",
        schema: [
          { column: "id", type: "UUID", constraints: "PRIMARY KEY" },
          { column: "tenant_id", type: "UUID", constraints: "NOT NULL, FK" },
          { column: "title", type: "VARCHAR(255)", constraints: "NOT NULL" },
          {
            column: "total_amount",
            type: "DECIMAL(12,2)",
            constraints: "NOT NULL",
          },
          {
            column: "currency",
            type: "VARCHAR(3)",
            constraints: "DEFAULT 'USD'",
          },
          {
            column: "created_at",
            type: "TIMESTAMPTZ",
            constraints: "DEFAULT NOW()",
          },
        ],
      },
      {
        taskBoardId: taskBoard.id,
        tableName: "rent_escalations",
        description: "Rent escalation schedule",
        schema: [
          { column: "id", type: "UUID", constraints: "PRIMARY KEY" },
          { column: "quotation_id", type: "UUID", constraints: "NOT NULL, FK" },
          { column: "year", type: "INTEGER", constraints: "NOT NULL" },
          {
            column: "percentage",
            type: "DECIMAL(5,2)",
            constraints: "NOT NULL",
          },
          { column: "effective_date", type: "DATE", constraints: "NOT NULL" },
        ],
      },
    ],
  });

  // ── Sample Messages ────────────────────────────────────────────────────────
  await prisma.groupMessage.createMany({
    skipDuplicates: true,
    data: [
      {
        groupId: group.id,
        senderId: alice.id,
        content:
          "Sprint 49 kickoff — please check your assigned bugs and update statuses daily.",
        mentionedUserIds: [bob.id, carol.id, david.id, emma.id],
      },
      {
        groupId: group.id,
        senderId: bob.id,
        content: `@${david.id} can you check bug 17016 — the migration might need a rollback step.`,
        mentionedUserIds: [david.id],
      },
      {
        groupId: group.id,
        senderId: david.id,
        content: "On it! I'll update the status once I verify.",
        mentionedUserIds: [],
      },
    ],
  });

  console.log("✅ Seed complete!");
  console.log("\n📋 Login credentials (password: password123):");
  console.log("   alice@acme.com — Manager");
  console.log("   bob@acme.com   — TL");
  console.log("   carol@acme.com — TL");
  console.log("   david@acme.com — Member");
  console.log("   emma@acme.com  — Member");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
