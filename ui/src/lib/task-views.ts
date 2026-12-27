import { translateInstant } from "@/i18n";
import type { InboxTab } from "./inbox";
import {
  COORDINATOR_LEGACY_TASK_LIST_VIEW_PREFIX,
  COORDINATOR_ORGANIZATION_SCOPED_PARAMS,
  COORDINATOR_TASK_VIEW_V2_PREFIX,
  DEFAULT_TASK_VIEW,
  MINE_ROUTE_EVALUATION_CONSTANTS,
  ORGANIZATION_SCOPED_PARAMS,
  SELECTED_COMPANY_STORAGE_KEY,
  TASKS_BARE_ROUTE_CONTEXT_KEY,
  TASK_LAST_VIEW_KEY,
  TASK_VIEW_KEYS,
  TASK_VIEW_PARAM,
  evaluateMineRouteDecision,
  type BareIssuesViewStorage,
  type MineRouteEvaluationConstants,
  type ResolveStoredBareIssuesViewOptions,
  type TaskViewKey,
  type TasksBareRouteShellMode,
} from "./mine-route-decision";

export {
  COORDINATOR_LEGACY_TASK_LIST_VIEW_PREFIX,
  COORDINATOR_ORGANIZATION_SCOPED_PARAMS,
  COORDINATOR_TASK_VIEW_V2_PREFIX,
  DEFAULT_TASK_VIEW,
  MINE_ROUTE_EVALUATION_CONSTANTS,
  ORGANIZATION_SCOPED_PARAMS,
  SELECTED_COMPANY_STORAGE_KEY,
  TASKS_BARE_ROUTE_CONTEXT_KEY,
  TASK_LAST_VIEW_KEY,
  TASK_VIEW_KEYS,
  TASK_VIEW_PARAM,
  evaluateMineRouteDecision,
  type BareIssuesViewStorage,
  type MineRouteEvaluationConstants,
  type ResolveStoredBareIssuesViewOptions,
  type TaskViewKey,
  type TasksBareRouteShellMode,
};

/**
 * The single view registry behind the merged Tasks surface (PAP-670).
 *
 * Inbox stopped being its own nav row and its five tabs became views inside
 * Tasks, alongside the status presets that used to live only inside the task
 * list's filter popover. Every view is addressed as `/issues?view=<key>`.
 *
 * Each view declares which surface renders it:
 *   - `inbox`  — the attention-ordered inbox list (unread state, archive,
 *                date groups, mixed approval/failed-run/join-request rows).
 *   - `issues` — the task collection list (board/list modes, filters, columns).
 *
 * Views are *not* reimplemented on the other surface: pointing a view at the
 * component that already owns those behaviours is what keeps them intact.
 */
export type TaskViewSurface = "inbox" | "issues";

export interface TaskView {
  key: TaskViewKey;
  label: string;
  surface: TaskViewSurface;
  /** Which inbox tab renders this view (`inbox` surface only). */
  inboxTab?: InboxTab;
  /** Status filter applied on entry (`issues` surface only). */
  statuses?: string[];
  /** One-line description shown in the Views menu. */
  hint: string;
  coordinatorOnly?: boolean;
}

export interface TaskViewGroup {
  label: string;
  views: TaskView[];
}

export const TASK_VIEW_GROUPS: TaskViewGroup[] = [
  {
    get label() { return translateInstant("taskViews.groups.myWork", { defaultValue: "My work" }); },
    views: [
      {
        key: "mine",
        get label() { return translateInstant("Mine"); },
        surface: "inbox",
        inboxTab: "mine",
        get hint() { return translateInstant("taskViews.hints.mine", { defaultValue: "Assigned to you or waiting on you" }); },
      },
      {
        key: "unread",
        get label() { return translateInstant("Unread"); },
        surface: "inbox",
        inboxTab: "unread",
        get hint() { return translateInstant("taskViews.hints.unread", { defaultValue: "Tasks you touched with new activity" }); },
      },
      {
        key: "blocked",
        get label() { return translateInstant("Blocked"); },
        surface: "inbox",
        inboxTab: "blocked",
        get hint() { return translateInstant("taskViews.hints.blocked", { defaultValue: "Blocked tasks, grouped by blocker" }); },
      },
      {
        key: "recent",
        get label() { return translateInstant("Recent"); },
        surface: "inbox",
        inboxTab: "recent",
        get hint() { return translateInstant("taskViews.hints.recent", { defaultValue: "Everything you touched lately" }); },
      },
      {
        key: "everything",
        get label() { return translateInstant("taskViews.labels.everything", { defaultValue: "Everything" }); },
        surface: "inbox",
        inboxTab: "all",
        get hint() { return translateInstant("taskViews.hints.everything", { defaultValue: "Tasks, approvals, failed runs and join requests" }); },
      },
      {
        key: "archived",
        get label() { return translateInstant("Archived"); },
        surface: "issues",
        statuses: [],
        get hint() { return translateInstant("taskViews.hints.archived", { defaultValue: "Tasks archived for you" }); },
      },
    ],
  },
  {
    get label() { return translateInstant("taskViews.groups.organization", { defaultValue: "Organization" }); },
    views: [
      {
        key: "needs_attention",
        get label() { return translateInstant("Needs attention"); },
        surface: "issues",
        statuses: [],
        get hint() { return translateInstant("taskViews.hints.needsAttention", { defaultValue: "Tasks with pending decisions" }); },
        coordinatorOnly: true,
      },
      {
        key: "all",
        get label() { return translateInstant("taskViews.labels.allTasks", { defaultValue: "All tasks" }); },
        surface: "issues",
        statuses: [],
        get hint() { return translateInstant("taskViews.hints.allTasks", { defaultValue: "Every task in the organization" }); },
      },
      {
        key: "active",
        get label() { return translateInstant("Active"); },
        surface: "issues",
        statuses: ["todo", "in_progress", "monitoring", "in_review", "blocked"],
        get hint() { return translateInstant("taskViews.hints.active", { defaultValue: "Open tasks, running or not" }); },
      },
      {
        key: "backlog",
        get label() { return translateInstant("Backlog"); },
        surface: "issues",
        statuses: ["backlog"],
        get hint() { return translateInstant("taskViews.hints.backlog", { defaultValue: "Not started yet" }); },
      },
      {
        key: "done",
        get label() { return translateInstant("Done"); },
        surface: "issues",
        statuses: ["done", "cancelled"],
        get hint() { return translateInstant("taskViews.hints.done", { defaultValue: "Completed and cancelled" }); },
      },
    ],
  },
];

const VIEWS_BY_KEY = new Map<TaskViewKey, TaskView>(
  TASK_VIEW_GROUPS.flatMap((group) => group.views.map((view) => [view.key, view] as const)),
);

export function isTaskViewKey(value: unknown): value is TaskViewKey {
  return typeof value === "string" && VIEWS_BY_KEY.has(value as TaskViewKey);
}

export function taskView(key: TaskViewKey): TaskView {
  return VIEWS_BY_KEY.get(key)!;
}

/** Resolves a `?view=` value, falling back to `null` so callers can pick a default. */
export function normalizeTaskViewKey(value: string | null | undefined): TaskViewKey | null {
  return isTaskViewKey(value) ? value : null;
}

export function taskViewPath(key: TaskViewKey): string {
  return `/issues?${TASK_VIEW_PARAM}=${key}`;
}

/** Inbox tab → view key, for redirecting the retired `/inbox/*` URLs. */
const VIEW_BY_INBOX_TAB: Record<InboxTab, TaskViewKey> = {
  mine: "mine",
  unread: "unread",
  blocked: "blocked",
  recent: "recent",
  all: "everything",
};

export function taskViewForInboxTab(tab: string | null | undefined): TaskViewKey {
  return (tab && tab in VIEW_BY_INBOX_TAB)
    ? VIEW_BY_INBOX_TAB[tab as InboxTab]
    : DEFAULT_TASK_VIEW;
}

export function loadLastTaskView(): TaskViewKey {
  try {
    return normalizeTaskViewKey(window.localStorage.getItem(TASK_LAST_VIEW_KEY)) ?? DEFAULT_TASK_VIEW;
  } catch {
    return DEFAULT_TASK_VIEW;
  }
}

export function saveLastTaskView(key: TaskViewKey): void {
  try {
    window.localStorage.setItem(TASK_LAST_VIEW_KEY, key);
  } catch {
    /* Navigation still works without storage; the default view just returns. */
  }
}

/** Resolves which view a `/issues` visit opens. */
export function resolveInitialTaskView(
  requested: string | null,
  hasOrganizationScopedParam: boolean,
  lastUsed: TaskViewKey,
): TaskViewKey {
  const explicit = normalizeTaskViewKey(requested);
  // Inbox views can't apply organization filters, so a link carrying one
  // opens All tasks rather than silently dropping the filter.
  if (hasOrganizationScopedParam && (!explicit || taskView(explicit).surface === "inbox")) return "all";
  return explicit ?? lastUsed;
}

export function saveTasksBareRouteContext(
  context: { userId: string | null; mode: TasksBareRouteShellMode },
  storage?: Pick<Storage, "setItem" | "removeItem"> | null,
): void {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== "undefined" && window.localStorage
          ? window.localStorage
          : null;
    if (!target) return;
    if (!context.userId) {
      target.removeItem(TASKS_BARE_ROUTE_CONTEXT_KEY);
      return;
    }
    target.setItem(
      TASKS_BARE_ROUTE_CONTEXT_KEY,
      JSON.stringify({ userId: context.userId, mode: context.mode }),
    );
  } catch {
    /* Navigation still works when storage is unavailable. */
  }
}

/**
 * Resolves which view a bare `/issues` or `/tasks` navigation will land on from
 * stored preferences when the active workspace mode and viewer are known
 * (defaulting to `DEFAULT_TASK_VIEW` (`"mine"`) when no preference is stored
 * for an active Coordinator or Streamlined workspace), failing closed to
 * `"all"` when the workspace mode is inactive, organization-only, or unknown.
 */
export function resolveStoredBareIssuesView(
  options?: ResolveStoredBareIssuesViewOptions,
): TaskViewKey {
  return evaluateMineRouteDecision(null, null, options, MINE_ROUTE_EVALUATION_CONSTANTS).storedView;
}

/**
 * Extracts the raw company prefix segment from a pathname + search when the URL
 * targets the Mine inbox surface (`/inbox`, `/inbox/mine`, explicit `?view=mine`
 * or `?view=inbox` without overriding organization filters, or bare `/issues` /
 * `/tasks` whose active workspace view resolves to `"mine"`).
 */
export function extractLikelyMineCompanyPrefix(
  pathname: string,
  search: string,
  options?: ResolveStoredBareIssuesViewOptions,
): string | null {
  return evaluateMineRouteDecision(pathname, search, options, MINE_ROUTE_EVALUATION_CONSTANTS)
    .minePrefix;
}

export function isLikelyMineRoute(
  pathname: string,
  search: string,
  options?: ResolveStoredBareIssuesViewOptions,
): boolean {
  return extractLikelyMineCompanyPrefix(pathname, search, options) !== null;
}
