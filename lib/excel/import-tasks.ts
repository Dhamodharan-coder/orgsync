import * as XLSX from "xlsx";

export interface TaskRowData {
  feature: string;
  phase: string;
  taskId: string;
  subTask: string;
  acceptanceCriteria: string;
  eta: Date | null;
  comments: string;
  status: string;
  assignedTo: string;
  etd: Date | null;
  atd: Date | null;
}

export interface DoubtRowData {
  sNo: number;
  doubt: string;
  answer: string;
}

export interface MilestoneRowData {
  date: Date | null;
  milestone: string;
  status: string;
  comments: string;
}

export interface MigrationRowData {
  tableName: string;
  column: string;
  type: string;
  constraints: string;
}

export interface ParsedTaskExcel {
  tasks: TaskRowData[];
  doubts: DoubtRowData[];
  milestones: MilestoneRowData[];
  migrations: MigrationRowData[];
}

const TASK_STATUS_MAP: Record<string, string> = {
  "not started": "NOT_STARTED",
  "yet to start": "NOT_STARTED",
  "in-progress": "IN_PROGRESS",
  "in progress": "IN_PROGRESS",
  completed: "COMPLETED",
  done: "COMPLETED",
  hold: "HOLD",
  "on hold": "HOLD",
};

export function mapTaskStatus(raw: string): string {
  if (!raw) return "NOT_STARTED";
  return TASK_STATUS_MAP[raw.trim().toLowerCase()] ?? "NOT_STARTED";
}

/**
 * Convert Excel date serial number (days since 1899-12-30) to JS Date.
 * Also handles ISO string dates.
 */
export function excelDateToJS(value: unknown): Date | null {
  if (value == null || value === "") return null;

  if (typeof value === "number") {
    // Excel serial: days since 1899-12-30
    return new Date((value - 25569) * 86400 * 1000);
  }

  if (typeof value === "string") {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  if (value instanceof Date) return value;

  return null;
}

function cellStr(val: unknown): string {
  if (val == null) return "";
  return String(val).trim();
}

export function parseTaskBreakdownExcel(buffer: Buffer): ParsedTaskExcel {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: false });

  // ── Task Breakdown ──────────────────────────────────────────────────────────
  const tasks: TaskRowData[] = [];
  const taskSheetName = workbook.SheetNames.find((n) =>
    n.toLowerCase().includes("task breakdown") || n.toLowerCase().includes("task")
  );
  if (taskSheetName) {
    const sheet = workbook.Sheets[taskSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    for (const row of rows) {
      const taskId = cellStr(row["Task ID"] ?? row["TaskID"] ?? row["task_id"] ?? "");
      const subTask = cellStr(row["Sub Task"] ?? row["SubTask"] ?? row["subtask"] ?? "");
      const feature = cellStr(row["Feature"] ?? row["feature"] ?? "");
      const task = cellStr(row["Task"] ?? row["task"] ?? "");

      if (!taskId && !subTask && !feature && !task) continue;

      tasks.push({
        feature: feature || task,
        phase: cellStr(row["Phase"] ?? row["phase"] ?? ""),
        taskId,
        subTask,
        acceptanceCriteria: cellStr(
          row["Acceptance Criteria"] ?? row["AcceptanceCriteria"] ?? row["acceptance_criteria"] ?? ""
        ),
        eta: excelDateToJS(row["ETA"] ?? row["eta"] ?? null),
        comments: cellStr(row["Comments"] ?? row["comments"] ?? ""),
        status: mapTaskStatus(cellStr(row["Status"] ?? row["status"] ?? "")),
        assignedTo: cellStr(row["Assigned To"] ?? row["AssignedTo"] ?? row["assigned_to"] ?? ""),
        etd: excelDateToJS(row["ETD"] ?? row["etd"] ?? null),
        atd: excelDateToJS(row["ATD"] ?? row["atd"] ?? null),
      });
    }
  }

  // ── Doubts ──────────────────────────────────────────────────────────────────
  const doubts: DoubtRowData[] = [];
  const doubtSheetName = workbook.SheetNames.find((n) =>
    n.toLowerCase().includes("doubt")
  );
  if (doubtSheetName) {
    const sheet = workbook.Sheets[doubtSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    let sNoCounter = 1;
    for (const row of rows) {
      const doubt = cellStr(row["Doubts"] ?? row["Doubt"] ?? row["doubt"] ?? "");
      if (!doubt) continue;
      const sNoRaw = row["S.NO"] ?? row["SNo"] ?? row["sno"] ?? row["S.No"] ?? sNoCounter;
      doubts.push({
        sNo: typeof sNoRaw === "number" ? sNoRaw : parseInt(cellStr(sNoRaw), 10) || sNoCounter,
        doubt,
        answer: cellStr(row["Answers"] ?? row["Answer"] ?? row["answer"] ?? ""),
      });
      sNoCounter++;
    }
  }

  // ── Milestones ──────────────────────────────────────────────────────────────
  const milestones: MilestoneRowData[] = [];
  const milestoneSheetName = workbook.SheetNames.find((n) =>
    n.toLowerCase().includes("milestone")
  );
  if (milestoneSheetName) {
    const sheet = workbook.Sheets[milestoneSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    for (const row of rows) {
      const milestone = cellStr(row["Milestone"] ?? row["milestone"] ?? "");
      if (!milestone) continue;
      milestones.push({
        date: excelDateToJS(row["Date"] ?? row["date"] ?? null),
        milestone,
        status: cellStr(row["Status"] ?? row["status"] ?? ""),
        comments: cellStr(row["Comments"] ?? row["comments"] ?? ""),
      });
    }
  }

  // ── Migrations and Db schemas ────────────────────────────────────────────────
  const migrations: MigrationRowData[] = [];
  const migrationSheetName = workbook.SheetNames.find((n) =>
    n.toLowerCase().includes("migration")
  );
  if (migrationSheetName) {
    const sheet = workbook.Sheets[migrationSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    for (const row of rows) {
      const tableName = cellStr(
        row["Table Name"] ?? row["TableName"] ?? row["table_name"] ?? ""
      );
      if (!tableName) continue;
      migrations.push({
        tableName,
        column: cellStr(row["Column"] ?? row["column"] ?? ""),
        type: cellStr(row["Type"] ?? row["type"] ?? ""),
        constraints: cellStr(row["Constraints"] ?? row["constraints"] ?? ""),
      });
    }
  }

  return { tasks, doubts, milestones, migrations };
}
