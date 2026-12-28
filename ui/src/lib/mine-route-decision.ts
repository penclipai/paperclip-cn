export const TASK_VIEW_KEYS = [
  "mine",
  "unread",
  "blocked",
  "recent",
  "everything",
  "archived",
  "needs_attention",
  "all",
  "active",
  "backlog",
  "done",
] as const;

export type TaskViewKey = (typeof TASK_VIEW_KEYS)[number];

export const DEFAULT_TASK_VIEW: TaskViewKey = "mine";
export const TASK_VIEW_PARAM = "view";
export const TASK_LAST_VIEW_KEY = "paperclip:tasks:last-view";
export const COORDINATOR_TASK_VIEW_V2_PREFIX = "paperclip:coordinator-task-view:v2";
export const COORDINATOR_LEGACY_TASK_LIST_VIEW_PREFIX = "paperclip:task-list-view:v1:coordinator:";
export const SELECTED_COMPANY_STORAGE_KEY = "paperclip.selectedCompanyId";
export const TASKS_BARE_ROUTE_CONTEXT_KEY = "paperclip:tasks:bare-route-context:v1";

export type TasksBareRouteShellMode = "coordinator" | "streamlined" | "organization";

export const ORGANIZATION_SCOPED_PARAMS = [
  "assignee",
  "workspace",
  "participantAgentId",
  "originKind",
  "q",
  "updated",
  "updatedFrom",
  "updatedTo",
] as const;

export const COORDINATOR_ORGANIZATION_SCOPED_PARAMS = [
  ...ORGANIZATION_SCOPED_PARAMS,
  "workspaceId",
  "status",
  "label",
  "sortField",
  "sortDir",
] as const;

export type BareIssuesViewStorage = Pick<Storage, "getItem"> &
  Partial<Pick<Storage, "length" | "key" | "setItem" | "removeItem">>;

export interface ResolveStoredBareIssuesViewOptions {
  storage?: BareIssuesViewStorage | null;
  companyId?: string | null;
  userId?: string | null;
  coordinatorEnabled?: boolean;
  combinedInboxTasksEnabled?: boolean;
}

export interface MineRouteEvaluationConstants {
  defaultView: TaskViewKey;
  viewParam: string;
  lastViewKey: string;
  v2Prefix: string;
  v1Prefix: string;
  selectedCompanyKey: string;
  bareRouteContextKey: string;
  taskViewKeys: readonly TaskViewKey[];
  streamlinedOrgParams: readonly string[];
  coordinatorOrgParams: readonly string[];
}

export const MINE_ROUTE_EVALUATION_CONSTANTS: MineRouteEvaluationConstants = {
  defaultView: DEFAULT_TASK_VIEW,
  viewParam: TASK_VIEW_PARAM,
  lastViewKey: TASK_LAST_VIEW_KEY,
  v2Prefix: COORDINATOR_TASK_VIEW_V2_PREFIX,
  v1Prefix: COORDINATOR_LEGACY_TASK_LIST_VIEW_PREFIX,
  selectedCompanyKey: SELECTED_COMPANY_STORAGE_KEY,
  bareRouteContextKey: TASKS_BARE_ROUTE_CONTEXT_KEY,
  taskViewKeys: TASK_VIEW_KEYS,
  streamlinedOrgParams: ORGANIZATION_SCOPED_PARAMS,
  coordinatorOrgParams: COORDINATOR_ORGANIZATION_SCOPED_PARAMS,
};

/**
 * Pure, self-contained evaluator shared directly with `vite-issue-detail-preload.ts`
 * (via `.toString()`) so the inline `<head>` preload script and the React runtime
 * execute one identical implementation with zero drift.
 *
 * IMPORTANT: Do not reference outer module identifiers inside this function body;
 * read all constants from `constants`.
 */
export function evaluateMineRouteDecision(
  pathname: string | null | undefined,
  search: string | null | undefined,
  options: ResolveStoredBareIssuesViewOptions | undefined,
  constants: MineRouteEvaluationConstants,
): { mode: TasksBareRouteShellMode | "unknown"; storedView: TaskViewKey; minePrefix: string | null } {
  const validViews = new Set<string>(constants.taskViewKeys);
  const normalizeKey = (value: string | null | undefined): TaskViewKey | null =>
    typeof value === "string" && validViews.has(value) ? (value as TaskViewKey) : null;
  const mapLegacyKey = (value: string | null | undefined): TaskViewKey | null => {
    if (value === "inbox") return "mine";
    if (value === "blocked") return "needs_attention";
    if (value === "unread" || value === "all") return value;
    return null;
  };

  let storage: BareIssuesViewStorage | null = null;
  try {
    if (options && "storage" in options) {
      storage = options.storage ?? null;
    } else if (typeof window !== "undefined" && window.localStorage) {
      storage = window.localStorage;
    } else if (typeof localStorage !== "undefined") {
      storage = localStorage;
    }
  } catch {
    storage = null;
  }

  let storedContextMode: TasksBareRouteShellMode | null = null;
  let storedContextUserId: string | null = null;
  if (storage && typeof storage.getItem === "function") {
    try {
      const rawContext = storage.getItem(constants.bareRouteContextKey);
      if (rawContext) {
        const parsed = JSON.parse(rawContext);
        if (
          parsed &&
          typeof parsed === "object" &&
          typeof parsed.userId === "string" &&
          parsed.userId.length > 0 &&
          (parsed.mode === "coordinator" || parsed.mode === "streamlined" || parsed.mode === "organization")
        ) {
          storedContextUserId = parsed.userId;
          storedContextMode = parsed.mode;
        }
      }
    } catch {
      /* Ignore malformed context entries. */
    }
  }

  const contextMatchesOptionUser =
    options?.userId === undefined ||
    (options.userId !== null && storedContextUserId === options.userId);

  let mode: TasksBareRouteShellMode | "unknown" = "unknown";
  if (options?.coordinatorEnabled === true) {
    mode = "coordinator";
  } else if (options?.coordinatorEnabled === false) {
    if (options.combinedInboxTasksEnabled === true) {
      mode = "streamlined";
    } else if (options.combinedInboxTasksEnabled === false) {
      mode = "organization";
    } else {
      mode = contextMatchesOptionUser && storedContextMode === "streamlined" ? "streamlined" : "organization";
    }
  } else if (contextMatchesOptionUser && storedContextMode !== null) {
    mode = storedContextMode;
  }

  let storedView: TaskViewKey = "all";
  if (storage && typeof storage.getItem === "function") {
    try {
      const effectiveUserId =
        options?.userId !== undefined
          ? options.userId
          : contextMatchesOptionUser
            ? storedContextUserId
            : null;
      const effectiveCompanyId =
        options?.companyId !== undefined && options.companyId !== null
          ? options.companyId
          : storage.getItem(constants.selectedCompanyKey) || null;

      if (mode === "streamlined") {
        storedView = normalizeKey(storage.getItem(constants.lastViewKey)) ?? constants.defaultView;
      } else if (mode === "coordinator" && effectiveUserId) {
        let resolved: TaskViewKey | null = null;
        if (effectiveCompanyId) {
          const v2Key = JSON.stringify([constants.v2Prefix, effectiveCompanyId, effectiveUserId]);
          resolved = normalizeKey(storage.getItem(v2Key));
        }
        if (!resolved) {
          const legacyKey = constants.v1Prefix + encodeURIComponent(effectiveUserId);
          resolved = mapLegacyKey(storage.getItem(legacyKey));
        }
        storedView = resolved ?? constants.defaultView;
      }
    } catch {
      storedView = mode === "streamlined" || mode === "coordinator" ? constants.defaultView : "all";
    }
  } else if (mode === "streamlined" || (mode === "coordinator" && options?.userId)) {
    storedView = constants.defaultView;
  }

  if (!pathname) {
    return { mode, storedView, minePrefix: null };
  }
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length < 2) {
    return { mode, storedView, minePrefix: null };
  }
  const prefix = parts[0]!;
  const second = parts[1];
  if (second === "inbox") {
    const minePrefix =
      parts.length === 2 || (parts.length === 3 && parts[2] === "mine") ? prefix : null;
    return { mode, storedView, minePrefix };
  }
  if (parts.length === 2 && (second === "issues" || second === "tasks")) {
    try {
      const params = new URLSearchParams(search || "");
      const orgParams =
        mode === "streamlined" ? constants.streamlinedOrgParams : constants.coordinatorOrgParams;
      const hasOrgScopedParam = orgParams.some((param) =>
        params.getAll(param).some((val) => val.length > 0),
      );
      if (hasOrgScopedParam) {
        return { mode, storedView, minePrefix: null };
      }
      const requestedView = params.get(constants.viewParam);
      if (requestedView === "mine" || requestedView === "inbox") {
        return { mode, storedView, minePrefix: prefix };
      }
      if (requestedView !== null) {
        return { mode, storedView, minePrefix: null };
      }
      return {
        mode,
        storedView,
        minePrefix: storedView === "mine" ? prefix : null,
      };
    } catch {
      return { mode, storedView, minePrefix: null };
    }
  }
  return { mode, storedView, minePrefix: null };
}
