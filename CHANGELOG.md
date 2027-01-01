# Changelog

## 0.2.8

- Accept DSH 0.2.1-rc.1: widen `engines.dsh` to `>=0.2.1-rc.1 <0.5.0`.
- Make the `tool-document` row conditional. `@deepseek-ai/dsh-tool-document` first appears in 0.2.3-alpha.3, and on 0.2.1-rc.1 a declared row for a missing package fails the whole preset mount. The row is now disabled unless the package resolves, so the preset mounts on 0.2.1-rc.1 and keeps the document tool on later releases.
- Set `modelSelectionSettings: true` on the `tool-subagent` row alongside `modelSelection` / `modelDiscovery`. 0.2.1 names that setting differently; each version ignores the other's keys, so subagent model selection works on both.
- Adopt `progress-updates` and `dsh-tool-cua` from the newer DSH `standard` preset, which `0.4.1-alpha.1` added, and make both rows conditional the same way: `progress-updates` first appears in 0.4.0-alpha.1 and `dsh-tool-cua` in 0.4.1-alpha.1. Remove the stale omission entry for `progress-updates`, which is now published.
- Verified by mounting the preset against the published 0.2.1-rc.1 packages, against 0.4.0-rc.1 and against the published 0.4.1-alpha.1 packages.


## 0.2.7

- Relax `engines.dsh` to one range, `>=0.2.2-rc.5 <0.5.0`. The previous list of caret ranges had to grow with every DSH line, and a version outside it was refused by the compatibility check even when nothing in the preset had changed. The ceiling now sits at 0.5.0, so 0.3.x and 0.4.x pass without another edit here.
- Verified with semver 7.8.5 under `includePrerelease: true`, the mode DSH's own check uses: 0.2.2-rc.5 through 0.4.9 satisfy the range, 0.5.0 and 0.6.0 do not. 0.5.0 prereleases also satisfy it, because they sort below 0.5.0; tighten the ceiling to `<0.5.0-0` if that line must be refused.
- The declaration is a threshold, not a per-release test. A version inside the range still needs the preset to mount; the `Preset drift` job remains the check that compares the plugin list against the DSH tree.

## 0.2.6

- Compare against both DSH worlds in CI, so the check can no longer report success while the preset fails to mount on the tree a developer runs. The job now installs the newest published release inside `engines.dsh` and also fetches `packages/bundle/web-app/presets/standard.patch.yml` from the `master` branch of `deepseek-ai/deepseek-harness` on GitHub, comparing against both. A failed fetch fails the job rather than silently falling back to the published comparison alone.
- Require every module this preset declares to be shipped by every compared base. A preset mount is all-or-nothing, so a row that only one world ships fails the mount in the other; this rule catches that without depending on the omission table being current.
- Add `--base <label>=<path>` for comparing a file fetched from somewhere a checkout cannot reach, which is how CI supplies the source-tree base.
- Report the new `partial` problem kind for a module only some compared bases ship.

## 0.2.5

- Mount on the DSH 0.3.0 source tree again. That tree removed `@deepseek-ai/dsh-workflow-ptc` and `@deepseek-ai/dsh-tool-workflow` and flattened the `delegation` group, so the preset's rows for them failed to import and the whole `pstack` preset stopped mounting. Both rows are gone, the three subagent rows sit at the top level, and the persona and seven skills no longer tell the model to call `workflow`.
- Rewrite the drift check. It now compares module names instead of id paths, so the shipped preset nesting rows in groups while this one does not is no longer reported as drift. Deliberate omissions live in an `OMISSIONS` table that names the DSH world each module is absent from, which lets the check report a stale omission once that world starts shipping it. `--standard` and `--dsh` are repeatable, so a single run can compare against a published release and the source tree together.
- Describe the two worlds in README and DETAIL: a preset can only declare the intersection of what the published release and the source tree ship, and the `Preset drift` workflow can only see the published one.
- Give the preset card a description that says what the mode does and how to start, in Chinese.

## 0.2.4

- Accept DSH 0.3.0-rc.1: widen `engines.dsh` so the bundle loads on the 0.3 line, and fix the `no-comments` skill path that still pointed at the pre-reinstall home directory.

## 0.2.3

- Fix the `Preset drift` workflow, which failed on its first run. Its version-resolution step called `require("semver")`, and the runner has no such module, so the job died before any comparison happened. The workflow now installs `semver@7` itself, and the resolve step was dry-run against the published `@deepseek-ai/dsh@0.2.3-alpha.3` package before release.

## 0.2.2

- Fix the preset for DSH 0.2.3-alpha.3, which renamed `@deepseek-ai/dsh-tool-office` to `@deepseek-ai/dsh-tool-document` and removed the old package. The stale row failed to import, so the whole `pstack` preset failed to mount and the preset menu stopped offering it.
- Add `scripts/check-preset-drift.mjs`, which compares this preset's rows against the shipped `standard` preset, including each row's module name, and fails on a renamed, removed, or added plugin that the preset has not adopted. Intended differences are declared in the script.
- Add the `Preset drift` workflow, which runs that check against the newest published DSH release inside `engines.dsh` on every push, every pull request, and once a day.

## 0.2.1

- Keep the default project and user skill roots in the preset's skill provider. A pstack session now sees the same local skills a standard session does, such as `~/.dsh/skills` entries, instead of only pstack's own 59 skills and `dsh-doc`. The provider keeps its own name, so the host provider's skills are not shadowed.

## 0.2.0

- Carry pstack's skills inside the mode. The preset mounts a skill provider named `pstack-mode` that reads this bundle's own `skills` directory, so a pstack session has `/poteto-mode`, `/swarm`, `/arena`, `/interrogate` and the 24 principles without a separate host-level skill bundle. The provider also reads the bundled `dsh-doc` skill, so the mode keeps the standard preset's documentation skill.
- Vendor pstack's 59 skills into `skills/`, copied from `dsh-pstack` `v0.1.1`, and ship no package dependencies. The `dsh-pstack` name on the npm registry belongs to another project with a different skill layout, and DSH profiles reject URL dependencies inside subdependencies, so neither a registry range nor a release tarball URL could reach the right files.
- Split the bundle into two patch files. `cordis.patch.yml` is now an empty host layer, because a preset row declared there shadows the host rows of the same id. The preset lives in `presets/pstack.patch.yml`.
- Keep the mode's provider out of the host provider's name and out of project and user skill roots (`includeDefaultRoots: false`), so installing `dsh-pstack` beside the mode never makes two registrations claim the same name.

## 0.1.0

- Add the `pstack` agent preset: a persona carrying pstack's routing rules, over the shipped standard tool set.
- Keep the skill catalog shared: the preset declares no skills, and reads them from the `dsh-pstack` bundle installed beside it.
- Ship the preset as a patch-only bundle, with no runtime code.
