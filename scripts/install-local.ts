import { mkdir, copyFile } from "fs/promises"
import { dirname, join } from "path"
import { fileURLToPath } from "url"
import { $ } from "bun"

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..")
const pluginDir = join(rootDir, ".opencode", "plugins")
const sourcePath = join(rootDir, "dist", "index.js")
const destPath = join(pluginDir, "spawn-session.js")

console.log("Building plugin...")
await $`bun run build`.cwd(rootDir)

await mkdir(pluginDir, { recursive: true })
await copyFile(sourcePath, destPath)

console.log("Installed to .opencode/plugins/spawn-session.js")
console.log("Restart OpenCode to load the plugin.")
