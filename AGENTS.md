# OpenCode Notes

## Build and test

```bash
bun install          # install dependencies
bun run build        # bundle src/index.ts → dist/index.js (bun bundler, target: bun)
bun run typecheck    # tsc --noEmit
bun test             # run all tests
bun run install:local  # build + copy to .opencode/plugins/ for local testing
```

Always run `bun run typecheck` and `bun test` before considering a change complete.

## Key constraints

- **Runtime dependency-free.** The only dependency is the `@opencode-ai/plugin` peer dep provided by the OpenCode host. Do not add runtime dependencies.
- **Bun-only toolchain.** Build, test, and bundling all use Bun.
- **ES module output.** The package is `"type": "module"` and the build target is `--target bun`. Entry point is `dist/index.js`.
- **Single tool plugin.** The plugin exports exactly one tool (`spawn_session`). Keep the scope narrow.

## Design patterns

- **Fire-and-forget prompt delivery.** `client.session.prompt()` is called without awaiting the result. Errors are caught and logged via `client.app.log()` but never surface to the caller.
- **Default agent is `"plan"`.** When no agent is specified, spawned sessions use the `plan` agent.
- **Context wrapping.** When `context` is provided, it is wrapped in `<context>...</context>` XML tags and prepended to the task in the prompt.

## Testing conventions

- Tests use `bun:test` (`describe`, `it`, `expect`).
- Integration tests in `index.test.ts` use a mock client factory (`createMockClient`) that stubs `client.session` and `client.app` methods.
- Keep tests focused on observable behavior (return values, calls to the mock client), not internal implementation details.
