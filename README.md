# dsh-pstack-mode

A `/poteto-mode` agent preset for [DeepSeek Harness](https://www.deepseek.com/en/harness/). A session can start already in pstack's working style instead of waiting for you to type `/poteto-mode`, and the mode brings pstack's skills with it.

## What it adds

- **A persona** that carries pstack's routing rules: restate the goal first, name the principle that changed a decision, route non-trivial work through the `poteto-mode` skill and its playbooks, delegate with `subagent` and file paths, verify against the real artifact.
- **The standard tool set** — bash, file tools, search, jobs, schedule, goal, plan mode, compaction, subagent delegation, ask-user, todo, web, office, present — so the mode is not a cut-down agent.
- **pstack's 59 skills, inside the mode.** The preset mounts its own skill provider (`pstack-mode`) that reads the `skills/` directory shipped in this bundle, so selecting **pstack** in the preset menu gives that session `/poteto-mode`, `/swarm`, `/arena`, `/interrogate` and the 24 principles without a second install. The same provider also carries the bundled `dsh-doc` skill, so the mode keeps the standard preset's documentation skill.

## Install

1. Add the market index `https://xdlg93.github.io/dsh-pstack/index.json` under **Plugins → Discover → Add index source**, then install **pstack mode**.
2. In a new session, pick **pstack** from the preset menu beside the model and reasoning controls.

Installing this bundle does not change an existing session. A session keeps the preset it started with, so open a new one.

## Compatibility

`engines.dsh` is one range, `>=0.2.1-rc.1 <0.5.0`: the 0.2.1 release candidate and the releases after it through 0.4.x are declared compatible, and 0.5 is not. A version range only answers "may this plugin load", not "does the preset mount", so the preset keeps its plugin list mountable on every line in the range:

- `tool-document`, `progress-updates` and `tool-cua` are each enabled only when their package resolves. `tool-document` first appears in 0.2.3-alpha.3, `progress-updates` in 0.4.0-alpha.1 and `dsh-tool-cua` in 0.4.1-alpha.1; on a release that has no such package, a row it cannot import would fail the whole preset mount.
- `tool-subagent` sets `modelSelection` and `modelDiscovery` for later releases and `modelSelectionSettings` for 0.2.1; each version ignores the other's keys.

On 0.2.1-rc.1 the mode lacks the tools that version does not have (`list_agents`, the workflow tools, the document tool, progress updates, cua) and has no `dsh-doc` skill. Everything that mode needs to start and route work is there.

## With and without dsh-pstack

This bundle has no package dependencies. The skills are vendored into `skills/`, copied from [dsh-pstack](https://github.com/xdlg93/dsh-pstack) at its `v0.1.1` tag. Nothing is fetched at install time, and the `dsh-pstack` name on the npm registry belongs to a different project (`github.com/l246804/dsh-pstack`) whose skill layout this preset cannot read, so the bundle never depends on that name.

Installing `dsh-pstack` on its own is optional and safe:

| Installed | pstack mode session | standard session |
| --- | --- | --- |
| mode only | 60 skills from the mode's own provider (59 pstack + `dsh-doc`) | the host's skills, no pstack skills |
| mode + dsh-pstack | the same 60, all owned by the mode's provider | 59 pstack skills from the host `dsh-pstack` provider |
| dsh-pstack only | preset not offered | 59 pstack skills |

The two providers have different names (`pstack-mode` against `dsh-pstack`) and never race for the same skill name, so a session gets exactly one copy of each skill.

A pstack session also keeps the default skill roots, so it sees the same project skills (`.dsh/skills`), user skills (`~/.dsh/skills`) and `~/.agents/skills` entries a standard session does. Its catalog is the standard catalog plus pstack's 59 skills.

To pick up a newer skill set, copy `skills/` from that `dsh-pstack` release over this bundle's `skills/` and bump this package's version.

## What the mode does not do

- It does not pin a model. Every skill in the set inherits the session model and passes `provider`/`model` only when a role needs one.
- It does not enable plan mode by default. `/plan` still works inside the mode.

## How it is built

Two patch files, because a preset row is an entry row:

- `cordis.patch.yml` is the bundle's host layer and holds nothing. A `dsh-agent-preset` row declared there would shadow the host rows of the same ids instead of mounting inside the preset.
- `presets/pstack.patch.yml` declares the preset (`id: pstack`). Its plugin list mirrors the shipped `standard` preset with the persona replaced, and its `skill-filesystem` row reads two roots: the `skills` directory of `@deepseek-ai/dsh-agent-preset` (for `dsh-doc`) and this bundle's own `skills` directory. Both paths resolve through `createRequire(baseUrl)` against the preset's own package, the same idiom the shipped presets use.

No runtime code ships: the bundle is a declaration, the vendored skills, and a README.

Because the list is a copy, a DSH release that changes `standard` does not reach this preset by itself. Two kinds of change matter, and they fail differently:

| DSH change | What happens here | How it surfaces |
| --- | --- | --- |
| a plugin is renamed or removed | the stale row fails to import, so the whole preset fails to mount | the preset menu stops offering **pstack** |
| a plugin is added | the mode silently keeps the older tool set | nothing; the mode just lacks a tool |

Neither is caught by `engines.dsh`, because a version range describes the runtime, not the preset's contents. So the repo ships a check that compares module names against the shipped `standard` preset:

```bash
node scripts/check-preset-drift.mjs --dsh /path/to/deepseek-harness         # the source tree
node scripts/check-preset-drift.mjs --standard /path/to/standard.patch.yml  # a published release
node scripts/check-preset-drift.mjs --base master=/path/to/standard.patch.yml
```

Every flag is repeatable, and passing more than one compares against all of them at once. `--standard` labels its base `published`, `--dsh` labels it `master`, and `--base` takes the label explicitly, which is how CI compares a downloaded file. Rows are matched by module name, not by id path, so the shipped preset nesting rows in groups and this one not nesting them is not reported as drift: the same package under `delegation/tool-subagent` and at `tool-subagent` imports the same thing.

A module this preset declares must be shipped by **every** compared base. A preset mount is all-or-nothing, so a row that only one world ships fails the mount in the other, which is the failure this check exists to catch. That rule does not depend on the omission table being up to date.

The two worlds can disagree, and a preset can only declare the intersection. DSH `0.3.0` dropped the `workflow` tools from the source tree while the published release still ships them, and `@deepseek-ai/dsh-progress-updates` exists only in the source tree. A module absent from one world fails the mount in that world, so each such omission is declared in the script's `OMISSIONS` table with the world it is absent from. That table is what makes the intersection reviewable, and it fails when its own reason expires: once the world named in `absentFrom` starts shipping the module, the check reports it as adoptable.

The script reports five kinds of problem:

| Kind | Meaning |
| --- | --- |
| `stale` | a module this preset declares that no compared release ships |
| `partial` | a module this preset declares that only some compared releases ship |
| `unadopted` | a module a compared release ships that this preset neither declares nor registers |
| `registry-stale` | an `OMISSIONS` entry whose reason no longer holds, or a registered module that is now declared |
| `note-stale` | a `CONFIG_DIFFERENCES` entry for a module this preset no longer declares |

Rows whose config this bundle changes on purpose are recorded in `CONFIG_DIFFERENCES`. Config values are not compared, because those differences are the point.

The `Preset drift` workflow compares against both worlds on every push, every pull request, and once a day:

- `published`: the newest published DSH release inside `engines.dsh`, installed from npm. This is what someone installing this bundle from the market runs.
- `master`: `packages/bundle/web-app/presets/standard.patch.yml` fetched from the `master` branch of `deepseek-ai/deepseek-harness` on GitHub, which is what a developer runs.

The source-tree fetch failing fails the job on purpose. Skipping that base would leave only the published comparison, and that was the false green that once reported success while the preset could not mount on the source tree.

Because the list is a copy, a future DSH release that adds a plugin to `standard` will not reach this preset until it is updated here. That is deliberate — a mode that silently grows new tools is not the mode you validated.

## Credit

pstack is Lauren Tan's work (MIT): https://github.com/cursor/plugins/tree/main/pstack. This bundle only declares a preset around the ported skills.

## License

MIT. See [LICENSE](LICENSE).
