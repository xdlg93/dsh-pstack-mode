---
name: swarm
description: "Fan out N parallel workers, drain them, and return one report. Use for /swarm, 'swarm this', or parallel coverage, races, gauntlets, and exploration."
user-invocable: false
---

# Swarm

## Start

Create the task tree with `timeline_tree` and put one `timeline_tasks` entry per phase before launching anything.

1. Frame
2. Fan out
3. Aggregate
4. Report

## Phase A: Frame

1. State the done predicate and the artifact or report the swarm must return.
2. Choose the shape. Partition into slices, race N workers on identical briefs, or mix both. For a race or mixed shape, declare `first pass`, `rank all`, or `best-of` before spawning.
3. Pick the worker model per the Subagents section of the **poteto-mode** skill. Omit `provider`, `model`, and `reasoning_effort` and the workers inherit the parent model; pass `provider` and `model` on the call when a worker needs a specific model, and say why. If the host rejects a model or reasoning effort, fall back to the parent model and say so. For a model race, name each arm's model up front. Pick each subagent's reasoning level for the job, per the Subagents section of the **poteto-mode** skill.
4. Give each worker its own writable output when it writes. When workers verify or measure commits, each brief names the exact SHAs. A measurement brief also names the method (sample count, what one sample is, order). The worker records both in its result.

## Phase B: Fan out

Spawn all N workers in one message with the `subagent` tool and the step 3 model. At most 8 run at once; for a wider fan-out, run successive batches and collect each batch before starting the next. The `environment: "cloud"` and `environment: "local"` options are Cursor-only and DSH has no counterpart, so every worker runs in this session's own shell.

`cloud_base_branch` is Cursor-only and DSH has no counterpart. When a worker must start from a non-default pushed branch, have it check out that branch in its own worktree.

Every brief stands alone. Include the goal, scope, exact slice or race arm, how to verify, and what to report. Reports use `PASS`, `ISSUES`, or `BLOCKED` with evidence. A worker that can prove a defect reports `ISSUES` and lists every issue it can prove, not only the first.

If a worker drops out, proceed with N-1 and note it.

## Phase C: Aggregate

Read the terminal results. Drop a result that does not record the SHAs and method its brief names, and respawn that worker once. After a second miss, record a gap. A gap does not count as a pass. For coverage, every required slice needs a result. For a race, apply the selection rule declared up front. Use first pass, rank all, or best-of. Do not paste raw worker dumps.

## Phase D: Report

Return one consolidated in-chat report with a result table, issue one-liners, gaps or dropouts, and the race rule when used.
