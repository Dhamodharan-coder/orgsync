export const PERMISSIONS = {
  VIEW_ALL_MESSAGES: "view_all_messages",
  VIEW_ALL_TASKS: "view_all_tasks",
  VIEW_ALL_BUGS: "view_all_bugs",
  VIEW_REPORTS: "view_reports",
  EXPORT_DATA: "export_data",
  MANAGE_MEMBERS: "manage_members",
  CREATE_GROUPS: "create_groups",
  MANAGE_SPRINTS: "manage_sprints",
  MANAGE_TASK_BOARDS: "manage_task_boards",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

type OrgRole = "OWNER" | "MANAGER" | "TL" | "MEMBER";

export const ALL_PERMISSIONS: Permission[] = Object.values(PERMISSIONS);

export const ROLE_DEFAULTS: Record<OrgRole, Permission[]> = {
  OWNER: ALL_PERMISSIONS,
  MANAGER: ALL_PERMISSIONS,
  TL: [
    PERMISSIONS.VIEW_ALL_MESSAGES,
    PERMISSIONS.VIEW_ALL_TASKS,
    PERMISSIONS.VIEW_ALL_BUGS,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.EXPORT_DATA,
    PERMISSIONS.CREATE_GROUPS,
    PERMISSIONS.MANAGE_SPRINTS,
    PERMISSIONS.MANAGE_TASK_BOARDS,
  ],
  MEMBER: [],
};

export const PERMISSION_LABELS: Record<Permission, string> = {
  view_all_messages: "View All Messages",
  view_all_tasks: "View All Tasks",
  view_all_bugs: "View All Bugs",
  view_reports: "View Reports",
  export_data: "Export Data",
  manage_members: "Manage Members",
  create_groups: "Create Groups",
  manage_sprints: "Manage Sprints",
  manage_task_boards: "Manage Task Boards",
};
