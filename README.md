# opencode-session-spawn

[![npm version](https://img.shields.io/npm/v/opencode-session-spawn)](https://www.npmjs.com/package/opencode-session-spawn)
[![license](https://img.shields.io/npm/l/opencode-session-spawn)](./LICENSE)

An [OpenCode](https://opencode.ai) plugin that lets agents spawn independent top-level sessions. Use it to delegate substantial work to a separate session that runs in parallel, keeping the current conversation focused.

## Features

- **Independent sessions** -- Spawned sessions appear in the user's session list as first-class entries
- **Autostart control** -- Sessions start working immediately by default, or can be created with context loaded for the user to kick off later
- **Context injection** -- Pass background context (project state, decisions, relevant info) into the new session
- **Agent selection** -- Choose which agent handles the spawned session (defaults to `plan`)
- **State tracking** -- Spawned session metadata is persisted locally for traceability

## Install

Add the plugin to your `opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-session-spawn"]
}
```

OpenCode handles installation automatically.

## How it works

1. **Creates a new session** with the given title and your current working directory.
2. **Sends the task** as the initial prompt (with optional context prepended). If autostart is enabled, the session begins working immediately.
3. **Tracks metadata** locally at `~/.local/share/opencode/spawn-session-state.json` (respects `$XDG_DATA_HOME`).

## Usage examples

**Delegate a task to a new session:**

> User: "Refactor the auth module to use JWT tokens. Do this in a new session."

```
spawn_session(
  task: "Refactor the authentication module to use JWT tokens instead of session cookies"
)
```

**Spawn a session with context and a specific agent:**

> User: "Spawn a new session to write integration tests for the payment API. The endpoints are in src/api/payments.ts and follow the pattern from orders.ts."

```
spawn_session(
  task: "Write integration tests for the new payment API endpoints",
  context: "The payment API is in src/api/payments.ts. It uses Stripe SDK v12 and follows the existing pattern in src/api/orders.ts.",
  agent: "build"
)
```

**Prepare a session without starting it:**

> User: "Set up a session for auditing input validation across all API endpoints, but don't start it yet."

```
spawn_session(
  task: "Audit all API endpoints for proper input validation",
  autostart: false,
  title: "Security audit: input validation"
)
```

## Tool: `spawn_session`

### Parameters

| Parameter   | Type      | Required | Default                                    | Description                                                    |
| ----------- | --------- | -------- | ------------------------------------------ | -------------------------------------------------------------- |
| `task`      | `string`  | Yes      | --                                         | The task description and initial prompt for the new session    |
| `context`   | `string`  | No       | --                                         | Background context to include (project state, decisions, etc.) |
| `agent`     | `string`  | No       | `"plan"`                                   | Agent to use in the spawned session                            |
| `autostart` | `boolean` | No       | `true`                                     | Start working immediately. Set `false` to only load context.   |
| `title`     | `string`  | No       | Auto-generated from first 60 chars of task | Session title shown in the session list                        |

### Return value

A confirmation string containing the session ID, title, agent, and status:

```
Session spawned and started and working.

ID: ses_abc123
Title: Refactor authentication module
Agent: plan

The user can find this session in their session list.
```

## Development

```bash
bun install          # install dependencies
bun run build        # bundle to dist/
bun run typecheck    # type-check without emitting
bun test             # run tests
```

### Local plugin testing

Build and install into the local `.opencode/plugins/` directory:

```bash
bun run install:local
```

Then restart OpenCode to load the plugin. This copies the built `dist/index.js` into `.opencode/plugins/spawn-session.js`.

## Contributing

Bug reports and pull requests are welcome on [GitHub](https://github.com/cpitt/opencode-session-spawn/issues).

## License

[MIT](./LICENSE)
