#!/usr/bin/env node
// Fails when a server key (grading model, Supabase service_role) could reach the browser:
//  1. a 'use client' file imports the grading model or server modules, or reads ANTHROPIC_API_KEY;
//  2. any file or env file names a NEXT_PUBLIC_ variable for the model key or model;
//  3. lib/grading/model.ts or lib/supabase/admin.ts stops refusing to run in a browser;
//  4. a 'use client' file imports lib/supabase/admin, or app code outside it names the service_role key.
// Run: npm run check:server-only
import { fileURLToPath } from 'node:url'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SKIP = new Set(['node_modules', '.next', '.git', 'coverage'])
const SOURCE = /\.(ts|tsx|js|jsx|mjs)$/
const ENV_FILES = ['.env', '.env.local', '.env.example', '.env.development', '.env.production']
// Public by design: the Supabase anon key is meant for the browser (RLS guards the data).
const PUBLIC_OK = new Set(['NEXT_PUBLIC_SUPABASE_ANON_KEY'])
const SERVER_ONLY = /from\s+['"](@\/lib\/grading\/(model|server)|\.{1,2}\/[^'"]*grading\/(model|server))['"]|import\(\s*['"]@\/lib\/grading\/(model|server)['"]\s*\)/
const ADMIN_FILE = 'lib/supabase/admin.ts'
const ADMIN_IMPORT = /(from\s+|import\(\s*)['"][^'"]*supabase\/admin['"]/
const BAD_PUBLIC = /NEXT_PUBLIC_[A-Z0-9_]*(ANTHROPIC|CLAUDE|GRADER|MODEL|SECRET|API_KEY|_KEY)\b/g

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (SOURCE.test(name)) out.push(path)
  }
  return out
}

const problems = []
const self = relative(ROOT, fileURLToPath(import.meta.url))

for (const file of walk(ROOT)) {
  const rel = relative(ROOT, file)
  if (rel === self) continue
  const text = readFileSync(file, 'utf8')
  const isClient = /^\s*(['"])use client\1/m.test(text.slice(0, 200))
  if (isClient && SERVER_ONLY.test(text)) problems.push(`${rel}: a client component imports the grading model or server code`)
  if (isClient && text.includes('ANTHROPIC_API_KEY')) problems.push(`${rel}: a client component reads ANTHROPIC_API_KEY`)
  if (isClient && ADMIN_IMPORT.test(text)) problems.push(`${rel}: a client component imports the service_role client`)
  const posix = rel.replaceAll('\\', '/')
  if (posix !== ADMIN_FILE && !posix.startsWith('scripts/') && text.includes('SUPABASE_SERVICE_ROLE_KEY')) {
    problems.push(`${rel}: only ${ADMIN_FILE} may read SUPABASE_SERVICE_ROLE_KEY`)
  }
  for (const match of text.matchAll(BAD_PUBLIC)) {
    if (!PUBLIC_OK.has(match[0])) problems.push(`${rel}: ${match[0]} would be baked into the browser bundle`)
  }
}

for (const name of ENV_FILES) {
  const path = join(ROOT, name)
  if (!existsSync(path)) continue
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const key = line.split('=')[0].trim()
    if (key.startsWith('NEXT_PUBLIC_') && !PUBLIC_OK.has(key) && key.match(BAD_PUBLIC)) problems.push(`${name}: ${key} must not be public`)
  }
}

const model = readFileSync(join(ROOT, 'lib/grading/model.ts'), 'utf8')
if (!/typeof window !== 'undefined'/.test(model)) problems.push('lib/grading/model.ts: the browser guard is missing')
if (!/process\.env\.ANTHROPIC_API_KEY/.test(model)) problems.push('lib/grading/model.ts: the key is not read from ANTHROPIC_API_KEY')

const admin = readFileSync(join(ROOT, ADMIN_FILE), 'utf8')
if (!/typeof window !== 'undefined'/.test(admin)) problems.push(`${ADMIN_FILE}: the browser guard is missing`)

if (problems.length) {
  console.error('Server-only check failed:\n' + problems.map((p) => '  - ' + p).join('\n'))
  process.exit(1)
}
console.log('Server-only check passed: the grading and service_role keys are read only in server code.')
