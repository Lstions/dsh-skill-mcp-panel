/** Assert lib/client.js is exactly what src/client builds (requires esbuild devDependency). */
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const task = spawnSync(process.execPath, [join(here, '..', 'scripts', 'build-client.mjs'), '--check'], { stdio: 'inherit' })
process.exit(task.status === 0 ? 0 : 1)
