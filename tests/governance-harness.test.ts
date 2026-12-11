import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { governanceInventory } from '../core/governance/inventory.ts';
import { memoryKey } from '../core/governance/env.ts';
import { walkSubfolders } from '../core/governance/subfolders.ts';
import { splitGlobs } from '../core/governance/globs.ts';
import { put, sandbox } from './governance-helpers.ts';

/** One repo with every harness's instruction files, seen from each harness. */
function setUp() {
  const s = sandbox();
  put(s.root, { 'CLAUDE.md': '# Claude rules\n', 'AGENTS.md': '# Shared rules\n', '.claude/rules/x.md': '# Rule\n', 'pkg/AGENTS.md': '# Package rules\n' });
  put(s.env.home, {
    [join('.claude', 'projects', memoryKey(s.root), 'memory', 'MEMORY.md')]: '- a memory\n',
    '.codex/AGENTS.md': '# Codex global\n',
    '.gemini/AGENTS.md': '# Antigravity global\n',
  });
  const walk = walkSubfolders(s.root, s.env);
  return { ...s, subfolders: walk.found };
}
const slash = (p: string) => p.replace(/\\/g, '/');
const instructionFiles = (inv: ReturnType<typeof governanceInventory>) =>
  inv.items.filter((i) => i.kind === 'instructions' || i.kind === 'rule-file').map((i) => slash(i.location));

describe('the Repo view under each harness', () => {
  it('under Codex lists AGENTS.md at the root, in subfolders and globally, and nothing of Claude Code', () => {
    const s = setUp();
    const inv = governanceInventory(s.root, s.env, { subfolders: s.subfolders, harness: 'codex' });
    expect(inv.harness).toBe('codex');
    const files = instructionFiles(inv);
    expect(files).toContain('AGENTS.md');
    expect(files.some((f) => f.endsWith('.codex/AGENTS.md'))).toBe(true);
    expect(files.some((f) => f.endsWith('pkg/AGENTS.md'))).toBe(true);
    expect(files.some((f) => /CLAUDE\.md|\.claude\/|\.gemini\//.test(f))).toBe(false);
    expect(inv.items.filter((i) => i.kind === 'memory')).toEqual([]);
    expect(inv.setting).toBeNull();
    expect(inv.items.find((i) => slash(i.location).endsWith('pkg/AGENTS.md'))?.conditional).toMatch(/Codex/);
  });
  it('under Antigravity lists its own global AGENTS.md, and notes subfolder loading from CWD', () => {
    const s = setUp();
    const inv = governanceInventory(s.root, s.env, { subfolders: s.subfolders, harness: 'antigravity' });
    const files = instructionFiles(inv);
    expect(files.some((f) => f.endsWith('.gemini/AGENTS.md'))).toBe(true);
    expect(files.some((f) => /CLAUDE\.md|\.codex\//.test(f))).toBe(false);
    expect(inv.items.find((i) => slash(i.location).endsWith('pkg/AGENTS.md'))?.conditional).toMatch(/loads when Antigravity starts in pkg\/ or below/);
    expect(inv.setting).toBeNull();
    expect(inv.problems).toEqual([]);
  });
  it('under Claude Code is the same inventory as before', () => {
    const s = setUp();
    const named = governanceInventory(s.root, s.env, { subfolders: s.subfolders, harness: 'claude-code' });
    const plain = governanceInventory(s.root, s.env, { subfolders: s.subfolders });
    expect(named).toEqual(plain);
    expect(named.harness).toBe('claude-code');
    expect(named.setting).not.toBeNull();
    expect(instructionFiles(named)).toContain('CLAUDE.md');
  });
});

describe('Antigravity globs', () => {
  it('split only on commas outside braces', () => {
    expect(splitGlobs('src/{a,b}/**, docs/**')).toEqual(['src/{a,b}/**', 'docs/**']);
    expect(splitGlobs('a, ,b')).toEqual(['a', 'b']);
    expect(splitGlobs('{x,{y,z}}')).toEqual(['{x,{y,z}}']);
  });
  it('a glob rule with braces lists each of its paths', () => {
    const s = sandbox();
    put(s.root, { '.agents/rules/nexus-x.md': '---\ntrigger: glob\nglobs: "src/{a,b}/**, docs/**"\n---\n# Scoped\n' });
    const inv = governanceInventory(s.root, s.env, { subfolders: walkSubfolders(s.root, s.env).found, harness: 'antigravity' });
    const item = inv.items.find((i) => slash(i.location).endsWith('.agents/rules/nexus-x.md'));
    expect(item?.paths).toEqual(['src/{a,b}/**', 'docs/**']);
  });
});
