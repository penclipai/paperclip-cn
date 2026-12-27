import { uiStyle } from "@/lib/ui-refresh";
import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export interface SourceResolvedFoldBadgeProps {
  className?: string;
  title?: string;
  /** When true (default) the leading sparkles icon is rendered. */
  showIcon?: boolean;
}

export function SourceResolvedFoldBadge({
  className,
  title,
  showIcon = true,
}: SourceResolvedFoldBadgeProps) {
  const { t } = useTranslation();
  const label = t("sourceResolvedFold.badge", { defaultValue: "Source-resolved" });
  const ariaLabel = t("sourceResolvedFold.ariaLabel", { defaultValue: "Source-resolved watchdog fold" });
  const defaultTitle = t("sourceResolvedFold.title", {
    defaultValue: "System folded this run as a source-resolved false positive.",
  });

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-(length:--text-micro) font-medium",
        uiStyle("border-emerald-300/60 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200", "border-success/30 bg-success-surface text-success"),
        className,
      )}
      title={title ?? defaultTitle}
      aria-label={ariaLabel}
    >
      {showIcon ? <Sparkles className={uiStyle("h-3 w-3 text-emerald-700 dark:text-emerald-300", "h-3 w-3 text-success")} aria-hidden /> : null}
      Source-resolved
    </span>
  );
}

export default SourceResolvedFoldBadge;
