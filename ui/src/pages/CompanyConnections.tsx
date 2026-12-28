import { translateInstant } from "@/i18n";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { Link2 } from "lucide-react";
import { hidesCompanySection } from "@penclipai/shared";
import { useCompany } from "../context/CompanyContext";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { DecisionModelSettingsSection } from "../components/decision-models/DecisionModelSettings";
import { FastResponseSettingsSection } from "../components/fast-responses/FastResponseSettings";
import { useHiddenSettings } from "../hooks/useHiddenSettings";
import { PromptInjectionPreventionSettingsSection } from "../components/prompt-injection-prevention/PromptInjectionPreventionSettings";

export function CompanyConnections() {
  useTranslation();
  const { selectedCompany, selectedCompanyId } = useCompany();
  const { setBreadcrumbs } = useBreadcrumbs();
  const { hidden: hiddenSettings } = useHiddenSettings();
  const showFastResponseSettings = !hidesCompanySection(
    hiddenSettings,
    "company.connections.fastResponses",
  );

  useEffect(() => {
    setBreadcrumbs([
      { label: selectedCompany?.name ?? translateInstant("Company"), href: "/dashboard" },
      { label: translateInstant("Settings"), href: "/company/settings" },
      { label: translateInstant("apps.sidebar.connections") },
    ]);
  }, [setBreadcrumbs, selectedCompany?.name]);

  if (!selectedCompanyId) {
    return (
      <div className="text-sm text-muted-foreground">
        {translateInstant("No organization selected. Select an organization from the switcher above.")}</div>
    );
  }

  return (
    <div className="max-w-6xl space-y-8">
      <div className="flex items-center gap-2">
        <Link2 className="h-5 w-5 text-muted-foreground" />
        <h1 className="text-lg font-semibold">{translateInstant("apps.sidebar.connections")}</h1>
      </div>
      <DecisionModelSettingsSection key={selectedCompanyId} companyId={selectedCompanyId} />
      <div className="max-w-2xl border-t border-border pt-8">
        <PromptInjectionPreventionSettingsSection key={`injection-${selectedCompanyId}`} companyId={selectedCompanyId} />
      </div>
      {showFastResponseSettings && <div className="max-w-2xl border-t border-border pt-8">
        <FastResponseSettingsSection key={`fast-${selectedCompanyId}`} companyId={selectedCompanyId} />
      </div>}
    </div>
  );
}
