import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const require = createRequire(import.meta.url)

// Prefer the project dependency. In a development environment without
// node_modules, allow the globally installed compiler for syntax-only tests.
let typescript
try {
  typescript = require('typescript')
} catch {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const root = execFileSync(npm, ['root', '-g'], { encoding: 'utf8' }).trim()
  typescript = require(join(root, 'typescript'))
}

export default typescript
