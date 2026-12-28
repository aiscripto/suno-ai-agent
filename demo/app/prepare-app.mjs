// Builds a US-market copy of the app in demo/.work/app so the recording never
// touches the real source tree, tenants.json or database.
import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../..')
const out  = path.resolve(here, '../.work/app')

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const entry of ['src', 'public', 'package.json', 'next.config.ts', 'postcss.config.js', 'tailwind.config.ts', 'tsconfig.json', 'next-env.d.ts']) {
  cpSync(path.join(repo, entry), path.join(out, entry), { recursive: true })
}
symlinkSync(path.join(repo, 'node_modules'), path.join(out, 'node_modules'))

/** Replace text in a copied file; fail loudly if the source has moved on. */
function patch(file, pairs) {
  const target = path.join(out, file)
  let text = readFileSync(target, 'utf8')
  for (const [from, to] of pairs) {
    if (!text.includes(from)) throw new Error(`${file}: "${from}" not found, update prepare-app.mjs`)
    text = text.replaceAll(from, to)
  }
  writeFileSync(target, text)
}

// ── Demo tenants (fictional US businesses) ────────────────────────────────────
const tenantsFile = path.join(out, 'src/data/tenants.json')
const base = JSON.parse(readFileSync(tenantsFile, 'utf8')).find((t) => t.id === 'outlet-reviews')
const demoTenants = JSON.parse(readFileSync(path.join(here, 'demo-tenants.json'), 'utf8'))
writeFileSync(tenantsFile, JSON.stringify(demoTenants.map((t) => ({
  ...base, apiKeys: [], token: `demo-${t.id}`, allowedDomains: [], ...t,
})), null, 2))

// ── US formats and wording ────────────────────────────────────────────────────
cpSync(path.join(here, 'us-locations.ts'), path.join(out, 'src/data/pakistan-locations.ts'))
patch('src/app/dashboard/dashboard-client.tsx', [
  ["'en-GB'", "'en-US'"], ['hour12: false', 'hour12: true'], ["year: '2-digit'", "year: 'numeric'"],
  ['Province / State', 'State'], ['— Select province —', '— Select state —'],
])
patch('src/components/dashboard/reports/PeriodTrendChart.tsx', [["'en-GB'", "'en-US'"]])
patch('src/components/dashboard/reports/IssueHeatMap.tsx',     [["'en-GB'", "'en-US'"]])
patch('src/components/dashboard/reports/ReportFilters.tsx',    [['label="Province"', 'label="State"'], ['"All Provinces"', '"All States"']])

execFileSync('npx', ['next', 'build'], { cwd: out, stdio: 'inherit', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } })
