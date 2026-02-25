# opencode-session-spawn

OpenCode plugin to spawn independent top-level sessions from any agent.

## Install

Add to your `opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-session-spawn"]
}
```

## Tool

### `spawn_session`

Arguments:

- `task` (string, required): initial prompt
- `context` (string, optional): background context
- `agent` (string, optional, default: `plan`)
- `autostart` (boolean, optional, default: `true`)
- `title` (string, optional): session title

## Development

```bash
bun install
bun run build
bun run typecheck
```

## Local plugin testing

```bash
bun run build
```

Copy `dist/index.js` into a test project's `.opencode/plugins/` directory and
restart OpenCode.
