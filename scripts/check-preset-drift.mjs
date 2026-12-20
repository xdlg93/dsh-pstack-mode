#!/usr/bin/env node
/**
 * Compare this bundle's pstack preset against the shipped DSH `standard` preset.
 *
 * The preset's plugin list is a copy of `standard`, because DSH presets cannot
 * extend one another. A copy goes stale silently, and the two ways it goes
 * stale hurt differently:
 *
 * - A plugin we declare that the release no longer ships fails to import, and
 *   because a preset mount is all-or-nothing, the whole `pstack` preset stops
 *   mounting. The preset menu simply stops offering it.
 * - A plugin the release ships that we never adopted just means the mode lacks
 *   a tool. Nothing fails, nothing reports it.
 *
 * `engines.dsh` cannot catch either: a version range describes the runtime, not
 * the preset's contents.
 *
 * Rows are compared by module name, not by id path. The shipped preset nests
 * some rows in groups and this one does not, and that structural difference is
 * not drift: the same module under `delegation/tool-subagent` and at
 * `tool-subagent` imports the same package.
 *
 * A module may also be absent on purpose, when it exists in only one of the two
 * DSH worlds this bundle runs against: a published release and the source tree.
 * Each such omission is declared in {@link OMISSIONS} with the world it is
 * absent from, which lets the check notice when that world starts shipping it.
 *
 * Usage:
 *   node scripts/check-preset-drift.mjs --standard <file>      # published release
 *   node scripts/check-preset-drift.mjs --dsh <checkout>       # source tree
 *   node scripts/check-preset-drift.mjs --base master=<file>   # a fetched file
 *
 * Every flag is repeatable. `--standard` labels its base `published`, `--dsh`
 * labels it `master`, and `--base` takes the label explicitly, because those
 * labels are what {@link OMISSIONS} refers to.
 *
 * Exit codes: 0 clean, 1 drift found, 2 the comparison could not run.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PRESET = join(HERE, '..', 'presets', 'pstack.patch.yml')
const SHIPPED_PRESET = join('packages', 'bundle', 'web-app', 'presets', 'standard.patch.yml')

/**
 * Modules this bundle leaves out on purpose.
 *
 * `absentFrom` names the DSH world that does not ship the module. Declaring a
 * module there fails the preset mount, so the omission is the only safe choice
 * while the two worlds disagree. When that world starts shipping it, this check
 * reports `registry-stale`: the omission has outlived its reason and the module
 * should be adopted.
 */
const OMISSIONS = {
  '@deepseek-ai/dsh-workflow-ptc': {
    reason: 'removed from the DSH source tree after v0.3.0-rc.4, still shipped by the published release',
    absentFrom: 'master',
  },
  '@deepseek-ai/dsh-tool-workflow': {
    reason: 'removed from the DSH source tree after v0.3.0-rc.4, still shipped by the published release',
    absentFrom: 'master',
  },
  '@deepseek-ai/dsh-progress-updates': {
    reason: 'shipped by the DSH source tree but never published to npm',
    absentFrom: 'published',
  },
}

/**
 * Modules whose config this bundle changes on purpose. Values differ by design,
 * so the comparison ignores config; this table records the intent and fails
 * when a note outlives the module it describes.
 */
const CONFIG_DIFFERENCES = {
  '@deepseek-ai/dsh-persona': 'pstack routing rules replace the standard persona',
  '@deepseek-ai/dsh-skill-filesystem': 'providerName plus the bundle\'s own skills root',
  '@deepseek-ai/dsh-tool-fs': 'applyPatch: false',
}

/**
 * Read one preset's plugin rows out of a patch file without evaluating `!!js`.
 *
 * Only the first `plugins:` list is read: that is where a preset keeps its
 * composition. Group rows carry no module name and are skipped; the modules
 * inside them are collected like any other, which is what makes a grouped and a
 * flattened composition compare equal.
 * @param path - absolute patch file path.
 * @returns modules mapped to the ids that declare them, in file order.
 */
function readRows(path) {
  const lines = readFileSync(path, 'utf8').split('\n')
  const start = lines.findIndex(line => /^\s+plugins:\s*$/.test(line))
  if (start === -1) throw new Error('no plugins list found')
  const baseIndent = lines[start].length - lines[start].trimStart().length
  const rows = new Map()
  let pendingId

  for (const line of lines.slice(start + 1)) {
    if (line.trim() !== '' && line.length - line.trimStart().length <= baseIndent) break
    const id = /^\s*- id:\s*(\S+)\s*$/.exec(line)
    if (id) { pendingId = id[1]; continue }
    const name = /^\s*name:\s*'([^']+)'\s*$/.exec(line)
    if (!name) continue
    const module = name[1]
    // `cordis:group` and the like are carriers, not plugins.
    if (!module.startsWith('@deepseek-ai/')) continue
    const ids = rows.get(module) ?? []
    ids.push(pendingId ?? '(unnamed)')
    rows.set(module, ids)
    pendingId = undefined
  }
  return rows
}

/** Collect the labeled comparison bases from argv. */
function readBases(argv) {
  const bases = []
  for (let at = 0; at < argv.length; at += 1) {
    const arg = argv[at]
    if (arg === '--standard') {
      bases.push({ label: 'published', path: resolve(argv[++at] ?? '') })
    } else if (arg === '--dsh') {
      bases.push({ label: 'master', path: resolve(argv[++at] ?? '', SHIPPED_PRESET) })
    } else if (arg === '--base') {
      // `--base <label>=<path>`: the general form the other two are sugar for,
      // for a file fetched from somewhere a checkout cannot reach.
      const spec = argv[++at] ?? ''
      const split = spec.indexOf('=')
      if (split <= 0 || split === spec.length - 1) {
        process.stderr.write(`check-preset-drift: --base wants <label>=<path>, got ${JSON.stringify(spec)}\n`)
        process.exit(2)
      }
      bases.push({ label: spec.slice(0, split), path: resolve(spec.slice(split + 1)) })
    }
  }
  if (bases.length === 0 && process.env.DSH_CHECKOUT) {
    bases.push({ label: 'master', path: resolve(process.env.DSH_CHECKOUT, SHIPPED_PRESET) })
  }
  return bases
}

const bases = readBases(process.argv.slice(2))
if (bases.length === 0) {
  process.stderr.write('check-preset-drift: pass --standard <file>, --dsh <checkout>, or set DSH_CHECKOUT\n')
  process.exit(2)
}

let declared
const shipped = new Map()
try {
  declared = readRows(PRESET)
  for (const base of bases) {
    const rows = readRows(base.path)
    base.rows = rows
    for (const module of rows.keys()) {
      const labels = shipped.get(module) ?? new Set()
      labels.add(base.label)
      shipped.set(module, labels)
    }
  }
} catch (error) {
  process.stderr.write(`check-preset-drift: cannot read a preset: ${error.message}\n`)
  process.exit(2)
}

const problems = []
const labels = bases.map(base => base.label).join(', ')
const allLabels = new Set(bases.map(base => base.label))

// A module we declare must be shipped by EVERY base. A preset mount is
// all-or-nothing, so declaring one that a base lacks fails that whole base, and
// the check has to say so before a user finds out by opening a session.
for (const [module, ids] of declared) {
  const from = shipped.get(module)
  if (from === undefined) {
    problems.push({ kind: 'stale', module, detail: `declared by ${ids.join(', ')}, shipped by no base` })
    continue
  }
  const missing = [...allLabels].filter(label => !from.has(label))
  if (missing.length > 0) {
    problems.push({
      kind: 'partial',
      module,
      detail: `declared by ${ids.join(', ')}, shipped by ${[...from].join(', ')} but absent from ${missing.join(', ')}: the mount fails there`,
    })
  }
}

// A module a base ships that we never adopted and never registered.
for (const [module, from] of shipped) {
  if (declared.has(module) || OMISSIONS[module] !== undefined) continue
  problems.push({ kind: 'unadopted', module, detail: `shipped by ${[...from].join(', ')}, absent here` })
}

// A registered omission whose reason no longer holds.
for (const [module, entry] of Object.entries(OMISSIONS)) {
  if (declared.has(module)) {
    problems.push({ kind: 'registry-stale', module, detail: 'registered as an omission but declared here' })
    continue
  }
  const from = shipped.get(module)
  if (from === undefined) continue
  // The reason only holds while the world it names still lacks the module.
  if (from.has(entry.absentFrom)) {
    problems.push({
      kind: 'registry-stale',
      module,
      detail: `registered as absent from ${entry.absentFrom}, but shipped by ${[...from].join(', ')}: adopt it`,
    })
  }
}

// A config-difference note that outlived its module.
for (const module of Object.keys(CONFIG_DIFFERENCES)) {
  if (declared.has(module)) continue
  problems.push({ kind: 'note-stale', module, detail: 'config difference recorded but module absent here' })
}

if (problems.length > 0) {
  process.stderr.write(`check-preset-drift: ${problems.length} problem(s) against ${labels}\n`)
  for (const problem of problems) {
    process.stderr.write(`  [${problem.kind}] ${problem.module}: ${problem.detail}\n`)
  }
  process.exit(1)
}

process.stdout.write(`check-preset-drift: ${declared.size} modules match ${labels}\n`)
for (const base of bases) process.stdout.write(`  base ${base.label}: ${base.path} (${base.rows.size} modules)\n`)
for (const [module, entry] of Object.entries(OMISSIONS)) {
  process.stdout.write(`  omission: ${module} (absent from ${entry.absentFrom})\n`)
}
for (const [module, why] of Object.entries(CONFIG_DIFFERENCES)) {
  process.stdout.write(`  config difference: ${module} (${why})\n`)
}
process.exit(0)
