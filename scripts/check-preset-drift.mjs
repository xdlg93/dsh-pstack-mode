#!/usr/bin/env node
/**
 * Compare this bundle's pstack preset against the DSH release it runs on.
 *
 * The preset's plugin list is a copy of the shipped `standard` preset, because
 * DSH presets cannot extend one another. A copy goes stale silently: a renamed
 * plugin makes its row fail to import, which fails the whole preset mount, and
 * an added plugin just never reaches this mode. Both are invisible until a user
 * opens a new session, so this check turns each one into a build failure.
 *
 * Usage: node scripts/check-preset-drift.mjs [--dsh <checkout> | --standard <file>]
 *
 * `--standard` names the shipped preset file directly, which is what CI has
 * after installing a published release; `--dsh` reads it out of a checkout.
 *
 * Exit codes: 0 clean, 1 drift found, 2 the comparison could not run.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PRESET = join(HERE, '..', 'presets', 'pstack.patch.yml')

/**
 * Rows this bundle changes on purpose. Each one is a claim about the preset,
 * so adding an entry here is the reviewed way to diverge from `standard`.
 */
const INTENDED = {
  persona: 'pstack routing rules replace the standard persona',
  'skill-filesystem': 'providerName plus the bundle\'s own skills root',
  'tool-fs': 'applyPatch: false',
}

/**
 * Read one preset's plugin rows out of a patch file without evaluating `!!js`.
 *
 * Only the first `plugins:` list is read: that is where a preset keeps its
 * composition. Rows are keyed by their slash-joined id path, so a group's
 * children compare as `planning/plan-mode`.
 * @param path - absolute patch file path.
 * @returns rows keyed by id path, each with its module name and config keys.
 */
function readRows(path) {
  const lines = readFileSync(path, 'utf8').split('\n')
  const start = lines.findIndex(line => /^\s+plugins:\s*$/.test(line))
  if (start === -1) throw new Error('no plugins list found')
  const baseIndent = lines[start].length - lines[start].trimStart().length
  const rows = new Map()
  const stack = []
  let current

  for (const line of lines.slice(start + 1)) {
    if (line.trim() !== '' && line.length - line.trimStart().length <= baseIndent) break
    const id = /^\s*- id:\s*(\S+)\s*$/.exec(line)
    if (id) {
      const indent = line.length - line.trimStart().length
      while (stack.length > 0 && stack.at(-1).indent >= indent) stack.pop()
      current = { path: [...stack.map(s => s.id), id[1]].join('/'), keys: new Set(), indent }
      rows.set(current.path, current)
      stack.push(current)
      continue
    }
    if (current === undefined) continue
    const name = /^\s*name:\s*'([^']+)'\s*$/.exec(line)
    if (name) { current.name = name[1]; continue }
    const key = /^\s{2,}([A-Za-z][\w-]*):/.exec(line)
    if (key) current.keys.add(key[1])
  }
  return rows
}

const argv = process.argv.slice(2)
const argOf = name => {
  const index = argv.indexOf(name)
  return index === -1 ? undefined : argv[index + 1]
}
const explicit = argOf('--standard')
const checkout = argOf('--dsh') ?? process.env.DSH_CHECKOUT
if (explicit === undefined && checkout === undefined) {
  process.stderr.write('check-preset-drift: pass --standard <file>, --dsh <checkout>, or set DSH_CHECKOUT\n')
  process.exit(2)
}

const standardPath = explicit === undefined
  ? resolve(checkout, 'packages/bundle/web-app/presets/standard.patch.yml')
  : resolve(explicit)
let standard
try {
  standard = readRows(standardPath)
} catch (error) {
  process.stderr.write(`check-preset-drift: cannot read ${standardPath}: ${error.message}\n`)
  process.exit(2)
}
const ours = readRows(PRESET)

const problems = []
for (const [path, row] of ours) {
  const shipped = standard.get(path)
  if (shipped === undefined) {
    problems.push(`${path}: not in the shipped standard preset (stale row, or a local addition)`)
    continue
  }
  if (shipped.name !== row.name) {
    problems.push(`${path}: name is ${row.name}, standard uses ${shipped.name}`)
  }
}
for (const [path, row] of standard) {
  if (ours.has(path)) continue
  if (INTENDED[path] !== undefined) continue
  problems.push(`${path}: in the shipped standard preset (${row.name}) but missing here`)
}
for (const path of Object.keys(INTENDED)) {
  if (!ours.has(path)) problems.push(`${path}: listed as an intended difference but absent from the preset`)
}

if (problems.length === 0) {
  process.stdout.write(`check-preset-drift: ${ours.size} rows match ${standardPath}\n`)
  for (const [path, why] of Object.entries(INTENDED)) process.stdout.write(`  intended difference: ${path} (${why})\n`)
  process.exit(0)
}
process.stderr.write(`check-preset-drift: ${problems.length} problem(s) against ${standardPath}\n`)
for (const problem of problems) process.stderr.write(`  ${problem}\n`)
process.exit(1)
