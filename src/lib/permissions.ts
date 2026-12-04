import type { OfficeRole } from "./types";

export type PanelAction =
  | "view"
  | "mutate"
  | "hire"
  | "approve"
  | "pipeline"
  | "meeting"
  | "reception"
  | "admin";

/** Simple RBAC on top of write token — role from sessionStorage. */
const ROLE_ACTIONS: Record<OfficeRole, PanelAction[]> = {
  admin: ["view", "mutate", "hire", "approve", "pipeline", "meeting", "reception", "admin"],
  reception: ["view", "mutate", "reception", "meeting"],
  dept: ["view", "mutate", "meeting"],
};

const STORAGE_KEY = "office_panel_role";

export function getPanelRole(): OfficeRole {
  if (typeof window === "undefined") return "admin";
  try {
    const v = sessionStorage.getItem(STORAGE_KEY);
    if (v === "admin" || v === "reception" || v === "dept") return v;
  } catch {
    /* ignore */
  }
  return "admin";
}

export function setPanelRole(role: OfficeRole): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, role);
  } catch {
    /* ignore */
  }
}

export function canDo(role: OfficeRole, action: PanelAction): boolean {
  return ROLE_ACTIONS[role]?.includes(action) ?? false;
}

export const ROLE_LABELS: Record<OfficeRole, string> = {
  admin: "مدير",
  reception: "استقبال",
  dept: "قسم",
};
