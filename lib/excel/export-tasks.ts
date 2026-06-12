import * as XLSX from "xlsx";
import { taskStatusLabel } from "@/lib/utils/status";

interface ExportTask {
  feature?: string | null;
  phase?: string | null;
  taskId?: string | null;
  subTask?: string | null;
  acceptanceCriteria?: string | null;
  eta?: Date | string | null;
  comments?: string | null;
  status: string;
  assignedUser?: { name?: string | null } | null;
  etd?: Date | string | null;
  atd?: Date | string | null;
}

interface ExportDoubt {
  sNo: number;
  doubt: string;
  answer?: string | null;
}

interface ExportMilestone {
  date?: Date | string | null;
  milestone: string;
  status?: string | null;
  comments?: string | null;
}

interface ExportMigration {
  tableName: string;
  description?: string | null;
  schema: unknown;
}

interface ExportMigrationSchemaItem {
  column?: string;
  type?: string;
  constraints?: string;
}

export interface ExportTaskBoardData {
  tasks: ExportTask[];
  doubts: ExportDoubt[];
  milestones: ExportMilestone[];
  migrations: ExportMigration[];
}

function formatDate(val: Date | string | null | undefined): string {
  if (!val) return "";
  const d = val instanceof Date ? val : new Date(val);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export function exportTaskBreakdownExcel(data: ExportTaskBoardData): Buffer {
  const workbook = XLSX.utils.book_new();

  // ── Sheet 1: Task Breakdown ─────────────────────────────────────────────────
  const taskRows = data.tasks.map((t) => ({
    Feature: t.feature ?? "",
    Task: t.phase ?? "",
    "Task ID": t.taskId ?? "",
    "Sub Task": t.subTask ?? "",
    "Acceptance Criteria": t.acceptanceCriteria ?? "",
    ETA: formatDate(t.eta),
    Comments: t.comments ?? "",
    Status: taskStatusLabel(t.status),
    "Assigned To": t.assignedUser?.name ?? "",
    ETD: formatDate(t.etd),
    ATD: formatDate(t.atd),
  }));
  const taskSheet = XLSX.utils.json_to_sheet(taskRows);
  taskSheet["!cols"] = [
    { wch: 30 }, { wch: 30 }, { wch: 14 }, { wch: 35 }, { wch: 40 },
    { wch: 12 }, { wch: 30 }, { wch: 16 }, { wch: 20 }, { wch: 12 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(workbook, taskSheet, "Task Breakdown");

  // ── Sheet 2: Doubts ─────────────────────────────────────────────────────────
  const doubtRows = data.doubts.map((d) => ({
    "S.NO": d.sNo,
    Doubts: d.doubt,
    Answers: d.answer ?? "",
  }));
  const doubtSheet = XLSX.utils.json_to_sheet(doubtRows);
  doubtSheet["!cols"] = [{ wch: 8 }, { wch: 50 }, { wch: 50 }];
  XLSX.utils.book_append_sheet(workbook, doubtSheet, "Doubts");

  // ── Sheet 3: Milestone ──────────────────────────────────────────────────────
  const milestoneRows = data.milestones.map((m) => ({
    Date: formatDate(m.date),
    Milestone: m.milestone,
    Status: m.status ?? "",
    Comments: m.comments ?? "",
  }));
  const milestoneSheet = XLSX.utils.json_to_sheet(milestoneRows);
  milestoneSheet["!cols"] = [{ wch: 14 }, { wch: 40 }, { wch: 16 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(workbook, milestoneSheet, "Milestone");

  // ── Sheet 4: Migrations and Db schemas ──────────────────────────────────────
  // Flatten: one row per schema column entry
  const migrationRows: Record<string, string>[] = [];
  for (const migration of data.migrations) {
    const schemaItems = Array.isArray(migration.schema)
      ? (migration.schema as ExportMigrationSchemaItem[])
      : [];
    if (schemaItems.length === 0) {
      migrationRows.push({
        "Table Name": migration.tableName,
        Column: "",
        Type: "",
        Constraints: "",
      });
    } else {
      for (const item of schemaItems) {
        migrationRows.push({
          "Table Name": migration.tableName,
          Column: item.column ?? "",
          Type: item.type ?? "",
          Constraints: item.constraints ?? "",
        });
      }
    }
  }
  const migrationSheet = XLSX.utils.json_to_sheet(migrationRows);
  migrationSheet["!cols"] = [{ wch: 25 }, { wch: 25 }, { wch: 20 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(workbook, migrationSheet, "Migrations and Db schemas");

  return Buffer.from(XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }));
}
