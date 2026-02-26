import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

type PluginModule = typeof import("./index.js");

let pluginModule: PluginModule;
let dataHomeDir: string;
let originalDataHome: string | undefined;

async function waitFor(
  fn: () => void,
  timeout = 1000,
  interval = 10,
) {
  const start = Date.now();
  while (true) {
    try {
      fn();
      return;
    } catch (error) {
      if (Date.now() - start > timeout) {
        throw error;
      }
      await new Promise(resolve => setTimeout(resolve, interval));
    }
  }
}

function createMockClient(options?: {
  createResult?: unknown;
  promptReject?: boolean;
}) {
  const sessionCreateCalls: unknown[] = [];
  const sessionPromptCalls: unknown[] = [];
  const appLogCalls: unknown[] = [];

  const createResult =
    options?.createResult ?? ({ data: { id: "session-123" } } as const);

  const client = {
    app: {
      log: (input: unknown) => {
        appLogCalls.push(input);
        return Promise.resolve();
      },
    },
    session: {
      create: (input: unknown) => {
        sessionCreateCalls.push(input);
        return Promise.resolve(createResult);
      },
      prompt: (input: unknown) => {
        sessionPromptCalls.push(input);
        if (options?.promptReject) {
          return Promise.reject(new Error("prompt failed"));
        }
        return Promise.resolve();
      },
    },
  };

  return { client, sessionCreateCalls, sessionPromptCalls, appLogCalls };
}

function createPluginInput(client: unknown) {
  return {
    client,
    project: {} as any,
    directory: "/tmp/project",
    worktree: "/tmp/project",
    serverUrl: new URL("http://localhost:3000"),
    $: {} as any,
  } as any;
}

beforeAll(async () => {
  originalDataHome = process.env.XDG_DATA_HOME;
  dataHomeDir = mkdtempSync(path.join(os.tmpdir(), "spawn-session-test-"));
  process.env.XDG_DATA_HOME = dataHomeDir;
  pluginModule = await import("./index.js");
});

afterAll(() => {
  if (originalDataHome === undefined) {
    delete process.env.XDG_DATA_HOME;
  } else {
    process.env.XDG_DATA_HOME = originalDataHome;
  }
  rmSync(dataHomeDir, { recursive: true, force: true });
});

describe("SpawnSessionPlugin exports", () => {
  it("exports the plugin function as default and named", () => {
    expect(typeof pluginModule.default).toBe("function");
    expect(typeof pluginModule.SpawnSessionPlugin).toBe("function");
  });
});

describe("spawn_session tool", () => {
  it("creates a session and starts it with defaults", async () => {
    const mock = createMockClient({
      createResult: { data: { id: "session-abc" } },
    });
    const hooks = await pluginModule.SpawnSessionPlugin(
      createPluginInput(mock.client),
    );
    const tool = hooks.tool?.spawn_session;
    if (!tool) throw new Error("spawn_session tool missing");

    const result = await tool.execute(
      { task: "Do the thing" },
      { directory: "/tmp/project", sessionID: "parent-1" } as any,
    );

    expect(result).toContain("Session spawned and started and working");
    expect(result).toContain("ID: session-abc");
    expect(result).toContain("Title: Do the thing");
    expect(result).toContain("Agent: plan");

    expect(mock.sessionCreateCalls).toHaveLength(1);
    expect(mock.sessionCreateCalls[0]).toEqual({
      body: { title: "Do the thing" },
      query: { directory: "/tmp/project" },
    });

    expect(mock.sessionPromptCalls).toHaveLength(1);
    expect(mock.sessionPromptCalls[0]).toEqual({
      path: { id: "session-abc" },
      body: {
        agent: "plan",
        noReply: false,
        parts: [{ type: "text", text: "Do the thing" }],
      },
    });
  });

  it("uses provided title, agent, context, and autostart false", async () => {
    const mock = createMockClient({
      createResult: { data: { id: "session-xyz" } },
    });
    const hooks = await pluginModule.SpawnSessionPlugin(
      createPluginInput(mock.client),
    );
    const tool = hooks.tool?.spawn_session;
    if (!tool) throw new Error("spawn_session tool missing");

    const result = await tool.execute(
      {
        task: "Do the work",
        title: "Custom Title",
        agent: "worker",
        autostart: false,
        context: "Important context",
      },
      { directory: "/tmp/project", sessionID: "parent-2" } as any,
    );

    expect(result).toContain("Session spawned and created with context loaded");
    expect(result).toContain("ID: session-xyz");
    expect(result).toContain("Title: Custom Title");
    expect(result).toContain("Agent: worker");

    expect(mock.sessionCreateCalls[0]).toEqual({
      body: { title: "Custom Title" },
      query: { directory: "/tmp/project" },
    });

    expect(mock.sessionPromptCalls[0]).toEqual({
      path: { id: "session-xyz" },
      body: {
        agent: "worker",
        noReply: true,
        parts: [
          {
            type: "text",
            text: "<context>\nImportant context\n</context>\n\nDo the work",
          },
        ],
      },
    });
  });

  it("returns an error when session creation fails with error", async () => {
    const mock = createMockClient({
      createResult: { error: { code: "bad" } },
    });
    const hooks = await pluginModule.SpawnSessionPlugin(
      createPluginInput(mock.client),
    );
    const tool = hooks.tool?.spawn_session;
    if (!tool) throw new Error("spawn_session tool missing");

    const result = await tool.execute(
      { task: "Do the thing" },
      { directory: "/tmp/project", sessionID: "parent-3" } as any,
    );

    expect(result).toContain("Error: Failed to create session.");
    expect(result).toContain("bad");
  });

  it("returns an error when session creation returns no id", async () => {
    const mock = createMockClient({
      createResult: { data: {} },
    });
    const hooks = await pluginModule.SpawnSessionPlugin(
      createPluginInput(mock.client),
    );
    const tool = hooks.tool?.spawn_session;
    if (!tool) throw new Error("spawn_session tool missing");

    const result = await tool.execute(
      { task: "Do the thing" },
      { directory: "/tmp/project", sessionID: "parent-4" } as any,
    );

    expect(result).toContain("Error: Failed to create session.");
    expect(result).toContain("Server response");
  });

  it("logs prompt failure without throwing", async () => {
    const mock = createMockClient({
      createResult: { data: { id: "session-log" } },
      promptReject: true,
    });
    const hooks = await pluginModule.SpawnSessionPlugin(
      createPluginInput(mock.client),
    );
    const tool = hooks.tool?.spawn_session;
    if (!tool) throw new Error("spawn_session tool missing");

    const result = await tool.execute(
      { task: "Do the thing" },
      { directory: "/tmp/project", sessionID: "parent-5" } as any,
    );

    expect(result).toContain("Session spawned and started and working");
    await waitFor(() => {
      expect(mock.appLogCalls.length).toBeGreaterThanOrEqual(2);
    });
  });
});
