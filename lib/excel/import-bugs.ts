import * as XLSX from "xlsx";

export interface BugRowData {
  bugId: string;
  branchName: string;
  status: string;
  repositories: string[];
  migrationCommands: string;
  testCases: string;
  purgeBranch: boolean;
}

export interface UserBugSheet {
  userName: string;
  bugs: BugRowData[];
}

const BUG_STATUS_MAP: Record<string, string> = {
  "yet to start": "YET_TO_START",
  "in-progress": "IN_PROGRESS",
  "in progress": "IN_PROGRESS",
  "deployed to dev": "DEPLOYED_TO_DEV",
  "deployed to test": "DEPLOYED_TO_TEST",
  "deployed to stage": "DEPLOYED_TO_STAGE",
  "deployed to prod": "DEPLOYED_TO_PROD",
  hold: "HOLD",
  completed: "COMPLETED",
};

function mapBugStatus(raw: string): string {
  if (!raw) return "YET_TO_START";
  const normalized = raw.trim().toLowerCase();
  return BUG_STATUS_MAP[normalized] ?? "YET_TO_START";
}

function cellToString(val: unknown): string {
  if (val == null) return "";
  return String(val).trim();
}

export function parseSprintBugExcel(buffer: Buffer): UserBugSheet[] {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const results: UserBugSheet[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: "",
    });

    const bugs: BugRowData[] = [];

    for (const row of rows) {
      const bugId = cellToString(row["Bug ID"] ?? row["BugID"] ?? row["bug_id"] ?? row["bugId"]);
      if (!bugId) continue;

      const repoRaw = cellToString(
        row["Repositories"] ?? row["Repository"] ?? row["repositories"] ?? ""
      );
      const repositories = repoRaw
        ? repoRaw.split(",").map((r) => r.trim()).filter(Boolean)
        : [];

      const purgeRaw = cellToString(row["Purge Branch"] ?? row["purgeBranch"] ?? "").toLowerCase();
      const purgeBranch = purgeRaw === "yes" || purgeRaw === "true" || purgeRaw === "1";

      bugs.push({
        bugId,
        branchName: cellToString(row["Branch Name"] ?? row["branchName"] ?? ""),
        status: mapBugStatus(cellToString(row["Status"] ?? row["status"] ?? "")),
        repositories,
        migrationCommands: cellToString(
          row["Migration Commands"] ?? row["migrationCommands"] ?? ""
        ),
        testCases: cellToString(row["Test Cases"] ?? row["testCases"] ?? ""),
        purgeBranch,
      });
    }

    results.push({ userName: sheetName, bugs });
  }

  return results;
}
