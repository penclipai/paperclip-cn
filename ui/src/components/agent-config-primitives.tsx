import { translateInstant } from "@/i18n";
import { useTranslation } from "react-i18next";
import { uiRefresh, uiStyle } from "@/lib/ui-refresh";
import { useState, useRef, useEffect, useCallback } from "react";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { HelpCircle, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "../lib/utils";
import { AGENT_ROLE_LABELS } from "@penclipai/shared";

/* ---- Help text for (?) tooltips ---- */
export const help: Record<string, string> = {
  get name() { return translateInstant("agentConfig.help.name", { defaultValue: "Display name for this agent." }); },
  get title() { return translateInstant("agentConfig.help.title", { defaultValue: "Job title shown in the org chart." }); },
  get role() { return translateInstant("agentConfig.help.role", { defaultValue: "Organizational role. Determines position and capabilities." }); },
  get reportsTo() { return translateInstant("agentConfig.help.reportsTo", { defaultValue: "The agent this one reports to in the org hierarchy." }); },
  get capabilities() { return translateInstant("agentConfig.help.capabilities", { defaultValue: "Describes what this agent can do. Shown in the org chart and used for task routing." }); },
  get adapterType() { return translateInstant("agentConfig.help.adapterType", { defaultValue: "How this agent runs: local CLI (Claude/Codex/OpenCode), OpenClaw Gateway, spawned process, or generic HTTP webhook." }); },
  get cwd() { return translateInstant("agentConfig.help.cwd", { defaultValue: "Deprecated legacy working directory fallback for local adapters. Existing agents may still carry this value, but new configurations should use project workspaces instead." }); },
  get promptTemplate() { return translateInstant("agentConfig.help.promptTemplate", { defaultValue: "Sent on every heartbeat. Keep this small and dynamic. Use it for current-task framing, not large static instructions. Supports {{ agent.id }}, {{ agent.name }}, {{ agent.role }} and other template variables." }); },
  get model() { return translateInstant("agentConfig.help.model", { defaultValue: "Override the default model used by the adapter." }); },
  get thinkingEffort() { return translateInstant("agentConfig.help.thinkingEffort", { defaultValue: "Control model reasoning depth. Supported values vary by adapter/model." }); },
  get chrome() { return translateInstant("agentConfig.help.chrome", { defaultValue: "Enable Claude's Chrome integration by passing --chrome." }); },
  get dangerouslySkipPermissions() { return translateInstant("agentConfig.help.dangerouslySkipPermissions", { defaultValue: "Run unattended by auto-approving adapter permission prompts when supported." }); },
  get dangerouslyBypassSandbox() { return translateInstant("agentConfig.help.dangerouslyBypassSandbox", { defaultValue: "Run Codex without sandbox restrictions. Required for filesystem/network access." }); },
  get search() { return translateInstant("agentConfig.help.search", { defaultValue: "Enable Codex web search capability during runs." }); },
  get fastMode() { return translateInstant("agentConfig.help.fastMode", { defaultValue: "Enable Codex Fast mode. This burns credits/tokens much faster and is supported on GPT-6, GPT-5.6, GPT-5.5, GPT-5.4, and manual Codex model IDs." }); },
  get workspaceStrategy() { return translateInstant("agentConfig.help.workspaceStrategy", { defaultValue: "How Paperclip should realize an execution workspace for this agent. Keep project_primary for normal cwd execution, or use git_worktree for issue-scoped isolated checkouts." }); },
  get workspaceBaseRef() { return translateInstant("agentConfig.help.workspaceBaseRef", { defaultValue: "Base git ref used when creating a worktree branch. Leave blank to use the resolved workspace ref or HEAD." }); },
  get workspaceBranchTemplate() { return translateInstant("agentConfig.help.workspaceBranchTemplate", { defaultValue: "Template for naming derived branches. Supports {{issue.identifier}}, {{issue.title}}, {{agent.name}}, {{project.id}}, {{workspace.repoRef}}, and {{slug}}." }); },
  get worktreeParentDir() { return translateInstant("agentConfig.help.worktreeParentDir", { defaultValue: "Directory where derived worktrees should be created. Absolute, ~-prefixed, and repo-relative paths are supported." }); },
  get runtimeServicesJson() { return translateInstant("agentConfig.help.runtimeServicesJson", { defaultValue: "Optional workspace runtime service definitions. Use this for shared app servers, workers, or other long-lived companion processes attached to the workspace." }); },
  get maxTurnsPerRun() { return translateInstant("agentConfig.help.maxTurnsPerRun", { defaultValue: "Maximum number of agentic turns (tool calls) per heartbeat run." }); },
  get command() { return translateInstant("agentConfig.help.command", { defaultValue: "The command to execute (e.g. node, python)." }); },
  get localCommand() { return translateInstant("agentConfig.help.localCommand", { defaultValue: "Override the path to the CLI command you want the adapter to call (e.g. /usr/local/bin/claude, codex, opencode)." }); },
  get args() { return translateInstant("agentConfig.help.args", { defaultValue: "Command-line arguments, comma-separated." }); },
  get extraArgs() { return translateInstant("agentConfig.help.extraArgs", { defaultValue: "Extra CLI arguments for local adapters, comma-separated." }); },
  get envVars() { return translateInstant("agentConfig.help.envVars", { defaultValue: "Environment variables injected into the adapter process. Use plain values or secret references." }); },
  get secretAccess() {
    return translateInstant("agentConfig.help.secretAccess", {
      defaultValue: "Secrets this agent can reach. Env-var bindings are injected at run start; API-access bindings are fetched on demand via the run-bound agent API and never written to the environment.",
    });
  },
  get bootstrapPrompt() { return translateInstant("agentConfig.help.bootstrapPrompt", { defaultValue: "Only sent when Paperclip starts a fresh session. Use this for stable setup guidance that should not be repeated on every heartbeat." }); },
  get payloadTemplateJson() { return translateInstant("agentConfig.help.payloadTemplateJson", { defaultValue: "Optional JSON merged into remote adapter request payloads before Paperclip adds its standard wake and workspace fields." }); },
  get webhookUrl() { return translateInstant("agentConfig.help.webhookUrl", { defaultValue: "The URL that receives POST requests when the agent is invoked." }); },
  get heartbeatInterval() { return translateInstant("agentConfig.help.heartbeatInterval", { defaultValue: "Run this agent automatically on a timer. Useful for periodic tasks like checking for new work." }); },
  get intervalSec() { return translateInstant("agentConfig.help.intervalSec", { defaultValue: "Seconds between automatic heartbeat invocations." }); },
  get timeoutSec() { return translateInstant("agentConfig.help.timeoutSec", { defaultValue: "Maximum seconds a run can take before being terminated. 0 means no timeout." }); },
  get graceSec() { return translateInstant("agentConfig.help.graceSec", { defaultValue: "Seconds to wait after sending interrupt before force-killing the process." }); },
  get wakeOnDemand() { return translateInstant("agentConfig.help.wakeOnDemand", { defaultValue: "Allow this agent to be woken by assignments, API calls, UI actions, or automated systems." }); },
  get cooldownSec() { return translateInstant("agentConfig.help.cooldownSec", { defaultValue: "Minimum seconds between consecutive heartbeat runs." }); },
  get maxConcurrentRuns() { return translateInstant("agentConfig.help.maxConcurrentRuns", { defaultValue: "Maximum number of heartbeat runs that can execute simultaneously for this agent." }); },
  get maxTurnContinuationEnabled() { return translateInstant("agentConfig.help.maxTurnContinuationEnabled", { defaultValue: "Automatically queue bounded continuation runs when an adapter stops because its per-run turn cap was exhausted." }); },
  get maxTurnContinuationMaxAttempts() { return translateInstant("agentConfig.help.maxTurnContinuationMaxAttempts", { defaultValue: "Maximum automatic continuations after one max-turn stop. This is separate from max turns per run." }); },
  get maxTurnContinuationDelaySec() { return translateInstant("agentConfig.help.maxTurnContinuationDelaySec", { defaultValue: "Seconds to wait before starting each max-turn continuation." }); },
  get budgetMonthlyCents() { return translateInstant("agentConfig.help.budgetMonthlyCents", { defaultValue: "Monthly spending limit in cents. 0 means no limit." }); },
};

import { getAdapterLabels as getAdapterLabelsForLocale } from "../adapters/adapter-display-registry";

export function getAdapterLabels(): Record<string, string> {
  return getAdapterLabelsForLocale();
}

export const roleLabels = AGENT_ROLE_LABELS as Record<string, string>;

/** User-facing role names refresh with the active locale; raw role IDs stay unchanged. */
export function getRoleLabels(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(AGENT_ROLE_LABELS).map(([role, label]) => [
      role,
      translateInstant(`agentRole.${role}`, { defaultValue: label }),
    ]),
  );
}

/* ---- Primitive components ---- */

export function HintIcon({ text, ariaLabel }: { text: string; ariaLabel?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={ariaLabel ?? (uiRefresh ? text : undefined)} className={uiStyle("inline-flex text-muted-foreground/50 hover:text-muted-foreground transition-colors", "inline-flex rounded-sm text-muted-foreground hover:text-foreground transition-colors")}>
          <HelpCircle className="h-3 w-3" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode; configSection?: import("../adapters/types").AdapterConfigSection }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        <label className="text-xs text-muted-foreground">{label}</label>
        {hint && <HintIcon text={hint} />}
      </div>
      {children}
    </div>
  );
}

export function ToggleField({
  label,
  hint,
  checked,
  onChange,
  toggleTestId,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  toggleTestId?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        {hint && <HintIcon text={hint} />}
      </div>
      {/* Gallery feedback r3: was a hand-rolled h-5 w-9 pill with a bg-green-600
          track — the app's second switch implementation. Converged on the one
          canonical ToggleSwitch (status-green on-state), DESIGN.md principle 1. */}
      <ToggleSwitch
        data-testid={toggleTestId}
        aria-label={label}
        checked={checked}
        onCheckedChange={onChange}
      />
    </div>
  );
}

export function ToggleWithNumber({
  label,
  hint,
  checked,
  onCheckedChange,
  number,
  onNumberChange,
  numberLabel,
  numberHint,
  numberPrefix,
  showNumber,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  number: number;
  onNumberChange: (v: number) => void;
  numberLabel: string;
  numberHint?: string;
  numberPrefix?: string;
  showNumber: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{label}</span>
          {hint && <HintIcon text={hint} />}
        </div>
        <ToggleSwitch
          checked={checked}
          onCheckedChange={onCheckedChange}
        />
      </div>
      {showNumber && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {numberPrefix && <span>{numberPrefix}</span>}
          <input
            type="number"
            className={`w-16 rounded-md border ${uiStyle("border-border px-2 py-0.5 bg-transparent outline-none", "field-outline px-2 py-0.5 bg-transparent")} text-xs font-mono text-center`}
            value={number}
            onChange={(e) => onNumberChange(Number(e.target.value))}
          />
          <span>{numberLabel}</span>
          {numberHint && <HintIcon text={numberHint} />}
        </div>
      )}
    </div>
  );
}

export function CollapsibleSection({
  title,
  icon,
  open,
  onToggle,
  bordered,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  bordered?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(bordered && "border-t border-border")}>
      <button
        type="button"
        aria-expanded={open}
        className="flex items-center gap-2 w-full px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-accent/30 transition-colors"
        onClick={onToggle}
      >
        {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        {icon}
        {title}
      </button>
      {open && <div className="px-4 pb-3">{children}</div>}
    </div>
  );
}

export function AutoExpandTextarea({
  value,
  onChange,
  onBlur,
  placeholder,
  minRows,
}: {
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  minRows?: number;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const rows = minRows ?? 3;
  const lineHeight = 20;
  const minHeight = rows * lineHeight;

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
  }, [minHeight]);

  useEffect(() => { adjustHeight(); }, [value, adjustHeight]);

  return (
    <textarea
      ref={textareaRef}
      className={`w-full rounded-md border ${uiStyle("border-border px-2.5 py-1.5 bg-transparent outline-none text-sm font-mono placeholder:text-muted-foreground/40", "field-outline px-2.5 py-1.5 bg-transparent text-sm font-mono")} resize-none overflow-hidden`}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      style={{ minHeight }}
    />
  );
}

/**
 * Text input that manages internal draft state.
 * Calls `onCommit` on blur (and optionally on every change if `immediate` is set).
 */
export function DraftInput({
  value,
  onCommit,
  immediate,
  className,
  ...props
}: {
  value: string;
  onCommit: (v: string) => void;
  immediate?: boolean;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "className">) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  return (
    <input
      className={className}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        if (immediate) onCommit(e.target.value);
      }}
      onBlur={() => {
        if (draft !== value) onCommit(draft);
      }}
      {...props}
    />
  );
}

/**
 * Auto-expanding textarea with draft state and blur-commit.
 */
export function DraftTextarea({
  value,
  onCommit,
  immediate,
  placeholder,
  minRows,
}: {
  value: string;
  onCommit: (v: string) => void;
  immediate?: boolean;
  placeholder?: string;
  minRows?: number;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const rows = minRows ?? 3;
  const lineHeight = 20;
  const minHeight = rows * lineHeight;

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
  }, [minHeight]);

  useEffect(() => { adjustHeight(); }, [draft, adjustHeight]);

  return (
    <textarea
      ref={textareaRef}
      className={`w-full rounded-md border ${uiStyle("border-border px-2.5 py-1.5 bg-transparent outline-none text-sm font-mono placeholder:text-muted-foreground/40", "field-outline px-2.5 py-1.5 bg-transparent text-sm font-mono")} resize-none overflow-hidden`}
      placeholder={placeholder}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        if (immediate) onCommit(e.target.value);
      }}
      onBlur={() => {
        if (draft !== value) onCommit(draft);
      }}
      style={{ minHeight }}
    />
  );
}

/**
 * Number input with draft state and blur-commit.
 */
export function DraftNumberInput({
  value,
  onCommit,
  immediate,
  className,
  ...props
}: {
  value: number;
  onCommit: (v: number) => void;
  immediate?: boolean;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "className" | "type">) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  return (
    <input
      type="number"
      className={className}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        if (immediate) onCommit(Number(e.target.value) || 0);
      }}
      onBlur={() => {
        const num = Number(draft) || 0;
        if (num !== value) onCommit(num);
      }}
      {...props}
    />
  );
}

/**
 * "Choose" button that opens a dialog explaining the user must manually
 * type the path due to browser security limitations.
 */
export function ChoosePathButton() {
  useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="inline-flex items-center rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-accent/50 transition-colors shrink-0"
        onClick={() => setOpen(true)}
      >
        {translateInstant("pathInstructions.chooseShort")}</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{translateInstant("pathInstructions.manualTitle")}</DialogTitle>
            <DialogDescription>
              {translateInstant("pathInstructions.manualDescription")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <section className="space-y-1.5">
              <p className="font-medium">{translateInstant("pathInstructions.manual.macHeading")}</p>
              <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                <li>{translateInstant("pathInstructions.manual.mac.step1")}</li>
                <li>{translateInstant("Hold")}{" "}<kbd>{translateInstant("Option")}</kbd> {translateInstant("and right-click the folder.")}</li>
                <li>{translateInstant("Click \"Copy &lt;folder name&gt; as Pathname\".")}</li>
                <li>{translateInstant("pathInstructions.manual.pasteStep")}</li>
              </ol>
              <p className="rounded-md bg-muted px-2 py-1 font-mono text-xs">
                /Users/yourname/Documents/project
              </p>
            </section>
            <section className="space-y-1.5">
              <p className="font-medium">{translateInstant("pathInstructions.manual.windowsHeading")}</p>
              <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                <li>{translateInstant("pathInstructions.manual.windows.step1")}</li>
                <li>{translateInstant("Hold")}{" "}<kbd>{translateInstant("Shift")}</kbd> {translateInstant("and right-click the folder.")}</li>
                <li>{translateInstant("pathInstructions.manual.windows.step3")}</li>
                <li>{translateInstant("pathInstructions.manual.pasteStep")}</li>
              </ol>
              <p className="rounded-md bg-muted px-2 py-1 font-mono text-xs">
                C:\Users\yourname\Documents\project
              </p>
            </section>
            <section className="space-y-1.5">
              <p className="font-medium">{translateInstant("pathInstructions.manual.terminalHeading")}</p>
              <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                <li>{translateInstant("Run")}{" "}<code>cd /path/to/folder</code>{translateInstant(".")}</li>
                <li>{translateInstant("Run")}{" "}<code>pwd</code>{translateInstant(".")}</li>
                <li>{translateInstant("pathInstructions.manual.terminal.step3")}</li>
              </ol>
            </section>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {translateInstant("OK")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Label + input rendered on the same line (inline layout for compact fields).
 */
export function InlineField({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5 shrink-0">
        <label className="text-xs text-muted-foreground">{label}</label>
        {hint && <HintIcon text={hint} />}
      </div>
      <div className="w-24 ml-auto">{children}</div>
    </div>
  );
}
