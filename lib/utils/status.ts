// Bug status display labels
export function bugStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    YET_TO_START: "Yet to Start",
    IN_PROGRESS: "In Progress",
    DEPLOYED_TO_DEV: "Dev",
    DEPLOYED_TO_TEST: "Test",
    DEPLOYED_TO_STAGE: "Staging",
    DEPLOYED_TO_PROD: "Prod",
    HOLD: "Hold",
    COMPLETED: "Completed",
  };
  return labels[status] ?? status;
}

// Bug status Tailwind badge color classes (bg-*/10 text-* pattern)
export function bugStatusColor(status: string): string {
  const colors: Record<string, string> = {
    YET_TO_START: "bg-gray-100 text-gray-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    DEPLOYED_TO_DEV: "bg-orange-100 text-orange-700",
    DEPLOYED_TO_TEST: "bg-yellow-100 text-yellow-700",
    DEPLOYED_TO_STAGE: "bg-purple-100 text-purple-700",
    DEPLOYED_TO_PROD: "bg-green-100 text-green-700",
    HOLD: "bg-red-100 text-red-700",
    COMPLETED: "bg-green-100 text-green-700",
  };
  return colors[status] ?? "bg-gray-100 text-gray-700";
}

// Task status display labels
export function taskStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    NOT_STARTED: "Not Started",
    IN_PROGRESS: "In Progress",
    COMPLETED: "Completed",
    HOLD: "Hold",
  };
  return labels[status] ?? status;
}

// Task status Tailwind badge color classes (bg-*/10 text-* pattern)
export function taskStatusColor(status: string): string {
  const colors: Record<string, string> = {
    NOT_STARTED: "bg-gray-100 text-gray-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    COMPLETED: "bg-green-100 text-green-700",
    HOLD: "bg-red-100 text-red-700",
  };
  return colors[status] ?? "bg-gray-100 text-gray-700";
}
