# Installing nexus

Setup instructions for Claude Code, Codex, and Antigravity — either built from source or installed from the release
marketplace. Once installed, see [README.md](README.md) to initialize a repo and start a build.

## Prerequisites

| Requirement | Version | Check |
|---|---|---|
| **Node.js** (`node` on harness `PATH`) | 20+ (22.18+ to build from source) | `node --version` |
| **Git** | Any recent | `git --version` |
| **Harness** | Claude Code 2.1.288+, Codex CLI, or Antigravity | `claude --version`, `codex --version`, `agy --version` |
| **[Superpowers](https://github.com/obra/superpowers)** | 6.4.1, 7.0.0, 7.0.1, or 7.0.2 | `nexus doctor superpowers` |
| **Web browser** | Any modern browser | For the local cockpit UI |

Obsidian is optional — `nexus init` creates an Obsidian-ready `docs/` vault, but nexus works fine without it.

**Restart your harness after installing Node.js or editing `PATH`.** Hooks invoke `node` using the `PATH` inherited
when the harness starts.

### Install Superpowers

Install Superpowers in the same harness as nexus:

| Harness | Command |
|---|---|
| **Claude Code** | `/plugin install superpowers@claude-plugins-official` |
| **Codex** | `codex plugin marketplace add obra/superpowers` then `codex plugin add superpowers@superpowers-dev` |
| **Antigravity** | `agy plugin install https://github.com/obra/superpowers` |

In Codex, enable subagents in `~/.codex/config.toml` (or under `CODEX_HOME`) so Superpowers' spec check can run:

```toml
[features]
multi_agent = true
```

When multiple Superpowers versions are installed, `nexus doctor superpowers` checks only the newest one.

## Get nexus

Most users install pre-built packages directly from the public release marketplace (`northology/nexus`). If you have
collaborator access to the private source mirror (`northology/nexus-source`), you can also build all three packages
(`nexus`, `nexus-codex`, `nexus-antigravity`) locally using Node.js 22.18+ and pnpm 11:

```bash
git clone https://github.com/northology/nexus-source.git nexus
cd nexus
pnpm install
pnpm build
```

Copy the built packages into `plugins/` so the local marketplace manifests resolve them:

```bash
node -e "for (const p of ['nexus', 'nexus-codex', 'nexus-antigravity']) require('fs').cpSync('dist/' + p, 'plugins/' + p, { recursive: true })"
```

Use the full path to this folder as `<clone>` below (or use `northology/nexus` directly to install released packages).

## Claude Code

If you prefer HTTPS over SSH for GitHub clones, set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` in Claude Code's environment
first.

```text
/plugin marketplace add northology/nexus   # or: <clone> from source
```

Then, inside each repo that uses nexus:

```text
/plugin install nexus@nexus
```

Choose **project scope** (or run `claude plugin install nexus@nexus --scope project`). To test a local build without
installing, launch `claude --plugin-dir <clone>/dist/nexus`.

## Codex

```text
codex plugin marketplace add northology/nexus   # or: <clone> from source
codex plugin add nexus@nexus
```

Start `codex`, open `/hooks`, and trust all three nexus hooks (prompt reminder, pre-write guard, and post-patch docs
check). Until trusted, the guard does not run. Invoke skills with `$nexus:<skill>` (for example, `$nexus:plan`).

**Windows note:** If Codex's Windows sandbox fails setup, `workspace-write` sessions run read-only and `nexus init`
cannot write. Fix sandbox setup or use another sandbox mode for initialization.

## Antigravity

Clone `northology/nexus` (or use your built source `<clone>` after the copy step above), then run:

```text
agy plugin install <clone>/plugins/nexus-antigravity
```

Antigravity copies the plugin into `~/.gemini/config/plugins/nexus/`. Invoke skills with `/nexus:<skill>`.

**Workspace-scoped install (e.g. T3 Code or isolated GUIs):** If Antigravity runs with an isolated config home and does
not load global plugins, copy `plugins/nexus-antigravity/` to `.agents/plugins/nexus/` and Superpowers to
`.agents/plugins/superpowers/` inside the repo, and add `.agents/plugins/` to `.gitignore`. Use real directory copies
(symlinks and junctions are skipped) and update them only between build phases, since the guard protects
`.agents/plugins/` while a build is active.

## Verify the install

Restart your harness (or run `/reload-plugins` in Claude Code). Ask your agent to run these checks, or invoke the CLI
directly via `node <plugin>/bin/nexus.mjs <command>` using your harness's installed plugin folder:

- **Claude Code:** `~/.claude/plugins/cache/nexus/nexus/<version>/`
- **Codex:** `~/.codex/plugins/cache/nexus/nexus/<version>/`
- **Antigravity:** `~/.gemini/config/plugins/nexus/`

| Command | Expected output |
|---|---|
| `nexus doctor guard` | Reports your harness, enforcement level, and `ok` for guard bundle and hook entry |
| `nexus doctor superpowers` | `All 18 anchors found.` |

## Updating

| Harness | Steps |
|---|---|
| **Claude Code** | `claude plugin marketplace update nexus`, `claude plugin update nexus@nexus`, then `/reload-plugins` |
| **Codex** | `codex plugin marketplace upgrade nexus` (or rebuild from source), then remove and re-add `nexus@nexus` |
| **Antigravity** | Pull or rebuild, then re-run `agy plugin install <path>` |

From source, run `git pull && pnpm install && pnpm build` and re-copy into `plugins/`. Active builds carry across
updates. Re-run `nexus doctor guard` after upgrading nexus and `nexus doctor superpowers` after upgrading Superpowers.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `node` not found or hooks fail | Install Node.js 20+ on the harness `PATH` and restart the harness. |
| Marketplace clone fails | Set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` if using HTTPS without an SSH key, or check `gh auth status` for private source clones. |
| `pnpm install` blocks build script | Use pnpm 11 (which reads `pnpm-workspace.yaml`), or run `pnpm approve-builds` and allow `esbuild`. |
| `pnpm build` fails on `.ts` files | Dev/build scripts require Node.js 22.18+. |
| Guard fails to run | Run `nexus doctor guard` and rebuild or reinstall the plugin. |
| Protected writes succeed in Codex | Open `/hooks` in Codex and trust nexus's hooks. |
| `nexus doctor superpowers` fails | A Superpowers update changed a required prompt anchor; switch to a listed version until nexus updates. |
| Cockpit won't open | Run `nexus serve` manually and open the printed `localhost` URL. |

## Development setup

Requires Node.js 22.18+, pnpm 11, and Chromium (`pnpm exec playwright install chromium`) for end-to-end tests:

```bash
pnpm install
pnpm test        # unit and integration tests
pnpm typecheck   # TypeScript checks across root, cockpit, and e2e
pnpm e2e         # cockpit build + Playwright end-to-end and visual tests
pnpm build       # cockpit + all three harness packages in dist/
```
