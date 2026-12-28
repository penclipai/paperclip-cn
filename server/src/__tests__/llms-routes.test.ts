import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAgentService = vi.hoisted(() => ({
  getById: vi.fn(),
}));

const mockListServerAdapters = vi.hoisted(() => vi.fn());

vi.mock("../services/agents.js", () => ({
  agentService: () => mockAgentService,
}));

vi.mock("../adapters/index.js", () => ({
  listServerAdapters: mockListServerAdapters,
}));

function registerModuleMocks() {
  vi.doMock("../services/agents.js", () => ({
    agentService: () => mockAgentService,
  }));

  vi.doMock("../adapters/index.js", () => ({
    listServerAdapters: mockListServerAdapters,
  }));
}

async function createApp(actor: Record<string, unknown>) {
  const { llmRoutes } = await vi.importActual<typeof import("../routes/llms.js")>("../routes/llms.js");
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).actor = actor;
    next();
  });
  app.use("/api", llmRoutes({} as never));
  return app;
}

describe("llm routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.doUnmock("../routes/llms.js");
    registerModuleMocks();
    vi.clearAllMocks();
    mockListServerAdapters.mockReturnValue([
      { type: "codex_local", agentConfigurationDoc: "# codex_local agent configuration" },
    ]);
  });

  it("documents timer heartbeats as opt-in for new hires", async () => {
    const app = await createApp({
      type: "board",
      userId: "board-user",
      companyIds: ["company-1"],
      source: "local_implicit",
      isInstanceAdmin: true,
    });

    const res = await request(app).get("/api/llms/agent-configuration.txt");

    expect(res.status).toBe(200);
    expect(res.text).toContain("Use the paperclip-create-agent skill for end-to-end hiring");
    expect(res.text).toContain("desiredSkills");
    expect(res.text).toContain("sourceIssueId/sourceIssueIds");
    expect(res.text).toContain("Timer heartbeats are opt-in for new hires.");
    expect(res.text).toContain("Leave runtimeConfig.heartbeat.enabled false");
  });

  it("serves configuration docs supplied by installed external adapters", async () => {
    mockListServerAdapters.mockReturnValue([
      { type: "example_external", agentConfigurationDoc: "# External adapter configuration" },
    ]);
    const app = await createApp({
      type: "board",
      userId: "board-user",
      companyIds: ["company-1"],
      source: "local_implicit",
      isInstanceAdmin: true,
    });

    const indexRes = await request(app).get("/api/llms/agent-configuration.txt");
    expect(indexRes.status).toBe(200);
    expect(indexRes.text).toContain(
      "- example_external: /llms/agent-configuration/example_external.txt",
    );

    const res = await request(app).get("/api/llms/agent-configuration/example_external.txt");

    expect(res.status).toBe(200);
    expect(res.text).toBe("# External adapter configuration");
  });

  it("does not advertise or serve uninstalled external adapters", async () => {
    const app = await createApp({ type: "board", userId: "board-user" });
    const index = await request(app).get("/api/llms/agent-configuration.txt");
    expect(index.status).toBe(200);
    expect(index.text).not.toContain("hermes_gateway");
    const response = await request(app).get("/api/llms/agent-configuration/hermes_gateway.txt");
    expect(response.status).toBe(404);
    expect(response.text).toBe("Unknown adapter type: hermes_gateway");
  });

  it("documents paperclip_runner runtimeConfig.aiConnection modes, discovery, and readiness checks", async () => {
    const actualAdapters = await vi.importActual<typeof import("../adapters/index.js")>(
      "../adapters/index.js",
    );
    const runnerAdapter = actualAdapters
      .listServerAdapters()
      .find((entry) => entry.type === "paperclip_runner");
    expect(runnerAdapter).toBeDefined();
    mockListServerAdapters.mockReturnValue([runnerAdapter!]);

    const app = await createApp({
      type: "board",
      userId: "board-user",
      companyIds: ["company-1"],
      source: "local_implicit",
      isInstanceAdmin: true,
    });

    const res = await request(app).get("/api/llms/agent-configuration/paperclip_runner.txt");

    expect(res.status).toBe(200);
    expect(res.text).toContain("Adapter: paperclip_runner");
    expect(res.text).toContain("runtimeConfig.aiConnection");
    expect(res.text).toContain("shared");
    expect(res.text).toContain("connectionId");
    expect(res.text).toContain("grantId");
    expect(res.text).toContain("provider");
    expect(res.text).toContain("method");
    expect(res.text).toContain("responsible_user");
    expect(res.text).toContain("router");
    expect(res.text).toMatch(/never use.*router.*single saved connection/i);
    expect(res.text).toContain("GET /api/companies/{companyId}/ai-connections");
    expect(res.text).toContain("GET /api/companies/{companyId}/adapters/paperclip_runner/models");
    expect(res.text).toContain("opencode_local");
    expect(res.text).toContain("POST /api/companies/{companyId}/adapters/paperclip_runner/test-environment");
    expect(res.text).toContain("lifecycleState");
    expect(res.text).toContain("ready");
  });
});
