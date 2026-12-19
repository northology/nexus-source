# nexus

An end-to-end project management suite, browser review cockpit, and self-maintaining knowledge graph for AI-assisted
repositories — built for Claude Code, Codex, and Antigravity.

## Why nexus

AI coding sessions lose continuity fast: architectural decisions disappear into chat scrollback, documentation goes
stale the week after shipping, and agents drift across standing rules or re-litigate settled design choices.

nexus closes that loop inside the repository itself:

- **Structured delivery instead of chat sprawl:** Multi-phase features run as tracked builds on isolated branches with
  a live browser cockpit (`Gate`, `Plan`, `Phases`, `Logs`, `Concepts`, `Documents`, `Repo`). You steer through
  explicit decision gates instead of auditing long prose threads.
- **A self-maintaining knowledge graph (`docs/`):** Finished builds automatically fold lasting rules, curated
  decisions, open issues, and build records into a typed Markdown/Obsidian vault. Component navigation hubs and
  harness-specific rule files regenerate from one source of truth, so every new agent session — and every human
  teammate — starts oriented instead of reverse-engineering the codebase.
- **Enforced guardrails & full auditability:** A pre-write guard protects standing rules and build records while a
  build is active, so agreements only change when you explicitly approve them. Every decision, guardrail, and record
  lives in plain Git-committed Markdown and JSON with zero external SaaS or telemetry.

## Development process and self-maintaining graph

Every piece of work follows one continuous lifecycle that keeps code, decisions, and navigation in sync:

1. **Bootstrap the graph (`/nexus:init`):** Run once per repo to define components, tags, and a typed `docs/` vault
   (with component hubs under `docs/dev/context/`, governance logs under `docs/governance/`, and optional Obsidian
   configuration).
2. **Plan and build in phases (`/nexus:plan <build>`):** Creates a phase branch and `.build/<build>/` workspace,
   launches the local cockpit (`http://localhost:4410`), and drives each phase through five browser gates:
   **Guardrails → Scope → Spec → Plan → Finish**. When design choices are clearer visually, the agent opens side-by-side
   **Concept** rounds in the cockpit. Any fresh session resumes seamlessly via `nexus phase status`.
3. **Roll knowledge into the repo (`/nexus:decommission <build>`):** Once a build's final phase closes, one reviewed
   gate promotes chosen guardrails into permanent repo rules, records decisions of note and open issues in
   `docs/governance/`, saves the build record, archives specs/plans/handoff notes, removes `.build/<build>/`, and lands
   the build on `main`.
4. **Keep the graph alive between builds (`/nexus:adhoc` and `/nexus:audit`):** Standalone fixes and updates don't
   rot the vault. `/nexus:adhoc` detects notes whose backing code changed and updates both the notes and monthly change
   logs. `/nexus:audit` runs a read-only pass comparing every note, active rule, and open issue against live code and
   writes an evidence-backed action report.

Whenever rules or notes change, `nexus docs generate` rebuilds component navigation hubs (`docs/dev/context/`) and
compiles standing rules into each harness's native format (`.claude/rules/nexus/`, `.agents/rules/`, or `AGENTS.md`) —
keeping repo navigation and agent instructions synchronized from one source.

## Skills and commands

Invoke skills as `/nexus:<skill>` in Claude Code and Antigravity, or `$nexus:<skill>` in Codex (`nexus` itself loads
automatically as background workflow context):

| Skill | When to use it |
|---|---|
| `/nexus:init` | Initialize the `docs/` vault, component hubs, and nexus config once per repo |
| `/nexus:plan <build> [phase]` | Start, resume, or add a phase to a tracked build through all five gates |
| `/nexus:decommission <build>` | Fold a finished build's lasting rules, decisions, issues, and report into `docs/` and land on `main` |
| `/nexus:adhoc` | Sync affected vault notes and change logs after standalone work outside a build |
| `/nexus:audit` | Read-only check of vault notes, open issues, and active rules against the live codebase |
| `/nexus:grill-me` | Stress-test a design, plan, or architecture decision before committing to it |

Common CLI commands (run by the agent or directly via `node <plugin>/bin/nexus.mjs <command>`):

| Command | Purpose |
|---|---|
| `nexus serve --open` | Start and open the local browser cockpit (`127.0.0.1:4410` or next free port) |
| `nexus builds` / `nexus phase status` | List active builds or inspect current gates and the next step to resume |
| `nexus plan` | Print the active phase's task plan and completion progress |
| `nexus governance list` | Inventory all active standing rules, accepted guardrails, and recorded governance items |
| `nexus review list` | List Repo-view reviews (audit/cleanup of repo rules, memory, and instruction files) |
| `nexus docs generate` | Rebuild component navigation hubs (`docs/dev/context/`) and harness rule files |
| `nexus docs check` | Validate vault note schemas, links, and generated-file freshness |
| `nexus docs touched` | List vault notes whose backing source paths changed since the last change entry |
| `nexus docs audit` | Generate a read-only inventory of note staleness, uncovered paths, open issues, and rule coverage |
| `nexus docs upgrade` | Upgrade an older repo vault schema in place (add-only) |
| `nexus check` | Validate every file in `.build/` against its JSON Schema |

Full command syntax, diagrams, and glossary live in the cockpit's **Guidance** tab (`reference/guide/`).

## Requirements

| Requirement | Notes |
|---|---|
| **Supported harness** | Claude Code (2.1.288+), Codex CLI, or Antigravity |
| **Node.js 20+** | Available as `node` on the harness `PATH` |
| **Git** | Each phase runs on its own branch with `.build/` committed |
| **[Superpowers](https://github.com/obra/superpowers)** | Handles brainstorming, specs, plans, and execution under `/nexus:plan` |

Built and tested primarily on Windows; macOS and Linux paths are supported. Obsidian is optional.

## Install

See [INSTALL.md](INSTALL.md) for complete setup across all harnesses, building from source, and workspace-scoped
installs.

**Claude Code (recommended per repo via project scope):**

```text
/plugin install superpowers@claude-plugins-official
/plugin marketplace add northology/nexus
/plugin install nexus@nexus
```

To install from a local source checkout instead of the public `northology/nexus` marketplace, run
`pnpm install && pnpm build`, copy `dist/*` into `plugins/` (see [INSTALL.md](INSTALL.md)), and add your local clone
path as the marketplace.

## Harnesses

One source builds three harness packages (`plugins/nexus/`, `plugins/nexus-codex/`, `plugins/nexus-antigravity/`). All
three share the same cockpit, gates, vault, and CLI; install steps, skill prefixes, and guard enforcement differ:

| Harness | Package | Skills | Guard enforcement |
|---|---|---|---|
| **Claude Code** | `plugins/nexus/` | `/nexus:<skill>` | Strongest. `PreToolUse` hook blocks writes if the guard fails during an active build. |
| **Codex** | `plugins/nexus-codex/` | `$nexus:<skill>` | Guardrail only (`PreToolUse` runs after trusting hooks in `/hooks`; fails open on error or timeout). |
| **Antigravity** | `plugins/nexus-antigravity/` | `/nexus:<skill>` | `PreToolUse` explicit deny (fails open on hook error/timeout); no automatic post-write docs check. |

Key harness notes:

- **Codex:** Trust nexus's three hooks in `/hooks` and set `multi_agent = true` under `[features]` in `config.toml`.
  Codex reads at most 32 KiB of `AGENTS.md`; `nexus docs generate` warns if your generated rules exceed that cap.
- **Antigravity:** Run `nexus docs check` manually after editing vault notes. One-shot `agy -p` runs terminate
  background tasks on exit, so start the cockpit in a separate terminal (`nexus serve`) when working that way.
- **Multi-harness repos:** Initialize with Claude Code first if you plan to use all three harnesses, then run
  `nexus init` from Codex or Antigravity to add its `AGENTS.md` block.

## Set up a repo

Run `/nexus:init` once from the repo root. Commit `.build/` with your work — nexus never pushes for you.

Optional `.nexus/config.json` (set up before starting a build, since the guard protects it while active):

```json
{
  "staticRules": ["CLAUDE.md", ".claude/rules/testing.md"],
  "protect": ["docs/decisions/**", "~/.config/tool/settings.json"]
}
```

- `staticRules`: standing rule files shown beside build guardrails in the cockpit.
- `protect`: extra repo-relative globs, `~/` paths, or absolute paths guarded during an active build.

## Health checks and troubleshooting

| Command | Purpose |
|---|---|
| `nexus doctor guard` | Confirms the guard bundle loads, the hook runs, and reports harness enforcement strength |
| `nexus doctor superpowers` | Verifies every Superpowers prompt anchor nexus relies on |
| `nexus doctor docs` | Verifies the docs-check bundle and vault registry |
| `nexus check` | Validates every build file against its JSON Schema |

| Symptom | Fix |
|---|---|
| Write refused by the guard | Expected while a build is active. Standing rules require an approved gate permit (30-minute window); build records and gate answers change only via nexus and the cockpit. You can always edit files directly yourself. |
| "The guard couldn't run" | Run `nexus doctor guard`, then reinstall or rebuild the plugin. |
| Cockpit can't reach server | Restart `nexus serve`; the browser reconnects automatically. |
| Problems banner in cockpit | Run `nexus check` to list schema errors by file. |
| Specs/plans blocked in `docs/superpowers/` | Active build docs belong in `.build/<build>/documents/`. Run `nexus doctor superpowers`. |
| `/nexus:plan` won't resume | Clean or commit your working tree first, then re-run `/nexus:plan <build>`. |

## Development

| Folder | Contents |
|---|---|
| `core/` | Build model, schemas, gates, logs, guardrails, vault graph engine, and guard path/shell checks |
| `hooks/` | Per-prompt reminder hook and pre-write guard loader |
| `server/` | Dependency-free local Node server and API for the cockpit |
| `cockpit/` | React + Vite cockpit UI |
| `scripts/` | CLI entry points, command table, hook loader, and doc generators |
| `skills/` | Seven skills: `nexus`, `/nexus:plan`, `/nexus:adhoc`, `/nexus:audit`, `/nexus:decommission`, `/nexus:init`, and `grill-me` |
| `standard/` | Baseline `docs/` vault schema copied by `nexus init` |
| `reference/` | Agent references and cockpit **Guidance** pages (`reference/guide/`) |
| `schemas/` | JSON Schemas for build files |
| `tests/` | Vitest unit/integration suites and Playwright end-to-end tests |

Requires Node.js 22.18+ and pnpm 11 for development:

| Command | Action |
|---|---|
| `pnpm test` | Run Vitest suites |
| `pnpm e2e` | Build cockpit and run Playwright end-to-end and visual checks |
| `pnpm typecheck` | Type-check root, cockpit, and e2e TypeScript projects |
| `pnpm build` | Build cockpit and all three harness packages into `dist/` |
| `pnpm guide` | Regenerate `reference/guide/commands.md` from `scripts/commands.ts` |
| `pnpm contracts` | Regenerate `reference/contracts.md` from `schemas/` |
