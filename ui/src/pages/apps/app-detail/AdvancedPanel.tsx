import { useTranslation } from "react-i18next";
import { translateInstant } from "@/i18n";
import { uiStyle } from "@/lib/ui-refresh";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowUpRight, ChevronRight, Loader2, Lock } from "lucide-react";
import type {
  AppDefinition,
  ConnectionGrant,
  GoogleWorkspaceServiceSelection,
  ToolConnection,
  ToolConnectionCredentialPolicy,
} from "@penclipai/shared";
import { connectionCredentialConfigPath, credentialConfigPath, getAvailableConnectionMethod, humanizeConnectionDisplayName, isGoogleWorkspaceConnectionConfig, isRetiredReconnectableConnectionMethod } from "@penclipai/shared";
import { toolsApi } from "@/api/tools";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { useToast } from "@/context/ToastContext";
import { redactUrlSecrets } from "@/lib/redact-url-secrets";
import { useAuthorizationWindow } from "@/hooks/useAuthorizationWindow";
import { cn } from "@/lib/utils";
import { connectionTransportLabel } from "@/lib/connection-transport-label";
import { Link } from "@/lib/router";
import type { AppDetailSectionProps } from "./types";
import { RevokeGrantDialog } from "./IdentitiesSection";
import { GOOGLE_CONTENT_DELETION_NOTICE } from "@/features/connections/googleAccessRemoval";
import { oauthStartFailureMessage } from "@/features/connections/oauthFailureMessages";
import { describeError } from "@/api/errors";
import { useGoogleWorkspaceServiceGate } from "@/features/connections/GoogleWorkspaceServices";

export function AdvancedPanel({
  connection,
  appName,
  galleryEntry,
  removing,
  onRemove,
  onReplaced,
  canReplaceCredential = true,
  credentialUnavailableMessage = "You don't have permission to replace this identity's credential.",
  appToggleDisabled,
  onToggleApp,
  changeAuthHref = null,
  identityGrant = null,
  identityCurrentUserId = null,
  identityProviderName,
  credentialPolicy,
  identityActionPending = false,
  onReconnectIdentity,
  onRevokeIdentity,
}: Pick<AppDetailSectionProps, "connection" | "appName" | "galleryEntry"> & {
  removing: boolean;
  onRemove: () => void;
  onReplaced: () => void;
  canReplaceCredential?: boolean;
  credentialUnavailableMessage?: string;
  appToggleDisabled: boolean;
  onToggleApp: () => void;
  changeAuthHref?: string | null;
  identityGrant?: ConnectionGrant | null;
  identityCurrentUserId?: string | null;
  identityProviderName?: string;
  credentialPolicy?: ToolConnectionCredentialPolicy;
  identityActionPending?: boolean;
  onReconnectIdentity?: () => void;
  onRevokeIdentity?: (grant: ConnectionGrant) => void;
}) {
  return (
    <div className="space-y-4 border-t border-border pt-8">
      <TechnicalDetails connection={connection} />
      {changeAuthHref ? (
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">Sign-in method</p>
            <p className="text-xs text-muted-foreground">
              Switch between browser sign-in, an API key, custom headers, or no sign-in.
            </p>
          </div>
          <Button size="sm" variant="outline" asChild>
            <Link to={changeAuthHref}>Change sign-in method</Link>
          </Button>
        </div>
      ) : null}
      <DangerZone
        appName={appName}
        connection={connection}
        galleryEntry={galleryEntry}
        removing={removing}
        onRemove={onRemove}
        onReplaced={onReplaced}
        canReplaceCredential={canReplaceCredential}
        credentialUnavailableMessage={credentialUnavailableMessage}
        toggleDisabled={appToggleDisabled}
        onToggleConnection={onToggleApp}
        identityGrant={identityGrant}
        identityCurrentUserId={identityCurrentUserId}
        identityProviderName={identityProviderName ?? appName}
        credentialPolicy={credentialPolicy}
        identityActionPending={identityActionPending}
        onReconnectIdentity={onReconnectIdentity}
        onRevokeIdentity={onRevokeIdentity}
      />
    </div>
  );
}

function connectionMethodUnavailable(
  connection: ToolConnection,
  galleryEntry: AppDefinition | null,
): boolean {
  const methodKey = connection.config?.connectionMethodKey;
  return typeof methodKey === "string"
    && methodKey.length > 0
    && !!galleryEntry
    && Array.isArray(galleryEntry.methods)
    && !getAvailableConnectionMethod(galleryEntry, methodKey)
    && !isRetiredReconnectableConnectionMethod(galleryEntry.slug, methodKey);
}

function KeySection({
  connection,
  galleryEntry,
  onReplaced,
  canReplace,
  unavailableMessage,
}: {
  connection: ToolConnection;
  galleryEntry: AppDefinition | null;
  onReplaced: () => void;
  canReplace: boolean;
  unavailableMessage: string;
}) {
  useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <section>
      <div className="flex items-center justify-between">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-4 w-4 text-muted-foreground" />
          <div>
            <h2 className="text-sm font-medium text-foreground">
              {translateInstant("apps.detail.setup.oauth.reconnect")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {canReplace
                ? "Replace the stored credential."
                : unavailableMessage}
            </p>
          </div>
        </div>
        {canReplace && !open && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            {translateInstant("apps.detail.setup.oauth.reconnect")}
          </Button>
        )}
      </div>
      {open && (
        <div className="pt-4">
          <ReconnectForm
            connection={connection}
            galleryEntry={galleryEntry}
            onCancel={() => setOpen(false)}
            onReconnected={() => {
              setOpen(false);
              onReplaced();
            }}
          />
        </div>
      )}
    </section>
  );
}

export function ReconnectCard({
  connection,
  galleryEntry,
  onReconnected,
  onReconnect,
  onSignInStarted,
  changeAuthHref = null,
  canReconnect = true,
  reconnectUnavailableMessage,
}: {
  connection: ToolConnection;
  galleryEntry: AppDefinition | null;
  onReconnected: () => void;
  onReconnect?: () => void;
  onSignInStarted?: () => void;
  changeAuthHref?: string | null;
  canReconnect?: boolean;
  reconnectUnavailableMessage?: string;
}) {
  useTranslation();
  const { pushToast } = useToast();
  const authorization = useAuthorizationWindow();
  const workspaceGate = useGoogleWorkspaceServiceGate();
  const [startError, setStartError] = useState<string | null>(null);
  const reconnectOAuth = useMutation({
    // Reconnect is not a new identity choice. Personal-only connections must
    // put the replacement token back on the signed-in user's existing grant;
    // shared and legacy fallback connections keep using the organization slot.
    mutationFn: (workspaceServices?: GoogleWorkspaceServiceSelection) => {
      setStartError(null);
      const services = workspaceServices ? { workspaceServices } : {};
      return connection.credentialPolicy === "per_user"
        ? toolsApi.startOAuth(connection.id, { asCurrentUser: true, ...services })
        : workspaceServices ? toolsApi.startOAuth(connection.id, services) : toolsApi.startOAuth(connection.id);
    },
    onSuccess: async (start) => {
      try {
        await authorization.open(start);
        onSignInStarted?.();
      } catch (error) {
        const message = oauthStartFailureMessage(error, describeError(error).body);
        setStartError(message);
        pushToast({
          title: translateInstant("Couldn’t start sign-in"),
          body: message,
          tone: "error",
        });
      }
    },
    onError: (error) => {
      authorization.cancel();
      const message = oauthStartFailureMessage(error, describeError(error).body);
      setStartError(message);
      pushToast({
        title: translateInstant("Couldn’t start sign-in"),
        body: message,
        tone: "error",
      });
    },
  });
  const verifyVercel = useMutation({
    mutationFn: () => toolsApi.checkConnectionHealth(connection.id),
    onSuccess: () => {
      pushToast({
        title: translateInstant("Vercel credential verified"),
        body: `${humanizeConnectionDisplayName(connection)} is back online.`,
        tone: "success",
      });
      onReconnected();
    },
    onError: (error) =>
      pushToast({
        title: translateInstant("Credential still needs attention"),
        body: describeError(error).body,
        tone: "error",
      }),
  });
  const oauth = connection.authKind === "oauth";
  const managedByVercel = connection.credentialSource === "vercel_connect";
  const methodUnavailable = connectionMethodUnavailable(
    connection,
    galleryEntry,
  );

  return (
    <div className={`flex flex-col gap-4 rounded-lg border ${uiStyle("border-amber-500/50 bg-amber-500/10", "border-warning/30 bg-warning-surface")} px-4 py-3`}>
      {authorization.fallback}
      {workspaceGate.dialog}
      <div className="min-w-0">
        <h2 className={uiStyle("text-sm font-semibold text-amber-900 dark:text-amber-100", "text-sm font-semibold text-warning")}>
          {methodUnavailable ? translateInstant("apps.detail.advanced.connectionUnsupported.title", { defaultValue: "Connection no longer supported" }) : oauth ? "Reconnect required" : translateInstant("apps.detail.advanced.reconnectCard.title")}
        </h2>
        <p className={uiStyle("mt-0.5 text-sm text-amber-800 dark:text-amber-200", "mt-0.5 text-sm text-warning")}>
          {startError
            ?? (methodUnavailable
              ? translateInstant("apps.detail.advanced.connectionUnsupported.description", { defaultValue: "Add a supported connection from Connectors, then remove this connection." })
              : connection.healthMessage?.trim() || (oauth
                ? "Authorization expired or was revoked. Sign in again to restore access."
                : "The key stopped working. Paste a new one to get it back online."))}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!canReconnect ? (
          <p className={uiStyle("text-sm text-amber-800 dark:text-amber-200", "text-sm text-warning")}>
            {reconnectUnavailableMessage ?? translateInstant("apps.detail.advanced.noReconnectPermission", { defaultValue: "You don't have permission to reconnect this identity." })}
          </p>
        ) : methodUnavailable ? (
          <Button size="sm" variant="outline" asChild>
            <Link
              to={`/apps/connect?source=${encodeURIComponent(galleryEntry!.slug)}`}
            >
              {translateInstant("Add supported connection")}
            </Link>
          </Button>
        ) : onReconnect ? (
          <Button size="sm" variant="outline" onClick={onReconnect}>
            {translateInstant("apps.detail.setup.oauth.reconnect")}
          </Button>
        ) : managedByVercel && !oauth ? (
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="outline" asChild>
              <a
                href="https://vercel.com/connect"
                target="_blank"
                rel="noreferrer"
              >
                {translateInstant("Manage in Vercel")}{" "}
                <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={verifyVercel.isPending}
              onClick={() => verifyVercel.mutate()}
            >
              {verifyVercel.isPending && (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              )}
              {translateInstant("Check again")}
            </Button>
          </div>
        ) : oauth ? (
          <Button
            type="button"
            size="sm"
            disabled={reconnectOAuth.isPending}
            onClick={() => workspaceGate.run(connection, (services) => { authorization.reserve(); reconnectOAuth.mutate(services); })}
          >
            {reconnectOAuth.isPending && (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            )}
            {reconnectOAuth.isPending
              ? translateInstant("apps.detail.oauth.openingSignIn")
              : translateInstant("apps.detail.setup.oauth.reconnect")}
          </Button>
        ) : (
          <ReconnectForm
            connection={connection}
            galleryEntry={galleryEntry}
            onReconnected={onReconnected}
          />
        )}
        {canReconnect && changeAuthHref ? (
          <Button size="sm" variant="outline" asChild>
            <Link to={changeAuthHref}>Change sign-in method</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function ReconnectForm({
  connection,
  galleryEntry,
  onCancel,
  onReconnected,
}: {
  connection: ToolConnection;
  galleryEntry: AppDefinition | null;
  onCancel?: () => void;
  onReconnected: () => void;
}) {
  useTranslation();
  const { pushToast } = useToast();
  const methodKey =
    typeof connection.config?.connectionMethodKey === "string"
      ? connection.config.connectionMethodKey
      : null;
  const method =
    galleryEntry && Array.isArray(galleryEntry.methods)
      ? getAvailableConnectionMethod(galleryEntry, methodKey)
      : null;
  const galleryFields = (method?.credentialFields ?? []).map((field) => ({
    ...field,
    configPath: credentialConfigPath(field, method),
    helpUrl: method?.consoleLinks?.keys ?? method?.consoleLinks?.docs ?? "",
  }));
  const fields =
    galleryFields.length > 0
      ? galleryFields
      : (connection.credentialRefs ?? [])
          .filter(
            (ref) => ref.placement === "header" || ref.placement === "url",
          )
          .map((ref) => ({
            configPath: connectionCredentialConfigPath(ref),
            label:
              ref.placement === "url"
                ? translateInstant("MCP server URL")
                : ref.prefix === "Bearer "
                  ? translateInstant("apps.connect.appKey")
                  : (ref.key ?? ref.name),
            helpUrl: "",
            required: true,
          }));
  const [values, setValues] = useState<Record<string, string>>({});
  const [single, setSingle] = useState("");
  const usesFields = fields.length > 0;

  const reconnect = useMutation({
    mutationFn: () => {
      const credentialValues = usesFields
        ? values
        : { "credentials.authorization": single.trim() };
      return toolsApi.reconnectConnection(connection.id, credentialValues);
    },
    onSuccess: (result) => {
      const healthy =
        result.connection.healthStatus === "ok" ||
        result.connection.healthStatus === "healthy" ||
        result.connection.healthStatus === "unknown";
      if (healthy) {
        pushToast({
          title: translateInstant(
            "apps.detail.advanced.reconnect.success.title",
          ),
          body: `${humanizeConnectionDisplayName(connection)} is back online.`,
          tone: "success",
        });
        onReconnected();
      } else {
        pushToast({
          title: translateInstant(
            "apps.detail.advanced.reconnect.stillFailing.title",
          ),
          body:
            result.connection.healthMessage?.trim() ||
            translateInstant("apps.detail.advanced.reconnect.stillFailing.body", { defaultValue: "That key didn't check out. Try another." }),
          tone: "error",
        });
      }
    },
    onError: (error) =>
      pushToast({
        title: translateInstant("apps.detail.advanced.reconnect.error.title", { defaultValue: "That key didn't work" }),
        body: describeError(error).body,
        tone: "error",
      }),
  });

  const filled = usesFields
    ? fields.every(
        (f) =>
          f.required === false ||
          (values[f.configPath]?.trim().length ?? 0) > 0,
      )
    : single.trim().length > 0;

  if (connection.credentialSource === "vercel_connect") {
    return (
      <p className="text-sm text-muted-foreground">
        {translateInstant(
          "Credentials for this connection are managed in Vercel Connect.",
        )}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {usesFields ? (
        fields.map((field) => (
          <div key={field.configPath}>
            <label className="text-xs font-medium text-foreground">
              {field.label}
            </label>
            <Input
              type="password"
              aria-label={field.label}
              autoComplete="off"
              value={values[field.configPath] ?? ""}
              onChange={(e) =>
                setValues({ ...values, [field.configPath]: e.target.value })
              }
              placeholder={translateInstant(
                "apps.detail.advanced.reconnect.fieldPlaceholder",
              )}
              className="mt-1 h-10 font-mono"
            />
            {field.helpUrl && (
              <a
                href={field.helpUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-foreground underline underline-offset-2"
              >
                {translateInstant("apps.detail.advanced.reconnect.help")}{" "}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        ))
      ) : (
        <Input
          type="password"
          aria-label={translateInstant("apps.connect.appKey")}
          autoComplete="off"
          value={single}
          onChange={(e) => setSingle(e.target.value)}
          placeholder={translateInstant(
            "apps.detail.advanced.reconnect.placeholder",
          )}
          className="h-10 font-mono"
        />
      )}
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          disabled={!filled || reconnect.isPending}
          onClick={() => reconnect.mutate()}
        >
          {reconnect.isPending && (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          )}
          {reconnect.isPending
            ? translateInstant("Checking...")
            : translateInstant("apps.detail.advanced.reconnect.submit")}
        </Button>
        {onCancel && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onCancel}
            disabled={reconnect.isPending}
          >
            {translateInstant("apps.detail.common.cancel")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function TechnicalDetails({
  connection,
}: {
  connection: ToolConnection;
}) {
  useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} asChild>
      <section>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center gap-3 py-1 text-left"
          >
            <span className="min-w-0 flex-1 text-sm font-medium text-foreground">
              {translateInstant("Connection details")}
            </span>
            <ChevronRight
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                open && "rotate-90",
              )}
            />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <dl className="mt-4 grid gap-2 pb-2 text-xs sm:grid-cols-(--gtc-59)">
            <dt className="text-muted-foreground">
              {translateInstant("apps.detail.advanced.technical.address")}
            </dt>
            <dd className="break-all font-mono text-foreground">
              {connectionAddress(connection)}
            </dd>
            <dt className="text-muted-foreground">
              {translateInstant("Type")}
            </dt>
            <dd className="text-foreground">
              {connectionTransportLabel(connection.transport)}
            </dd>
          </dl>
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}

export function DangerZone({
  appName,
  connection,
  galleryEntry = null,
  removing,
  onRemove,
  onReplaced,
  canReplaceCredential = true,
  credentialUnavailableMessage = "You don't have permission to replace this identity's credential.",
  toggleDisabled = false,
  onToggleConnection,
  identityGrant = null,
  identityCurrentUserId = null,
  identityProviderName = appName,
  credentialPolicy,
  identityActionPending = false,
  onReconnectIdentity,
  onRevokeIdentity,
}: {
  appName: string;
  connection?: ToolConnection;
  galleryEntry?: AppDefinition | null;
  removing: boolean;
  onRemove: () => void;
  onReplaced?: () => void;
  canReplaceCredential?: boolean;
  credentialUnavailableMessage?: string;
  toggleDisabled?: boolean;
  onToggleConnection?: () => void;
  identityGrant?: ConnectionGrant | null;
  identityCurrentUserId?: string | null;
  identityProviderName?: string;
  credentialPolicy?: ToolConnectionCredentialPolicy;
  identityActionPending?: boolean;
  onReconnectIdentity?: () => void;
  onRevokeIdentity?: (grant: ConnectionGrant) => void;
}) {
  useTranslation();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<ConnectionGrant | null>(
    null,
  );
  const paused = connection
    ? connection.enabled === false || connection.status === "disabled"
    : false;
  const methodUnavailable = connection
    ? connectionMethodUnavailable(connection, galleryEntry)
    : false;
  const googleWorkspace = isGoogleWorkspaceConnectionConfig(connection?.config, connection?.transportConfig);

  return (
    <Collapsible
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setConfirming(false);
      }}
      asChild
    >
      <section>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center gap-3 py-1 text-left"
          >
            <span className="min-w-0 flex-1 text-sm font-medium text-destructive">
              {translateInstant("apps.detail.advanced.danger.title")}
            </span>
            <ChevronRight
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                open && "rotate-90",
              )}
            />
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="mt-3 divide-y divide-border border-t border-border">
            {connection && onToggleConnection ? (
              <div className="flex items-center justify-between gap-4 py-4">
                <h2 className="text-sm font-medium text-foreground">
                  {translateInstant("Pause connection")}
                </h2>
                <ToggleSwitch
                  aria-label={translateInstant("Pause connection")}
                  checked={paused}
                  disabled={toggleDisabled}
                  onCheckedChange={onToggleConnection}
                  size="lg"
                />
              </div>
            ) : null}

            {connection &&
            !methodUnavailable &&
            connection.authKind !== "oauth" ? (
              <div className="py-4">
                <KeySection
                  connection={connection}
                  galleryEntry={galleryEntry}
                  onReplaced={onReplaced ?? (() => undefined)}
                  canReplace={canReplaceCredential}
                  unavailableMessage={credentialUnavailableMessage}
                />
              </div>
            ) : null}

            {connection?.authKind === "oauth" &&
            !methodUnavailable &&
            (onReconnectIdentity || !canReplaceCredential) ? (
              <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {translateInstant("apps.detail.setup.oauth.reconnect")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {canReplaceCredential
                      ? `Sign in to ${identityProviderName} again.`
                      : credentialUnavailableMessage}
                  </p>
                </div>
                {canReplaceCredential && onReconnectIdentity ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={identityActionPending}
                    onClick={onReconnectIdentity}
                  >
                    {identityActionPending ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    {translateInstant("apps.detail.setup.oauth.reconnect")}
                  </Button>
                ) : null}
              </div>
            ) : null}

            {identityGrant?.capabilities?.canRevoke &&
            identityGrant.status !== "revoked" &&
            onRevokeIdentity ? (
              <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {translateInstant("Revoke identity")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {translateInstant(
                      "Disconnect the identity currently used by this app.",
                    )}
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setRevokeTarget(identityGrant)}
                >
                  {translateInstant("Revoke")}
                </Button>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {translateInstant("apps.detail.advanced.danger.removeTitle")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {`Deletes credentials for ${appName} and removes agent access. Reconnecting requires a new sign-in or key.`}
                </p>
                {googleWorkspace ? <p className="text-xs text-muted-foreground">{GOOGLE_CONTENT_DELETION_NOTICE}</p> : null}
              </div>
              {confirming ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirming(false)}
                    disabled={removing}
                  >
                    {translateInstant("apps.detail.common.cancel")}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={onRemove}
                    disabled={removing}
                  >
                    {removing && (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    )}
                    {translateInstant(
                      "apps.detail.advanced.danger.confirmRemove",
                    )}
                  </Button>
                </div>
              ) : (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirming(true)}
                >
                  {translateInstant("apps.detail.advanced.danger.removeButton")}
                </Button>
              )}
            </div>
          </div>
        </CollapsibleContent>

        {revokeTarget && credentialPolicy ? (
          <RevokeGrantDialog
            grant={revokeTarget}
            providerName={identityProviderName}
            pending={identityActionPending}
            credentialPolicy={credentialPolicy}
            isOwnIdentity={
              revokeTarget.kind === "user" &&
              revokeTarget.subjectUserId === identityCurrentUserId
            }
            onCancel={() => setRevokeTarget(null)}
            onConfirm={() => {
              onRevokeIdentity?.(revokeTarget);
              setRevokeTarget(null);
            }}
          >
            {googleWorkspace ? <p className="text-sm text-muted-foreground">{GOOGLE_CONTENT_DELETION_NOTICE}</p> : null}
          </RevokeGrantDialog>
        ) : null}
      </section>
    </Collapsible>
  );
}

export function connectionAddress(connection: ToolConnection): string {
  const config = connection.config ?? connection.transportConfig ?? {};
  const value = config.url ?? config.endpoint ?? config.remoteUrl;
  if (typeof value === "string" && value.trim().length > 0)
    return redactUrlSecrets(value);
  if (connection.transport === "local_stdio") return translateInstant("apps.detail.advanced.localCommand", { defaultValue: "Local command" });
  return translateInstant("Not set");
}

export { connectionTransportLabel };
