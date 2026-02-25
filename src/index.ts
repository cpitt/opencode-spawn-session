import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { type Plugin, tool } from "@opencode-ai/plugin";

const DATA_HOME =
  process.env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share");
const STATE_DIR = path.join(DATA_HOME, "opencode");
const STATE_FILE = path.join(STATE_DIR, "spawn-session-state.json");

type LogLevel = "debug" | "info" | "warn" | "error";

interface SpawnedSession {
  id: string;
  title: string;
  agent: string;
  spawnedAt: string;
  parentSessionID: string;
  autostarted: boolean;
}

interface StateFile {
  sessions: SpawnedSession[];
}

async function loadState(): Promise<StateFile> {
  try {
    const raw = await fs.readFile(STATE_FILE, "utf8");
    return JSON.parse(raw) as StateFile;
  } catch {
    return { sessions: [] };
  }
}

async function saveSession(entry: SpawnedSession): Promise<void> {
  try {
    await fs.mkdir(STATE_DIR, { recursive: true });
    const state = await loadState();
    state.sessions.push(entry);
    await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Best-effort, don't throw
  }
}

function buildPromptText(task: string, context?: string): string {
  if (context) {
    return `<context>\n${context}\n</context>\n\n${task}`;
  }
  return task;
}

function generateTitle(task: string): string {
  const firstLine = task.split("\n")[0] || task;
  if (firstLine.length <= 60) return firstLine;
  return `${firstLine.slice(0, 57)}...`;
}

export const SpawnSessionPlugin: Plugin = async ({ client }) => {
  const log = (level: LogLevel, message: string) =>
    client.app
      .log({
        body: {
          service: "opencode-session-spawn",
          level,
          message,
        },
      })
      .catch(() => {});

  return {
    tool: {
      spawn_session: tool({
        description: `Spawn an independent top-level OpenCode session for a task.

The session appears in the user's session list where they can find and review it.
Use this to delegate substantial work that should run in its own session.

By default the session starts working immediately (autostart: true).
Set autostart to false to load context without starting work, letting the user kick it off.`,
        args: {
          task: tool.schema
            .string()
            .describe(
              "The task description and initial prompt for the new session",
            ),
          context: tool.schema
            .string()
            .optional()
            .describe(
              "Background context to include (project state, decisions, relevant info)",
            ),
          agent: tool.schema
            .string()
            .optional()
            .describe('Agent to use in the spawned session (default: "plan")'),
          autostart: tool.schema
            .boolean()
            .optional()
            .describe(
              "Start working immediately (default: true). Set false to only load context.",
            ),
          title: tool.schema
            .string()
            .optional()
            .describe("Session title. If omitted, auto-generated from the task."),
        },
        async execute(args, ctx) {
          const agent = args.agent || "plan";
          const autostart = args.autostart !== false;
          const title = args.title || generateTitle(args.task);
          const promptText = buildPromptText(args.task, args.context);

          const sessionResult = await client.session.create({
            body: { title },
            query: { directory: ctx.directory },
          });

          if (!sessionResult.data?.id) {
            if (sessionResult.error) {
              return `Error: Failed to create session. ${JSON.stringify(sessionResult.error)}`;
            }
            return `Error: Failed to create session. Server response: ${JSON.stringify(sessionResult)}`;
          }

          const sessionId = sessionResult.data.id;
          await log("info", `Created session ${sessionId}: "${title}"`);

          client.session
            .prompt({
              path: { id: sessionId },
              body: {
                agent,
                noReply: !autostart,
                parts: [{ type: "text", text: promptText }],
              },
            })
            .catch(async (err: Error) => {
              await log(
                "error",
                `Prompt failed for session ${sessionId}: ${err.message}`,
              );
            });

          await saveSession({
            id: sessionId,
            title,
            agent,
            spawnedAt: new Date().toISOString(),
            parentSessionID: ctx.sessionID,
            autostarted: autostart,
          });

          const status = autostart
            ? "started and working"
            : "created with context loaded";
          return `Session spawned and ${status}.\n\nID: ${sessionId}\nTitle: ${title}\nAgent: ${agent}\n\nThe user can find this session in their session list.`;
        },
      }),
    },
  };
};

export default SpawnSessionPlugin;
