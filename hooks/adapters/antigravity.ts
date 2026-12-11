// Antigravity's hooks (spiked on agy 1.4.12, refreshed for 1.5.29; see tests/fixtures/harness/antigravity/): PreToolUse
// gets { toolCall: { name, args }, cwd, workspacePaths, … } and answers { decision, reason }; PreInvocation runs before
// every model call, with invocationNum 0 on a prompt's first. From agy 1.5.25, failing hooks fail open.
import type { GuardInput } from '../guard.ts';
import type { HarnessAdapter } from './types.ts';

const record = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});

/** The CLI's write tools (write_file, edit_file) and the names the docs give the App's. */
const WRITE_TOOLS: Record<string, 'Write' | 'Edit'> = {
  write_file: 'Write',
  write_to_file: 'Write',
  edit_file: 'Edit',
  replace_file_content: 'Edit',
  multi_replace_file_content: 'Edit',
};

/** The folder the session runs in: `cwd` (added in agy 1.5.4) when set, else the first of workspacePaths. */
function workspace(raw: Record<string, unknown>): string | undefined {
  const cwd = raw['cwd'];
  if (typeof cwd === 'string' && cwd) return cwd;
  const paths = raw['workspacePaths'];
  return Array.isArray(paths) && typeof paths[0] === 'string' ? paths[0] : undefined;
}

/** True for the first model call of a user prompt, when nexus's status should be injected. */
export function firstOfPrompt(raw: unknown): boolean {
  return record(raw)['invocationNum'] === 0;
}

function denial(reason: string): string {
  return JSON.stringify({ decision: 'deny', reason });
}

export const antigravityAdapter: HarnessAdapter = {
  harness: 'antigravity',
  toGuardInputs(raw) {
    const o = record(raw);
    const call = record(o['toolCall']);
    const name = call['name'];
    const args = record(call['args']);
    const cwd = workspace(o);
    if (typeof name !== 'string') return [];
    const write = WRITE_TOOLS[name];
    if (write) {
      const path = args['Path'];
      return typeof path === 'string' && path ? [{ cwd, tool_name: write, tool_input: { file_path: path } } as GuardInput] : [];
    }
    if (name === 'run_command') {
      const command = args['CommandLine'];
      // On Windows the agent writes PowerShell for run_command; elsewhere a POSIX shell.
      const shell = process.platform === 'win32' ? 'PowerShell' : 'Bash';
      return typeof command === 'string' && command ? [{ cwd, tool_name: shell, tool_input: { command } } as GuardInput] : [];
    }
    return [];
  },
  // Hooks run from the plugin's folder, so the process folder says nothing about the workspace: read any cwd or
  // workspacePaths the broken input still holds, and refuse when there are none.
  foldersFromText(raw) {
    const found: string[] = [];
    const push = (quoted: string | undefined) => {
      try {
        const path = JSON.parse(`"${quoted ?? ''}"`) as string;
        if (path && !found.includes(path)) found.push(path);
      } catch {
        // a mangled escape: that path can't be read
      }
    };
    for (const m of raw.matchAll(/"cwd"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) push(m[1]);
    for (const list of raw.matchAll(/"workspacePaths"\s*:\s*\[([^\]]*)/g)) {
      for (const item of (list[1] ?? '').matchAll(/"((?:[^"\\]|\\.)*)"/g)) push(item[1]);
    }
    return found.length ? found : null;
  },
  toGuardOutput(guardOutput) {
    if (!guardOutput) return JSON.stringify({ decision: 'allow' });
    let reason = guardOutput;
    try {
      const r = record(record(JSON.parse(guardOutput))['hookSpecificOutput'])['permissionDecisionReason'];
      if (typeof r === 'string') reason = r;
    } catch {
      // not the guard's JSON: refuse with the text as it is
    }
    return denial(reason);
  },
  // Antigravity may ignore a non-zero exit, so a refusal is always a deny on stdout with exit 0.
  refusal: (message) => ({ code: 0, stdout: denial(message.trim()), stderr: '' }),
  toHookInput: (raw) => (firstOfPrompt(raw) ? { cwd: workspace(record(raw)) } : null),
  // The hook speaks Claude Code's UserPromptSubmit JSON: unwrap its additionalContext into a system message, the step
  // agy keeps in the conversation without showing it as the user's words (agy-customizations hooks.md, read 2026-11-21).
  toHookOutput(text) {
    if (!text) return '{}';
    let message = text;
    try {
      const c = record(record(JSON.parse(text))['hookSpecificOutput'])['additionalContext'];
      if (typeof c === 'string') message = c;
    } catch {
      // plain text: inject it as it is
    }
    return JSON.stringify({ injectSteps: [{ systemMessage: { systemMessage: message } }] });
  },
  // PostToolUse returns only {}, so nothing a docs check says could reach the agent.
  toDocsInputs: () => [],
};
