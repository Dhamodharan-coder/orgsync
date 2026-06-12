import * as XLSX from "xlsx";

export interface ExportBugRow {
  bugId: string;
  branchName: string;
  status: string;
  repositories: string[];
  migrationCommands: string;
  testCases: string;
  purgeBranch: boolean;
}

export interface UserBugExportSheet {
  userName: string;
  bugs: ExportBugRow[];
}

export function exportSprintBugExcel(data: UserBugExportSheet[]): Buffer {
  const workbook = XLSX.utils.book_new();

  for (const { userName, bugs } of data) {
    const rows = bugs.map((bug) => ({
      "Bug ID": bug.bugId,
      "Branch Name": bug.branchName ?? "",
      Status: bug.status,
      Repositories: Array.isArray(bug.repositories) ? bug.repositories.join(", ") : "",
      "Migration Commands": bug.migrationCommands ?? "",
      "Test Cases": bug.testCases ?? "",
      "Purge Branch": bug.purgeBranch ? "Yes" : "No",
    }));

    const sheet = XLSX.utils.json_to_sheet(rows);

    // Set column widths
    sheet["!cols"] = [
      { wch: 20 }, // Bug ID
      { wch: 25 }, // Branch Name
      { wch: 22 }, // Status
      { wch: 35 }, // Repositories
      { wch: 30 }, // Migration Commands
      { wch: 30 }, // Test Cases
      { wch: 14 }, // Purge Branch
    ];

    // Sanitize sheet name (max 31 chars, no special chars)
    const safeName = userName.replace(/[:\\/?*[\]]/g, "").slice(0, 31);
    XLSX.utils.book_append_sheet(workbook, sheet, safeName);
  }

  return Buffer.from(XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }));
}
