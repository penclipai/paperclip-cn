import { useTranslation } from "react-i18next";
import { uiStyle } from "@/lib/ui-refresh";
import { ChevronsUpDown, Plus, RefreshCw, Settings } from "lucide-react";
import { Link } from "@/lib/router";
import { useCompany } from "../context/CompanyContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useState } from "react";

function statusDotColor(status?: string): string {
  switch (status) {
    case "active":
      return uiStyle("bg-green-400", "bg-success");
    case "paused":
      return uiStyle("bg-yellow-400", "bg-warning");
    case "archived":
      return uiStyle("bg-neutral-400", "bg-muted-foreground");
    default:
      return uiStyle("bg-green-400", "bg-success");
  }
}

interface CompanySwitcherProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CompanySwitcher({ open: controlledOpen, onOpenChange }: CompanySwitcherProps = {}) {
  const { t } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(false);
  const { companies, selectedCompany, setSelectedCompanyId, companyListUnavailable, retryCompanies } =
    useCompany();
  const sidebarCompanies = companies.filter((company) => company.status !== "archived");
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="w-full justify-between px-2 py-1.5 h-auto text-left"
          aria-label={selectedCompany
            ? t("sidebar.openOrganizationSwitcherFor", { name: selectedCompany.name })
            : t("sidebar.openOrganizationSwitcher")}
        >
          <div className="flex items-center gap-2 min-w-0">
            {selectedCompany && (
              <span className={`h-2 w-2 rounded-full shrink-0 ${statusDotColor(selectedCompany.status)}`} />
            )}
            <span className="text-sm font-medium truncate">
              {selectedCompany?.name ?? t("sidebar.selectOrganization")}
            </span>
          </div>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-(--sz-220px)">
        <DropdownMenuLabel>{t("Organizations")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {sidebarCompanies.map((company) => (
          <DropdownMenuItem
            key={company.id}
            onClick={() => setSelectedCompanyId(company.id)}
            className={company.id === selectedCompany?.id ? "bg-accent" : ""}
          >
            <span className={`h-2 w-2 rounded-full shrink-0 mr-2 ${statusDotColor(company.status)}`} />
            <span className="truncate">{company.name}</span>
          </DropdownMenuItem>
        ))}
        {sidebarCompanies.length === 0 && (
          // "No companies" is a claim about the account, and after a failed list
          // request it is one we cannot make — say what actually happened and
          // give the customer the way out, since nothing else in the app does.
          companyListUnavailable ? (
            <>
              <DropdownMenuItem disabled>{t("Couldn't load organizations")}</DropdownMenuItem>
              <DropdownMenuItem
                onSelect={(event) => {
                  // Keep the menu open so the result of the retry is visible.
                  event.preventDefault();
                  void retryCompanies?.();
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                {t("Try again")}</DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem disabled>{t("sidebar.noOrganizations")}</DropdownMenuItem>
          )
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/company/settings" className="no-underline text-inherit">
            <Settings className="h-4 w-4 mr-2" />
            {t("Settings")}</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/companies" className="no-underline text-inherit">
            <Plus className="h-4 w-4 mr-2" />
            {t("Manage Organizations")}</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
