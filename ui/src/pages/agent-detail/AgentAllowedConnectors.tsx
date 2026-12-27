import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toolsApi } from "@/api/tools";
import { AgentPanel } from "@/components/agent-detail/AgentPanels";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/router";
import { queryKeys } from "@/lib/queryKeys";
import { toolApplicationsQuery } from "@/lib/tools-queries";
import { AppLogo } from "../apps/AppLogo";

const SHOWN_LOGOS = 3;

export function AgentAllowedConnectors({ agentId, companyId }: { agentId: string; companyId: string }) {
  const { t } = useTranslation();
  const effective = useQuery({
    queryKey: [...queryKeys.tools.effectiveProfilesForAgent(companyId, agentId), "connections"],
    queryFn: ({ signal }) => toolsApi.getEffectiveProfileConnectionsForAgent(companyId, agentId, { signal }),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const connections = useQuery({
    queryKey: [...queryKeys.tools.connections(companyId), "permissions"],
    queryFn: ({ signal }) => toolsApi.listConnections(companyId, { view: "permissions", signal }),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const applications = useQuery(toolApplicationsQuery(companyId));

  const apps = useMemo(() => {
    const connectionApp = new Map((connections.data?.connections ?? []).map((connection) => [connection.id, connection.applicationId]));
    const appById = new Map((applications.data?.applications ?? []).map((application) => [application.id, application]));
    const seen = new Map<string, { id: string; name: string; key?: string }>();
    for (const connectionId of effective.data?.allowedConnectionIds ?? []) {
      const applicationId = connectionApp.get(connectionId);
      const application = applicationId ? appById.get(applicationId) : undefined;
      if (!application || seen.has(application.id)) continue;
      seen.set(application.id, { id: application.id, name: application.name, key: application.applicationKey });
    }
    return [...seen.values()];
  }, [applications.data?.applications, connections.data?.connections, effective.data?.allowedConnectionIds]);

  const loading = effective.isLoading || connections.isLoading || applications.isLoading;
  const failed = effective.error || connections.error || applications.error;

  const allowedConnectorsLabel = t("agentDetail.permissions.allowedConnectors", { defaultValue: "Allowed connectors" });
  const manageConnectorsLabel = t("agentDetail.permissions.manageConnectors", { defaultValue: "Manage connectors" });

  return (
    <AgentPanel
      title={allowedConnectorsLabel}
      aria-label={allowedConnectorsLabel}
      action={
        <Button variant="ghost" size="icon-xs" asChild>
          <Link to="/apps?source=installed" aria-label={manageConnectorsLabel} title={manageConnectorsLabel}>
            <ArrowUpRight className="size-4" />
          </Link>
        </Button>
      }
    >
      <div className="flex min-w-0 flex-1 flex-col justify-center px-(--agent-detail-module-inset) pb-(--agent-detail-module-inset)">
        {loading ? (
          <p role="status" className="text-xs text-muted-foreground">{t("agentDetail.permissions.resolvingAccess", { defaultValue: "Resolving access…" })}</p>
        ) : failed ? (
          <p role="alert" className="text-xs text-destructive">{t("agentDetail.permissions.loadConnectorsFailed", { defaultValue: "Couldn’t load this agent’s connectors." })}</p>
        ) : apps.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("agentDetail.permissions.noConnectorsAllowed", { defaultValue: "No connectors are allowed yet." })}</p>
        ) : (
          <ul aria-label={t("Connectors", { defaultValue: "Connectors" })} className="flex max-h-(--agent-detail-logo-rows-h) flex-wrap gap-3 overflow-hidden">
            {apps.slice(0, SHOWN_LOGOS).map((app) => (
              <li key={app.id} className="flex shrink-0" title={app.name}>
                <AppLogo name={app.name} brandKey={app.key} size={24} compact />
              </li>
            ))}
          </ul>
        )}
      </div>
    </AgentPanel>
  );
}
