---
name: setup-pstack
description: Configure which models pstack uses per role and at what reasoning budget. Detects your available models and settles a role-to-model table that each subagent call applies. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's model choices.
---

# Setup pstack

DSH has no always-applied rule file and no per-role model configuration. Model choice happens on the call: `subagent`, `subagent_fork`, and `workflow` take `provider`, `model`, and `reasoning_effort`, and omitting all three inherits the parent session's model. So this skill settles a role-to-model table with the user, and later runs apply it by naming a model on the calls whose role the table names.

## Steps

### 1. Detect available models

Call `list_subagent_models` with no arguments to list the authorized providers. Pass a `provider` to list its models, and a `provider` plus a `model` to list that model's reasoning efforts. That is the dependable source. If you cannot detect any, ask the user which providers and models they have access to. Never name a model or an effort you have not confirmed there. Inheriting the parent model is always valid even though it is not a listed model.

### 2. Load current state

There is no stored rule to read. If this chat already settled a table, treat its budget and role values as the current choices. Otherwise start from the defaults in step 5. A line whose role is not in step 5, such as `hardest tasks`, `architect runners`, `reflect tooling`, or `why investigators`, is from a retired role. Drop it.

### 3. Budget, map, and confirm

**(a) Ask for a budget.** Prefer `ask_user_question` over free text. Offer these three options with these exact labels, and name the current budget when this chat has one. With no table, say that `large` matches the skill defaults.

- `large — the top effort`
- `medium — one effort step down`
- `small — two effort steps down`

**(b) Apply it.** Build the working table from the skill defaults, and on a re-run keep any role you changed by family, list, or alias (`inherit`). Families are the ones Phase A of the **arena** skill defines. Each role has a target effort, which is its default's effort moved by the budget. `large` keeps it, `medium` lowers it one step, and `small` lowers it two, on the effort ladder step 1 printed, highest first. No role runs above the top effort, and a target at the bottom of the ladder stays there. Most defaults are at the top effort. Set the effort of every model in the role, panel entries included, to the role's target. If the result is not a detected model, use the same family's detected model with the highest effort at or below the target, else mark the role as needing a choice. An `inherit` value does not change. A model that advertises no reasoning efforts runs at whatever the host accepts for it.

**(c) Show the roles and confirm.** Show every role with its model, marking any model not in the detected set as needing a choice. Also list each line step 2 dropped. Ask whether to accept as-is or change specific roles, offering the detected models at the top effort or below plus `inherit` (this role runs on the parent session model, which is how users who leave model choice to the host stay there) as the options. Prefer `ask_user_question` over free text. For panel roles (arena runners, interrogate reviewers) the value is a list, and one subagent runs per entry, alias entries included, so the list length sets the count. `arena cross-judge pool` is also a list, but Arena runs one judge. It tries only values from a vendor other than the parent's, in list order, so order it by preference. Two models from one vendor are one vendor. An `inherit` value never judges. `swarm workers` is the default model for every worker unless a race or comparison assigns another model per arm.

### 4. Validate

Every model named in the table must be in the detected set and at the top effort or below. `inherit` always passes. If a chosen model is not available, stop and ask again.

### 5. Record the table

There is no file to write, and nothing applies the table automatically. Post it in the reply, and when the run has a task tree, put it there with `timeline_tasks` so later calls in this session can read it back. Say plainly that a new session starts from the skill defaults again, and that re-running this skill is how the user changes the table. Shape:

```
# pstack model configuration. One line per role. Delete a line to fall back to the skill default.
# `inherit` as a value: the role runs on the parent session model (omit provider, model, and reasoning_effort).
# budget: large (top effort)
feature, refactoring: <provider>/<model> @ <effort>
bug-fix: <provider>/<model> @ <effort>
perf-issue: <provider>/<model> @ <effort>
hillclimb: <provider>/<model> @ <effort>
judgment and prose: <provider>/<model> @ <effort>
arena runners: <provider>/<model> @ <effort>, <provider>/<model> @ <effort>, <provider>/<model> @ <effort>
arena cross-judge pool: <provider>/<model> @ <effort>, <provider>/<model> @ <effort>
swarm workers: <provider>/<model> @ <effort>
interrogate reviewers: <provider>/<model> @ <effort>, <provider>/<model> @ <effort>, <provider>/<model> @ <effort>
```

The panel roles show one seat per configured family. Fill in the families step 1 found, and drop a seat when a family is missing.

### 6. Confirm

Tell the user the table is settled and that it applies to the calls that name it. Re-running this skill updates it.

### 7. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a `verify-*` skill, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill." On yes, load the `create-verification-skill` skill with the `skill` tool. On no, move on without pushing.

### 8. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill (a project skill that runs a model checker, a proof, or another verifier against the code). If not, offer once: "want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with /create-formal-verification-skill." On yes, load the `create-formal-verification-skill` skill with the `skill` tool. On no, move on without pushing.
