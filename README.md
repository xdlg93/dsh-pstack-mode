# dsh-pstack-mode

A `/poteto-mode` agent preset for [DeepSeek Harness](https://www.deepseek.com/en/harness/). Install it beside [dsh-pstack](https://github.com/xdlg93/dsh-pstack) and a session can start already in pstack's working style instead of waiting for you to type `/poteto-mode`.

## What it adds

- **A persona** that carries pstack's routing rules: restate the goal first, name the principle that changed a decision, route non-trivial work through the `poteto-mode` skill and its playbooks, delegate with `subagent` and file paths, verify against the real artifact.
- **The standard tool set** — bash, file tools, search, jobs, schedule, goal, plan mode, compaction, subagent and workflow delegation, ask-user, todo, web, office, present — so the mode is not a cut-down agent.
- **The skill catalog stays shared.** Skills come from the `dsh-pstack` bundle, which registers them at the host level. This bundle ships no skills of its own.

## Install

1. Install [dsh-pstack](https://github.com/xdlg93/dsh-pstack) first. Without it the mode works but has no pstack skills.
2. Add the market index `https://xdlg93.github.io/dsh-pstack/index.json` under **Plugins → Discover → Add index source**, then install **pstack mode**.
3. In a new session, pick **pstack** from the preset menu beside the model and reasoning controls.

Installing this bundle does not change an existing session. A session keeps the preset it started with, so open a new one.

## What the mode does not do

- It does not install skills. That is `dsh-pstack`'s job.
- It does not pin a model. Every skill in the set inherits the session model and passes `provider`/`model` only when a role needs one.
- It does not enable plan mode by default. `/plan` still works inside the mode.

## How it is built

`cordis.patch.yml` inserts one `@deepseek-ai/dsh-agent-preset` declaration with `id: pstack`. Its plugin list mirrors the shipped `standard` preset, with the persona replaced. No code ships: the bundle is a declaration plus a README.

Because the list is a copy, a future DSH release that adds a plugin to `standard` will not reach this preset until it is updated here. That is deliberate — a mode that silently grows new tools is not the mode you validated.

## Credit

pstack is Lauren Tan's work (MIT): https://github.com/cursor/plugins/tree/main/pstack. This bundle only declares a preset around the ported skills.

## License

MIT. See [LICENSE](LICENSE).
