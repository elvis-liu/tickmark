---
name: cortana-prit
description: Use this skill whenever the user wants to take their current uncommitted changes (or unmerged commits on the current branch) and package them into a pull request — nothing more. It creates the change request through the host-declared forge command and stops; it never merges the change request, never deletes the branch, and never tears down a worktree. Trigger on phrases like "prit", "PR it", "create a PR for this", "open a PR", "ship this", "land this", or any signal that the user wants the work packaged into a PR they (or the platform) can then merge. Also trigger when the user explicitly types `/cortana-prit`. This skill is the create-PR step for both chain owners — platform chains and local feature chains — one wrapping PR per chain branch. When the host declares no forge command, stop before creating the request and report the missing forge binding. After a human merges the PR, run the host's branch / worktree cleanup workflow.
---

# prit — create a PR for it

This skill packages the current work into one pull request through the host-declared forge command and reports its URL. It stops there: **merging is a human decision**. When this skill runs in a Cortana platform worktree, the platform's verdict loop owns the merge and prit is never in that path; otherwise a human reviews and merges. **Cleanup is a separate step** (the host's branch / worktree cleanup workflow).

## Project configuration

This station needs: `<designs_dir>`, `<architecture_dir>`.

Resolve path placeholders before any file operation. Docs-side categories
(`<designs_dir>` / `<research_dir>` / `<adr_dir>` / `<architecture_dir>`)
resolve through the docs CLI: `python3 -m agent_runner.mechanisms.docs categories --json`
— a missing-module error is a deployment bug — surface it, never self-rescue.
Origins-side anchors (`<scenarios_dir>`, `<pool_dir>`) come from
`.cortana/origins.yaml` at the repo root. Full field semantics and failure
handling: see the `origin-analyze` skill's Project configuration section. If
a needed key is missing or its path does not exist, stop and ask the user —
never guess a default.

## Gate commands

This station's gate commands come from the host environment manifest,
`.cortana/environment.yaml` at the repo root — read it when a gate step is
reached. `gate.incremental` (incremental gate steps) and `gate.full` (full gate
steps) are independent: when only one is declared, only that gate runs.

- **Declared** — run the declared command string exactly, from the repo root.
- **Undeclared** — manifest missing, or the needed key absent / null / empty
  (including whitespace-only): skip that gate, continue the flow, and state in
  the station output that the host declares no `gate.incremental` / `gate.full`
  command so the gate did not run. Never pass silently, never guess a default,
  never fall back to a hardcoded command.
- **Broken manifest** — file present but unparseable or structurally invalid
  (not valid YAML, top level not a mapping, unknown top-level key, `language`
  missing, empty, or not a string, `gate` present and non-null but not a
  mapping or holding an unknown member or a non-string value):
  stop at the gate step and surface the broken manifest; never treat it as
  "not wired".

## Workflow

### 1. Analyze the changes

Run `git status` and `git diff HEAD` (and `git log --oneline -10` for recent commit style) to understand what's changing. First decide **where the PR content comes from**:

- **Uncommitted changes** (the default path): `git status` shows modifications or untracked files — analyze the working-tree diff.
- **Unmerged commits on the current branch**: the working tree is clean but the current branch is ahead of the target branch (`origin/<base>`, the host's default/target branch — resolve it from the host's declared base branch or `git symbolic-ref refs/remotes/origin/HEAD`) (`git log --oneline origin/<base>..HEAD` is non-empty). Those commits are the PR content — analyze them via `git log origin/<base>..HEAD` + `git diff origin/<base>...HEAD` instead of a working-tree diff. This is the chain-mode path — a chain branch already exists, its commits are already made, and the tree is clean; the PR lands the branch as-is, wrapping the whole chain as one reviewable unit.

**Chain-tail precondition — downstream stations complete.** When the content is a chain branch, confirm the scenario work is actually finished before opening the PR: if the chain carries a scenario doc or a standalone design doc, `cortana-scenario-finalize` must have already run in-chain — its products are visible on the branch (a `<architecture_dir>/changelog.md` entry crediting this chain; the origin item flipped `done` — `python3 -m agent_runner.mechanisms.origins show O-NNN` from the repo root answers it). If neither signal is present, **stop and surface**: the chain-tail order is finalize-before-prit, and prit is never a station-skipper — direct the user to the remaining stations (`cortana-scenario-test` / `cortana-scenario-finalize`) first. The cross-chain aggregation case (aggregate finalize deliberately deferred to main after the last chain lands) and an explicit user override (e.g. abandoning a chain mid-way) are the only legitimate prit-first paths, and both are the user's stated call — never the default suggestion. **Carve-out — doc-less chains.** A chain that carries neither a scenario doc nor a standalone design doc (for example a doc-less small-fix chain, which has no `cortana-scenario-finalize` station) has no scenario work to confirm: this precondition and its stop-and-surface check do not apply — land it directly through the unmerged-commits path above; there are no remaining stations to send it back to.

In either case, look at:

- **What kind of change** is this — feature, fix, refactor, docs, test, chore? The commit `type(scope): subject` and PR title both depend on this.
- **Recent commit messages** in the repo — commit style follows the host's actual convention: check the host's commit hooks / config / `git log` pattern. Conventional Commits (`type(scope): subject`) applies only when the host adopts it; match the host's style exactly.
- **Scope creep** — if the diff contains two unrelated changes, ask the user whether to split into two PRs before doing anything else. One PR per concern makes review and revert far easier.
- **Anything that should not be committed** — secrets (`.env`, credentials), large binaries, editor scratch files. Stop and warn the user before staging if you see any.
- **Whether this is a design-doc phase landing.** Scan the diff for any markdown file under **both** `<designs_dir>/` (the current design-doc root) and the frozen legacy design archive where a phase row flips from `- [ ]` to `- [x]` (or gains a `✅` marker + `完成` / `landed` suffix). If so, this PR came from `/cortana-phase-implement` and the **mandatory checklist** flow kicks in — note it for step 3. A chain-mode PR must scan the **entire** `origin/<base>..HEAD` range, not just the latest commit: find every phase this PR lands (phase rows flipped to complete anywhere in the range, plus phases already marked complete inside a brand-new design doc added by the PR), then aggregate the `Mandatory checklist:` sub-bullets of every one of them, grouped by design doc → phase. Any open `- [ ]` item in **any** phase is a blocker — that phase isn't actually done; surface to the user before continuing.

### 2. Create branch + commit (and run the PR-before full gate)

- **Gate policy: prit runs the full gate once, before the PR exists — for plain sessions and local feature chains.** When the chain is a platform chain whose tail declares a `land-gate` step (the platform's merge-verdict flow), the platform runs the full gate after the PR exists, so prit skips the local full gate there (running both doubles a long gate); when no such step is declared, prit owns the local full gate. Everything before prit (per-phase checks, mid-work runs) is incremental — the host's declared incremental gate (`gate.incremental`; see Gate commands). Pick the gate by CI availability:
  - chain branches get the chain-tail full gate below (local feature chains; when a platform chain tail owns a `land-gate` step, defer to it);
  - fresh branches (the uncommitted-work path): after committing and **before pushing** — when CI is active the remote PR run is the gate; when CI is disabled or the host declares no CI, run the host's declared full gate (`gate.full`; see Gate commands) from the repo root now: that local run is the hard gate, because the PR's hosted checks will never run. Never push an ungated branch.
- **If the content is unmerged commits already on this branch** (clean tree, ahead of `origin/<base>`): do nothing here — no new branch, no new commit. The branch and its commits are the deliverable. But first run the **chain-tail sync** (every chain owner) and, for plain / local chains, the **full gate** — in that order: **never run the full gate on the pre-sync HEAD**. Only the merged HEAD is the tree that lands; a green before the sync validates a state that will never be merged. Platform chain tails whose `land-gate` step owns the gate skip the local full gate here; otherwise continue below.
  1. `git fetch origin`, then `git merge origin/<base>` — resolve any conflicts yourself if they are mechanical (docs, import order), and stop-and-surface if a conflict needs a design decision. Absorbing the target branch's evolution here keeps the conflicts out of the forge's CONFLICTING state and in front of you instead.
  2. On the merged HEAD, pick the full gate by **CI availability** — state-driven, not era-driven (hosted CI minutes run out and reset monthly; never assume CI is up or down): query the host-declared forge/CI surface for whether a PR/push-triggered check workflow is active. When the host declares no forge command or CI is unavailable, stop before creating the PR and report the missing forge binding; when CI is active, the remote PR run is the full gate and push + create the PR; when CI is inactive, run the host's declared **full gate** (`gate.full`; see Gate commands) on the merged HEAD as the **hard gate**. This local run is then the only full gate the chain ever sees; hosted checks will not appear. Per-phase green lights during the chain were fast feedback only; this run validates the accumulated post-merge state.
     - **Platform chain tail whose `land-gate` step owns the merged-HEAD gate** → **skip the local full gate**: push the merge and create the PR; when the platform declares its verdict loop, that loop runs the gate and the deterministic merge step, otherwise a human merges. Do not run the full gate here.
     - **Where to run it**: run the declared command from the repo root; environment prefixes, container tuning, and test-service provisioning belong to the declared value or the host execution surface — never edit the declared command. If the gate fails on a missing host service (e.g. an unprovisioned test database), surface it — never push ungated.
  3. Push the merge (`git push`); then proceed to step 3.
- **If on the host's default branch** (`main`, `master`, or whatever the host uses): create a new branch. Name it after the change: `feat/<short-slug>`, `fix/<short-slug>`, `docs/<short-slug>`, `refactor/<short-slug>`, etc. Use kebab-case, keep it short.
- **If already on a feature branch**: stay there.
- **Stage specific files**, not `git add -A` / `git add .` — explicit paths avoid accidentally staging secrets or scratch files.
- **Commit message** must match the host's style. When the host adopts Conventional Commits: first line `type(scope?): subject` ≤ 72 chars, blank line, then a body explaining why. Add the attribution trailer the host's convention uses.
- **Do not use `--no-verify`** or any flag that skips pre-commit hooks. If a hook fails, read the failure, fix the underlying issue, and re-stage.

### 3. Push and draft the PR description

- `git push -u origin <branch>`
- **Read the host-declared PR template if the host declares one** (host docs / `.cortana/environment.yaml` / host conventions) — the PR body should follow the host's template structure (Summary / Test plan, etc.) when available.
- **Draft title + body in English.** The PR is the team-facing artifact; English is the default unless the user explicitly says otherwise. Title ≤ 70 chars. Body's Summary is 1–3 bullets on *what + why* (not a restatement of the diff). Test plan lists how the change was verified — check items that are true, add manual verification steps when the change has a UI or runtime component.
- **Do not stuff the body with padding.** If the template has placeholders like `<!-- ... -->`, drop them. Tight beats long.
- **If step 1 detected a design-doc phase landing, the PR body must include a `## Mandatory checklist` section.** This is the enforcement gate for the design ↔ phase-implement ↔ prit contract — it's what stops a phase from landing with an open commitment (a deferred item that was supposed to be picked up, a manual-verify promise, a blocking decision). Insert it between Summary and Test plan:
  ```markdown
  ## Mandatory checklist

  ### <designs_dir>/<YYYY.M>/<topic>.md

  - **P2** — no mandatory checklist items for this phase.
  - **P3**
    - [x] Resolve §10.2 (the pending decision) — done in `<path/to/file>`.
    - [x] Carry forward P4's deferred branch — `<path/to/module>` updated.

  ### <legacy-designs-root>/<YYYY.M>/<legacy-doc>.md

  - **P1**
    - [x] Manual verify: the acceptance step — verified locally 2026-06-30.
  ```
  Rules:
  - **Aggregate every phase this PR lands, grouped by design doc → phase** — including phases flipped in earlier chain commits, phases inside brand-new design docs the PR adds, and phases from more than one design doc. Checking only the last-landed phase defeats the gate's whole purpose.
  - Every item must be `[x]`. Any open `[ ]` in **any** phase is a blocker — **abort the PR** (do not create the change request), surface to the user, and let them decide whether to send the phase back to `/cortana-phase-implement` or accept the gap explicitly (in which case they, not you, edit the design doc to remove or rescope the item).
  - The items must match each landed phase's `Mandatory checklist:` sub-bullets in the design doc. Cross-check by reading the design-doc hunks in the diff / `origin/<base>..HEAD` range.
  - A phase with no `Mandatory checklist:` sub-bullets (early phases often don't) still gets its line under its doc, with `no mandatory checklist items for this phase` — presence of the grouping is what matters; the empty case is fine.
  - This check only fires when the PR actually lands a phase. PRs that aren't phase landings (standalone fixes, direct edits, design drafts with no phase flip) skip it entirely.

### 4. Show what's about to land, then keep going

Print the branch name, commit subject (one line), PR title, and the full PR body as a code block so the user can see what's being pushed as one piece. Then immediately proceed to step 5 — this skill opens the PR end-to-end without an approval pause.

### 5. Create the PR

Use the host-declared forge command (declared in `.cortana/environment.yaml` or the host's docs / conventions) to create the change request with the drafted title and body; capture the returned PR URL — you'll need it for the final report. If the host declares no forge command, **stop before creating the PR and report the missing forge binding** — do not guess a forge CLI and do not hardcode any forge command.

**Do not merge.** Never run any merge / branch-deletion command from this skill — never merge the change request, never call the platform's merge step. Merging is a human action; when a platform chain tail owns the verdict loop, the platform's deterministic merge step runs after its gate passes.

### 6. Report

Tell the user, in 1–3 sentences:

- The PR URL captured from the forge command.
- That it is **open and not merged** — they should review and merge it themselves (when a platform chain tail owns the verdict loop, the platform merges after the gate passes).
- That after merging they should run the host's branch / worktree cleanup workflow to sync the base branch and clean up the branch / worktree (unless the platform owns teardown, in which case the helper-free cleanup path does not apply).

Do not pad this with a restatement of what just happened.

## When NOT to use this skill

- **The user wants the work merged right now.** That is a separate, human decision; this skill stops at the PR. (When a platform chain tail owns the verdict loop, the platform's deterministic merge step merges after the gate passes — never the agent.)
- **The user wants a draft PR.** Use the host-declared forge command directly with its draft flag, when available.
- **The change is a hotfix that needs to bypass CI.** This skill runs the gate by design; a hotfix flow is different.
- **The user is mid-debugging and the changes are not yet in a finished state.** This skill is for *done* work.

## Common pitfalls

- **Don't stage secrets.** If you see `.env`, `*.pem`, `credentials.json`, or anything that looks like a token, stop and ask before staging.
- **Don't split work that shouldn't be split.** "One PR per concern" is the rule, but if the user's change is genuinely one thing (even if it touches many files), keep it as one PR.
- **Don't merge, don't delete branches, don't tear down worktrees.** Merging is the human's call (or, when a platform chain tail owns the verdict loop, the platform's deterministic merge step after the gate passes); the `cortana-prit` skill never calls any merge command. Teardown after a human merge belongs to the host's branch / worktree cleanup workflow (or, on a platform chain, to the platform's post-session hook).
- **Don't open a phase landing without the `## Mandatory checklist` section.** If the PR lands any design-doc phase (under `<designs_dir>/` or the frozen legacy design archive), the PR body must include the section with every phase's items ticked — **all** phases the PR lands, not just the latest one. This is the only automated gate stopping a phase from shipping with an open commitment (a deferred item, an unresolved decision, an unverified manual check). Skipping it recreates the silent-regression pattern the checklist convention exists to prevent.
- **Don't land a chain that still has stations to run.** Chain-mode prit is the tail of the chain, not a station skipper — if `cortana-scenario-finalize` hasn't run (no `<architecture_dir>/changelog.md` entry crediting this chain, the origin item still open), stop and send the work back to the remaining stations first. The cross-chain aggregation exception and an explicit user override are the only prit-first paths. A doc-less chain (neither a scenario doc nor a standalone design doc, no `cortana-scenario-finalize` station) is not a station skipper — this rule does not apply and it lands directly.
- **Don't treat worktree shape as anything.** Both chain owners arrive at the same create-PR path; worktree lifecycle (exit / teardown) is not prit's business any more — it lives in the host's branch / worktree cleanup workflow.
