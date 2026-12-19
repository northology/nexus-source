# Changelog

nexus follows semantic versioning.

## 1.4.8 (2026-12-11)

Harness compatibility update for Antigravity 1.5.29 and Claude Code 2.1.346 (no build-record format changes).

- **Antigravity hook `cwd`:** Resolve relative `run_command` paths from hook `cwd` first (falling back to
  `workspacePaths[0]`) for multi-root and subfolder sessions.
- **Antigravity fail-open docs & rule-size warning:** Document Antigravity 1.5.25+ fail-open hook behaviour, note
  subfolder `AGENTS.md` loading, and warn in `nexus docs generate` when a rule file exceeds 24,000 bytes.
- **Claude Code `Monitor` & foreground skills:** Guard `Monitor` commands alongside `Bash`/`PowerShell`, and set
  `background: false` on `/nexus:plan`, `/nexus:init`, and `/nexus:decommission`.

## 1.4.7 (2026-11-25)

Read-only vault audit against the repository (no build-record format changes).

- **`nexus docs audit`:** Compares vault notes against source commits, lists uncovered files/folders, checks open
  issues and scoped rules, and flags link or generated-file drift.
- **`/nexus:audit`:** Reviews each component (in parallel subagents where supported), double-checks high-impact
  findings, and writes an evidence-backed report and action list to `.scratch/audits/<date>-audit.md` without editing
  files.

## 1.4.6 (2026-11-25)

Outside-of-build vault maintenance and archival of phase handoff notes (no build-record format changes).

- **`/nexus:adhoc` and `nexus docs touched`:** Detect vault notes whose backing code changed outside a build, update
  those notes and monthly change logs, validate the vault, and show the diff (never commits automatically).
- **Archive phase handoffs on decommission:** Carry `.build/<build>/notes/`, `.scratch/`, and matching Superpowers run
  workspaces into `docs/superpowers/archive/<build>/_carried/` during decommission, and preserve execution workspaces
  after `nexus ledger import`.

## 1.4.5 (2026-11-21)

Antigravity and Codex polish plus upfront vault layout (no build-record format changes).

- **Vault folders at init:** `nexus init` seeds `.gitkeep` placeholders in each note class folder so agents place notes
  consistently from the first commit.
- **Antigravity & workspace plugins:** Unwrap prompt reminders into Antigravity system messages, guard
  `.agents/plugins/` and `.agents/plugins.json`, search workspace Superpowers copies first, and document workspace
  installs for isolated GUIs.
- **Harness-aware wording & checks:** Tailor skill text per harness, make `nexus doctor docs` harness-aware, enforce
  one open concept round per topic at a time, and register `northology/nexus` in `.claude/settings.json` during init.

## 1.4.4 (2026-11-17)

- **Preserve active task plan:** Approving a task-less document at a `plan`-step gate no longer replaces the phase's
  active implementation plan in the cockpit.
- **Superpowers 7.0.2:** Ignore line-wrapping differences in `nexus doctor superpowers` and support 7.0.2's
  builder-check wording.

## 1.4.3 (2026-11-10)

- **Branch-isolated phases:** Approving a finish gate closes the phase on its own branch instead of fast-forwarding
  `main`, preventing parallel worktree conflicts; `/nexus:decommission` now merges and lands the completed build on
  `main`.
- **Dark-theme dropdowns:** Fix light-on-white dropdown menus in the cockpit's dark theme.

## 1.4.2 (2026-11-09)

- **Explicit Retire / Keep controls:** Guardrail retirement rows use dedicated **Retire** / **Keep** buttons (`X`/`K`)
  so habitual accept keystrokes cannot retire a rule by mistake.
- **Full-width gate documents:** Attached specs, plans, and reports span the gate view with a right-hand table of
  contents at 1200px+.

## 1.4.1 (2026-11-03)

Remediation release with guardrail retirement and multi-harness hardening (1.4.0 records stay compatible).

- **Guardrail retirement:** Support `"retire": true` rows on guardrails gates to mark accepted guardrails `retired`
  while preserving audit history.
- **Multi-harness guard & caps:** Handle non-JSON Antigravity hook payloads safely, cover Codex `container.exec`,
  protect legacy `.agent/rules/` and `_agent*/rules/` paths, and warn when `AGENTS.md` exceeds Codex's 32 KiB limit.
- **Superpowers 7 & Repo view fixes:** Keep scope/spec gates active when Superpowers 7 skips questions, harden anchor
  validation, allow Repo review submission from card footers, and clean up test temp folders automatically.

## 1.4.0 (2026-11-02)

First multi-harness release adding Codex and Antigravity packages alongside Claude Code.

- **Three packages from one source:** `pnpm build` produces `dist/nexus/`, `dist/nexus-codex/`, and
  `dist/nexus-antigravity/` with harness-specific manifests, hooks, and skill rewrites.
- **Per-harness guard & vault generation:** Add Codex `apply_patch` / PowerShell and Antigravity hook adapters using
  explicit deny responses, protect Codex/Antigravity config paths, write Antigravity rules to `.agents/rules/` and
  Codex rules into `AGENTS.md`, and show harness-specific instruction files in the Repo view.
- **Superpowers 7.0.1:** Support per-anchor file paths for `references/fix-loop.md` and locate plugins per harness.

## 1.3.2 (2026-10-20)

- **Superpowers 7.0.0 support:** Add multi-version anchors (6.4.1 and 7.0.0) and integrate 7.0.0's builder-check
  questions into the spec gate.
- **Harness-neutral copy:** Replace Claude-specific phrasing across the cockpit, CLI, hooks, and docs with "the agent"
  and "the harness".

## 1.3.1 (2026-10-15)

- **Guard & CLI hardening:** Cover `docs/_meta/` and permanent governance files in the broken-guard fallback, keep
  finished build answers protected until decommission, reject unknown CLI flags, and validate build names.
- **Decommission & cockpit fixes:** Prevent decision overwrites on name collision, handle locked `.build/` folders
  gracefully after commit, lock gate inputs during submit, and stop prompting for `nexus ledger import` after import.

## 1.3.0 (2026-10-14)

- **Phases tab:** Track and display planned phases in `.build/<build>/phases.json`, auto-renumbering when phases split
  or drop.
- **Neutral Guidance copy:** Update Guidance pages and glossary to use "agent" and "harness" terminology, and fix anchor
  scrolling below diagrams.

## 1.2.0 (2026-10-14)

- **Build records (vault contract 3):** Save each build's final report as `docs/governance/builds/<build>.md`, add a
  Builds section to component hubs, and log only curated decisions of note into `docs/governance/decisions.json`.
- **Decommission-only governance writes:** Protect permanent governance files during builds, close fixed issues and
  supersede old decisions at decommission, and always present a decommission gate even with zero guardrails.

## 1.1.0 (2026-10-14)

- **Decommission & Reviews:** Add `/nexus:decommission <build>` to migrate finished builds into the `docs/` vault in
  one commit, plus Repo view reviews (`Keep` / `Adjust` / `Remove`) with per-row permits.
- **Guard & vault updates:** Close copy/glob/`cd` guard bypasses, add `report` class (vault contract 2) and
  `nexus docs upgrade`, and expand repo instruction inventory.

## 1.0.0 (2026-10-06)

First official release published as `nexus@nexus`: build cockpit, gates, Superpowers integration, concept rounds,
pre-write guard, and Guidance tab.

## 0.1.0 (2026-10-02 to 2026-10-06)

Initial trial builds (`claude --plugin-dir`): `.build/` phase workflow, approve/mark-list/concept-pick gates, live
light/dark cockpit, PreToolUse guard, and `nexus doctor` checks.
