import { uiStyle } from "@/lib/ui-refresh";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { Agent, AcceptedPlanDecompositionSummary } from "@penclipai/shared";
import { ChevronRight, GitBranch, Repeat, CheckCircle2, Loader2 } from "lucide-react";
import { Link } from "@/lib/router";
import { issuesApi } from "../api/issues";
import { queryKeys } from "../lib/queryKeys";
import { cn, formatDateTime, relativeTime } from "../lib/utils";
import { ANALYTICS_WORK_CONTENT_CLASS } from "@/lib/analytics/privacy";

interface IssuePlanDecompositionsSectionProps {
  issueId: string;
  issueIdentifier: string | null;
  agentMap?: Map<string, Agent>;
}

function StatusBadge({ status }: { status: AcceptedPlanDecompositionSummary["status"] }) {
  const { t } = useTranslation();
  if (status === "completed") {
    return (
      <span className={`inline-flex items-center gap-1 rounded-sm border ${uiStyle("border-emerald-500/50 bg-emerald-500/10 px-2 py-0.5 text-(length:--text-micro) font-medium text-emerald-900 dark:text-emerald-100", "border-success/30 bg-success-surface px-2 py-0.5 text-(length:--text-micro) font-medium text-success")}`}>
        <CheckCircle2 className="h-3 w-3" />
        {t("issuePlanDecomposition.completed", { defaultValue: "Completed" })}
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm border ${uiStyle("border-amber-500/50 bg-amber-500/10 px-2 py-0.5 text-(length:--text-micro) font-medium text-amber-900 dark:text-amber-100", "border-warning/30 bg-warning-surface px-2 py-0.5 text-(length:--text-micro) font-medium text-warning")}`}>
      <Loader2 className="h-3 w-3 animate-spin" />
      {t("issuePlanDecomposition.inFlight", { defaultValue: "In flight" })}
    </span>
  );
}

export function IssuePlanDecompositionsSection({
  issueId,
  issueIdentifier,
  agentMap,
}: IssuePlanDecompositionsSectionProps) {
  const { t } = useTranslation();
  const { data: decompositions } = useQuery({
    queryKey: queryKeys.issues.acceptedPlanDecompositions(issueId),
    queryFn: () => issuesApi.listAcceptedPlanDecompositions(issueId),
  });

  const items = useMemo(() => decompositions ?? [], [decompositions]);
  if (items.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-muted-foreground">
          {t("issuePlanDecomposition.title", { defaultValue: "Plan decomposition" })}
        </h3>
        <span className="text-(length:--text-micro) text-muted-foreground/80">
          {items.length === 1
            ? t("issuePlanDecomposition.revisionCount", {
                count: items.length,
                defaultValue: "{{count}} accepted plan revision",
              })
            : t("issuePlanDecomposition.revisionCount_plural", {
                count: items.length,
                defaultValue: "{{count}} accepted plan revisions",
              })}
        </span>
      </div>

      <ul className="space-y-3">
        {items.map((record) => {
          const requested = record.requestedChildCount ?? 0;
          const created = record.childIssueIds?.length ?? 0;
          const ownerName = record.ownerAgentId
            ? agentMap?.get(record.ownerAgentId)?.name ?? t("issuePlanDecomposition.fallbackAgent", { defaultValue: "agent" })
            : null;
          const revisionLabel =
            record.acceptedPlanRevisionNumber != null
              ? t("issuePlanDecomposition.revisionNumber", {
                  revision: record.acceptedPlanRevisionNumber,
                  defaultValue: "revision {{revision}}",
                })
              : t("issuePlanDecomposition.revisionId", {
                  revisionId: record.acceptedPlanRevisionId.slice(0, 8),
                  defaultValue: "revision {{revisionId}}",
                });
          const completedAt =
            record.completedAt && typeof record.completedAt === "string"
              ? record.completedAt
              : record.completedAt instanceof Date
                ? record.completedAt.toISOString()
                : null;
          const updatedAt =
            typeof record.updatedAt === "string"
              ? record.updatedAt
              : record.updatedAt instanceof Date
                ? record.updatedAt.toISOString()
                : null;
          const startedAt =
            typeof record.createdAt === "string"
              ? record.createdAt
              : record.createdAt instanceof Date
                ? record.createdAt.toISOString()
                : null;

          return (
            <li
              key={record.id}
              // design-allow(card-pattern): semantic <li> row inside a <ul>; Card renders a div (C5a Run 3)
              className="rounded-md border border-border bg-card/50 p-3 text-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={record.status} />
                <span className="text-xs text-muted-foreground">
                  {t("issuePlanDecomposition.planRevision", {
                    revision: revisionLabel,
                    defaultValue: "Plan {{revision}}",
                  })}
                </span>
                <span className="text-xs text-muted-foreground/70">·</span>
                <span className="inline-flex items-center gap-1 text-xs text-foreground">
                  <GitBranch className="h-3 w-3 text-muted-foreground" />
                  {requested === 1
                    ? t("issuePlanDecomposition.childIssueCreated", {
                        created,
                        requested,
                        defaultValue: "{{created}} of {{requested}} child issue created",
                      })
                    : t("issuePlanDecomposition.childIssuesCreated", {
                        created,
                        requested,
                        defaultValue: "{{created}} of {{requested}} child issues created",
                      })}
                </span>
                {record.status === "completed" && requested > 0 ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-sm border ${uiStyle("border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 text-(length:--text-nano) font-medium text-sky-900 dark:text-sky-100", "border-info/30 bg-info-surface px-1.5 py-0.5 text-(length:--text-nano) font-medium text-info")}`}
                    title={t("issuePlanDecomposition.idempotentClaimTooltip", {
                      defaultValue: "Repeat attempts with this fingerprint reuse this record instead of creating new children",
                    })}
                  >
                    <Repeat className="h-3 w-3" />
                    {t("issuePlanDecomposition.idempotentClaim", { defaultValue: "Idempotent claim" })}
                  </span>
                ) : null}
              </div>

              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-(length:--text-micro) text-muted-foreground">
                {ownerName ? (
                  <span>
                    {t("issuePlanDecomposition.owner", { owner: ownerName, defaultValue: "Owner: {{owner}}" })}
                  </span>
                ) : null}
                {startedAt ? (
                  <span title={formatDateTime(startedAt)}>
                    {t("issuePlanDecomposition.started", {
                      time: relativeTime(startedAt),
                      defaultValue: "Started {{time}}",
                    })}
                  </span>
                ) : null}
                {completedAt ? (
                  <span title={formatDateTime(completedAt)}>
                    {t("issuePlanDecomposition.completedAt", {
                      time: relativeTime(completedAt),
                      defaultValue: "Completed {{time}}",
                    })}
                  </span>
                ) : updatedAt ? (
                  <span title={formatDateTime(updatedAt)}>
                    {t("issuePlanDecomposition.updated", {
                      time: relativeTime(updatedAt),
                      defaultValue: "Updated {{time}}",
                    })}
                  </span>
                ) : null}
                {issueIdentifier ? (
                  <Link
                    to={`/issues/${issueIdentifier}#document-plan`}
                    className="underline-offset-2 hover:underline"
                  >
                    {t("issuePlanDecomposition.planDocument", { defaultValue: "Plan document" })}
                  </Link>
                ) : null}
              </div>

              {record.childIssues && record.childIssues.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {record.childIssues.map((child) => (
                    <li key={child.id}>
                      <Link
                        to={`/issues/${child.identifier ?? child.id}`}
                        className={cn(
                          "inline-flex max-w-full items-center gap-1 rounded-sm border border-border bg-background px-2 py-0.5 text-(length:--text-micro) text-foreground transition-colors hover:bg-accent/40",
                        )}
                        title={child.title}
                      >
                        <span className="font-medium">
                          {child.identifier ?? child.id.slice(0, 8)}
                        </span>
                        <span className={cn("truncate max-w-(--sz-24ch) text-muted-foreground", ANALYTICS_WORK_CONTENT_CLASS)}>
                          {child.title}
                        </span>
                        <ChevronRight className="h-3 w-3 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
