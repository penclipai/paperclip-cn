import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Coins, DollarSign, PlayCircle, ReceiptText } from "lucide-react";
import type { CostByAgent, CostByAgentModel } from "@penclipai/shared";
import { CostAmount } from "../components/CostAmount";
import { EmptyState } from "../components/EmptyState";
import { MetricCard } from "../components/MetricCard";
import { PageSkeleton } from "../components/PageSkeleton";
import { Button } from "@/components/ui/button";
import { useDateRange, PRESET_KEYS, PRESET_LABELS } from "../hooks/useDateRange";
import { costsByAgentModelQueryOptions, costsByAgentQueryOptions } from "../lib/costs-queries";
import { billingTypeDisplayName, formatCents, formatTokens, providerDisplayName } from "../lib/utils";

export function agentCostRow(rows: readonly CostByAgent[] | undefined, agentId: string): CostByAgent | null {
  return rows?.find((row) => row.agentId === agentId) ?? null;
}

export function agentModelCostRows(rows: readonly CostByAgentModel[] | undefined, agentId: string): CostByAgentModel[] {
  return (rows ?? [])
    .filter((row) => row.agentId === agentId)
    .sort((a, b) => b.costCents - a.costCents);
}

export function AgentCostsPanel({ agentId, agentName, companyId }: { agentId: string; agentName: string; companyId: string }) {
  const { t } = useTranslation();
  const { preset, setPreset, customFrom, setCustomFrom, customTo, setCustomTo, from, to, customReady } = useDateRange();
  const reportFrom = ["custom", "mtd", "ytd"].includes(preset) ? from || undefined : undefined;
  const reportTo = preset === "custom" ? to || undefined : preset;
  const enabled = Boolean(companyId) && customReady;
  const byAgentQuery = useQuery({
    ...costsByAgentQueryOptions(companyId, reportFrom, reportTo, from || undefined, to || undefined),
    enabled,
  });
  const byAgentModelQuery = useQuery({
    ...costsByAgentModelQueryOptions(companyId, reportFrom, reportTo, from || undefined, to || undefined),
    enabled,
  });
  const row = useMemo(() => agentCostRow(byAgentQuery.data, agentId), [byAgentQuery.data, agentId]);
  const models = useMemo(() => agentModelCostRows(byAgentModelQuery.data, agentId), [byAgentModelQuery.data, agentId]);
  const isLoading = byAgentQuery.isLoading || byAgentModelQuery.isLoading;
  const loadError =
    (!byAgentQuery.data ? byAgentQuery.error : null) ??
    (!byAgentModelQuery.data ? byAgentModelQuery.error : null);
  const totalTokens = useMemo(
    () => (row ? row.inputTokens + row.cachedInputTokens + row.outputTokens : 0),
    [row],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("agentCosts.periodAria", { defaultValue: "Cost period" })}>
        {PRESET_KEYS.map((key) => (
          <Button key={key} variant={preset === key ? "secondary" : "ghost"} size="sm" onClick={() => setPreset(key)} aria-pressed={preset === key}>
            {PRESET_LABELS[key]}
          </Button>
        ))}
      </div>
      {preset === "custom" ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-3">
          <input type="date" aria-label={t("agentCosts.from", { defaultValue: "From" })} value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
          <span className="text-sm text-muted-foreground">{t("agentCosts.toSeparator", { defaultValue: "to" })}</span>
          <input type="date" aria-label={t("agentCosts.to", { defaultValue: "To" })} value={customTo} onChange={(event) => setCustomTo(event.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
        </div>
      ) : null}
      {!customReady ? (
        <p className="text-sm text-muted-foreground">{t("agentCosts.selectCustomDates", { defaultValue: "Select a start and end date to load data." })}</p>
      ) : isLoading ? (
        <PageSkeleton variant="costs" />
      ) : loadError ? (
        <p role="alert" className="text-sm text-destructive">{agentName}'s costs could not be loaded. Please try again shortly.</p>
      ) : !row ? (
        <EmptyState icon={DollarSign} message={t("agentCosts.emptyPeriod", { name: agentName, defaultValue: "No cost events for {{name}} in this period." })} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <MetricCard appearance="card" icon={ReceiptText} value={formatCents(row.costCents)} label={t("agentCosts.spend", { defaultValue: "Spend" })} description={t("agentCosts.ledgerEvents", { count: row.eventCount, defaultValue: "{{count}} ledger events" })} />
            <MetricCard appearance="card" icon={Coins} value={formatTokens(totalTokens)} label={t("agentCosts.tokens", { defaultValue: "Tokens" })} description={t("agentCosts.tokensBreakdown", { input: formatTokens(row.inputTokens + row.cachedInputTokens), cached: formatTokens(row.cachedInputTokens), output: formatTokens(row.outputTokens), defaultValue: "in {{input}} ({{cached}} cached) · out {{output}}" })} />
            <MetricCard appearance="card" icon={PlayCircle} value={row.apiRunCount + row.subscriptionRunCount} label={t("Runs", { defaultValue: "Runs" })} description={t("agentCosts.runsBreakdown", { api: row.apiRunCount, subscription: row.subscriptionRunCount, defaultValue: "{{api}} api · {{subscription}} subscription" })} />
          </div>
          <section className="space-y-3" aria-labelledby="agent-cost-models-heading">
            <h3 id="agent-cost-models-heading" className="text-sm font-medium text-foreground">{t("agentCosts.byModel", { defaultValue: "By model" })}</h3>
            {models.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("agentCosts.noModelBreakdown", { defaultValue: "No model breakdown for this period." })}</p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {models.map((model) => {
                  const share = row.costCents > 0 ? Math.round((model.costCents / row.costCents) * 100) : 0;
                  return (
                    <li key={`${model.provider}:${model.model}:${model.billingType}`} className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="truncate text-foreground">
                          {providerDisplayName(model.provider)}
                          <span className="mx-1 text-muted-foreground">/</span>
                          <span className="font-mono">{model.model}</span>
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {providerDisplayName(model.biller)} · {billingTypeDisplayName(model.billingType)}
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <CostAmount
                          costCents={model.costCents}
                          eventCount={model.eventCount}
                          estimatedEventCount={model.estimatedEventCount}
                          suffix={<span className="ml-1 font-normal text-muted-foreground">({share}%)</span>}
                        />
                        <div className="text-xs text-muted-foreground">
                          {t("agentCosts.tokensShortCount", { count: formatTokens(model.inputTokens + model.cachedInputTokens + model.outputTokens), defaultValue: "{{count}} tok" })}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
