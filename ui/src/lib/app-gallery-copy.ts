import { translateInstant } from "@/i18n";

/**
 * Prosumer copy for the Apps surface (PAP-10856).
 *
 * The P1a gallery manifest carries developer-flavoured taglines and credential
 * labels (e.g. "Connect Zapier-hosted MCP actions", "Zapier MCP token"). Those
 * strings would fail the vocabulary gate from PAP-10827 — no "MCP", "server",
 * "profile", "policy", "gateway", or "transport" anywhere on this surface. So
 * the UI never renders the raw manifest copy directly: it looks up plain copy
 * here, and `sanitizeProsumerCopy` is a final backstop for any free-text we do
 * surface (app names, fallback taglines).
 */

/** Words that must never appear in prosumer-facing copy on the Apps surface. */
const BANNED_WORDS = [
  "mcp",
  "server",
  "profile",
  "policy",
  "gateway",
  "transport",
  "stdio",
  "endpoint",
];

const BANNED_RE = new RegExp(`\\b(${BANNED_WORDS.join("|")})s?\\b`, "gi");

/**
 * Strip banned vocabulary from a free-text string as a last-resort backstop.
 * Prefer curated copy below; this only protects against manifest text we can't
 * fully control (e.g. a newly added gallery app with no curated entry yet).
 */
export function sanitizeProsumerCopy(text: string): string {
  return text
    .replace(BANNED_RE, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,])/g, "$1")
    .trim();
}

export interface AppCopy {
  /** Two short lines for the gallery card (M2). */
  tagline: string;
  /** Single line for the connect step header (M3b). */
  short: string;
}

/**
 * Only these catalog-owned slugs may use the shared description templates.
 * The gallery also includes dynamic router entries, so matching a sentence
 * shape alone would overwrite third-party descriptions and lose meaning.
 */
const PROVIDER_HOSTED_MCP_SLUGS = new Set([
  "airtable", "asana", "beehiiv", "bitly", "box", "brex", "candid",
  "clickhouse", "cloudflare", "cloudinary", "coda", "egnyte", "embat",
  "hugging-face", "jira", "kernel", "local-falcon", "make", "manufact",
  "miro", "mixpanel", "netlify", "oreilly", "pagerduty", "planetscale",
  "postman", "razorpay", "resend", "sanity", "similarweb", "stripe",
  "ticket-tailor", "ticktick", "todoist", "webflow", "wix",
  "xero", "youcom",
]);

const PROVIDER_ACCOUNT_SLUGS = new Set(["google", "openai", "openrouter", "xai"]);

const STATIC_DESCRIPTION_KEYS: Record<string, string> = {
  "1password": "apps.gallery.appDescription.1password",
  agentmail: "apps.gallery.appDescription.agentmail",
  antigravity: "apps.gallery.appDescription.antigravity",
  anthropic: "apps.gallery.appDescription.anthropic",
  arcade: "apps.gallery.appDescription.arcade",
  aws: "apps.gallery.appDescription.aws",
  bedrock: "apps.gallery.appDescription.bedrock",
  braintrust: "apps.gallery.appDescription.braintrust",
  "browser-use-cloud": "apps.gallery.appDescription.browserUseCloud",
  cognee: "apps.gallery.appDescription.cognee",
  daytona: "apps.gallery.appDescription.daytona",
  fireflies: "apps.gallery.appDescription.fireflies",
  calendly: "apps.gallery.appDescription.calendly",
  "chat-completions-api": "apps.gallery.appDescription.chatCompletionsApi",
  composio: "apps.gallery.appDescription.composio",
  enterpret: "apps.gallery.appDescription.enterpret",
  exa: "apps.gallery.appDescription.exa",
  executor: "apps.gallery.appDescription.executor",
  firecrawl: "apps.gallery.appDescription.firecrawl",
  "github-code-review-bot": "apps.gallery.appDescription.githubCodeReviewBot",
  "github-copilot": "apps.gallery.appDescription.githubCopilot",
  "gsc-wizard": "apps.gallery.appDescription.gscWizard",
  local: "apps.gallery.appDescription.local",
  "messages-api": "apps.gallery.appDescription.messagesApi",
  "parallel-search": "apps.gallery.appDescription.parallelSearch",
  "responses-api": "apps.gallery.appDescription.responsesApi",
  sentry: "apps.gallery.appDescription.sentry",
  shopify: "apps.gallery.appDescription.shopify",
  supabase: "apps.gallery.appDescription.supabase",
  tavily: "apps.gallery.appDescription.tavily",
  "windsor-ai": "apps.gallery.appDescription.windsorAi",
};

/**
 * Curated prosumer copy keyed by gallery key. Taken from the M-series wires
 * (https://happy-grove-jzyc.here.now/). Apps without an entry fall back to a
 * generic, gate-safe line.
 */
const APP_COPY: Record<string, AppCopy> = {
  zapier: {
    tagline: "Reach 9,000+ apps your team already uses.",
    short: "Reach 9,000+ apps from your agents.",
  },
  github: {
    tagline: "Read code and pull requests, comment on issues.",
    short: "Read code and pull requests, comment on issues.",
  },
  slack: {
    tagline: "Send and read messages in your team's channels.",
    short: "Send and read messages in your channels.",
  },
  slackbot: {
    tagline: "Let people start and continue Paperclip work with an agent from Slack.",
    short: "Chat with an agent in Slack.",
  },
  "microsoft-teams-bot": {
    tagline: "Let people start and continue Paperclip work with an agent from Microsoft Teams.",
    short: "Chat with an agent in Microsoft Teams.",
  },
  notion: {
    tagline: "Read and update pages in your workspace.",
    short: "Read and update pages in your workspace.",
  },
  railway: {
    tagline: "Inspect services, read logs, and manage deployments.",
    short: "Connect Railway for deployments, logs, and container access.",
  },
  posthog: {
    tagline: "Explore product usage, errors, flags, and experiments.",
    short: "Sign in with PostHog. Project pinning and access controls are optional.",
  },
  ditto: {
    tagline: "Reuse approved product copy and follow your style guide.",
    short: "Sign in with Ditto. API keys are optional.",
  },
  circleback: {
    tagline: "Search meeting notes, transcripts, and action items.",
    short: "Sign in with Circleback. Meetings appear as cards in chat.",
  },
  gauge: {
    tagline: "Track your brand in AI answers and run content workflows.",
    short: "Sign in with Gauge and pick an organization. API keys are optional.",
  },
  neon: {
    tagline: "Manage Postgres projects, branches, and queries.",
    short: "Sign in with Neon. Project pinning and read-only mode are optional.",
  },
  superagent: {
    tagline: "Review security findings and run red-team checks.",
    short: "Connect with a Superagent API key. Billable and destructive tools stay under action policies.",
  },
  linear: {
    tagline: "Create, update and read tickets.",
    short: "Create, update and read tickets.",
  },
  "google-sheets": {
    tagline: "Read and update selected spreadsheets.",
    short: "Read spreadsheets or update the files you choose.",
  },
  gmail: {
    tagline: "Read mail and create drafts for your review.",
    short: "Read mail and create drafts for your review.",
  },
  "google-drive": {
    tagline: "Find, read, and create files in Drive.",
    short: "Find, read, and create files in Drive.",
  },
  "google-docs": {
    tagline: "Read and update documents.",
    short: "Read and update documents.",
  },
  "google-slides": {
    tagline: "Read and update presentations.",
    short: "Read and update presentations.",
  },
  "google-calendar": {
    tagline: "Review calendars and manage events.",
    short: "Review calendars and manage events.",
  },
  "google-chat": {
    tagline: "Read conversations and send messages.",
    short: "Read conversations and send messages.",
  },
  "google-people": {
    tagline: "Look up contacts and people in your directory.",
    short: "Look up contacts and people in your directory.",
  },
  "google-workspace-search": {
    tagline: "Search across your Google workspace.",
    short: "Search across your Google workspace.",
  },
  hubspot: {
    tagline: "Look up contacts and update deal stages.",
    short: "Look up contacts and update deal stages.",
  },
  intercom: {
    tagline: "Read and reply to customer conversations.",
    short: "Read and reply to customer conversations.",
  },
  figma: {
    tagline: "Read files and post comments on frames.",
    short: "Read files and post comments on frames.",
  },
  stripe: {
    tagline: "Read customers, invoices, and payouts.",
    short: "Read customers, invoices, and payouts.",
  },
  context7: {
    tagline: "Look up up-to-date docs for your libraries.",
    short: "Look up up-to-date docs for your libraries.",
  },
};

const GENERIC: AppCopy = {
  tagline: "Give your agents access to this app.",
  short: "Give your agents access to this app.",
};

/** Curated application copy is resolved at render time for the selected locale. */
export function appCopyFor(
  key: string,
  fallbackTagline?: string | null,
): AppCopy {
  const curated = APP_COPY[key];
  if (curated) return {
    tagline: translateInstant(curated.tagline),
    short: translateInstant(curated.short),
  };
  const staticDescriptionKey = STATIC_DESCRIPTION_KEYS[key];
  if (staticDescriptionKey) {
    const tagline = fallbackTagline
      ? translateInstant(staticDescriptionKey, { defaultValue: fallbackTagline })
      : translateInstant(staticDescriptionKey);
    return { tagline, short: tagline };
  }
  if (PROVIDER_HOSTED_MCP_SLUGS.has(key)) {
    const providerHosted = fallbackTagline?.match(/^Connect (.+)'s provider-hosted MCP server\.$/);
    if (providerHosted) {
      const tagline = translateInstant("apps.gallery.appDescription.providerHostedMcp", {
        appName: providerHosted[1],
      });
      return { tagline, short: tagline };
    }
  }
  if (PROVIDER_ACCOUNT_SLUGS.has(key)) {
    const accountProvider = fallbackTagline?.match(/^Connect (.+) accounts for your agents\.$/);
    if (accountProvider) {
      const tagline = translateInstant("apps.gallery.appDescription.providerAccounts", {
        appName: accountProvider[1],
      });
      return { tagline, short: tagline };
    }
  }
  if (fallbackTagline) {
    const cleaned = sanitizeProsumerCopy(fallbackTagline);
    if (cleaned) return { tagline: cleaned, short: cleaned };
  }
  return {
    tagline: translateInstant(GENERIC.tagline),
    short: translateInstant(GENERIC.short),
  };
}

/**
 * Label for a single credential field on the key-paste step (M3b). The raw
 * manifest label can contain banned vocab ("Zapier MCP token"), so for the
 * common single-field case we present "Your {App} key" per the wires; multi-
 * field apps fall back to a sanitized version of the manifest label.
 */
export function credentialFieldLabel(
  appName: string,
  rawLabel: string,
  fieldCount: number,
): string {
  if (/^Paste your\b/.test(rawLabel)) return sanitizeProsumerCopy(rawLabel);
  if (fieldCount <= 1) return translateInstant("apps.gallery.yourAppKey", { appName });
  const cleaned = sanitizeProsumerCopy(rawLabel);
  return cleaned || translateInstant("apps.gallery.yourAppKey", { appName });
}
