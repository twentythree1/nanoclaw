/**
 * Template-registry discovery for the SETUP wizard only. Lives under setup/ —
 * NOT src/ — so the enterprise-shipped core (/src, /container) carries zero
 * remote-registry code. Clones the fixed NanoClaw registry once, walks it for
 * templates, and copies a chosen template into the local templates directory.
 * Runtime stamping (src/templates/create-agent.ts) then reads purely from local
 * disk. No GitHub API fast-path: one shallow clone serves both list and copy.
 */
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

/** The fixed NanoClaw template registry. Not operator-overridable. */
export const DEFAULT_TEMPLATES_SOURCE = 'https://github.com/nanocoai/nanoclaw-templates';

export interface TemplateEntry {
  /** Relative ref under the registry / local dir (e.g. "sales/sdr"). */
  ref: string;
  /** Display name — the last path segment of the ref. */
  name: string;
}

export interface ClonedRegistry {
  dir: string;
  cleanup: () => void;
}

/** A folder is a template iff it holds this marker file ('/'-separated). */
const MARKER_POSIX = 'context/instructions.md';

function markerToEntry(posixPath: string, rootName: string): TemplateEntry | null {
  if (posixPath === MARKER_POSIX) return { ref: '.', name: rootName };
  if (posixPath.endsWith(`/${MARKER_POSIX}`)) {
    const ref = posixPath.slice(0, -(MARKER_POSIX.length + 1));
    return { ref, name: ref.split('/').pop() ?? ref };
  }
  return null;
}

/**
 * Shallow-clone the fixed registry to a temp dir. Caller must cleanup().
 * Ambient git auth only; GIT_TERMINAL_PROMPT=0 fails fast with no TTY instead
 * of blocking on a credential prompt. Arg array + `--` => no shell injection.
 */
export function cloneRegistry(): ClonedRegistry {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nanoclaw-tpl-'));
  try {
    execFileSync('git', ['clone', '--depth', '1', '--', DEFAULT_TEMPLATES_SOURCE, tmp], {
      stdio: 'pipe',
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
  } catch (err) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw new Error('Could not clone the template registry', { cause: err });
  }
  return { dir: tmp, cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}

/** Walk a directory for template markers. No clone, no network. */
export function listTemplatesFromDir(dir: string): TemplateEntry[] {
  if (!fs.existsSync(dir)) return [];
  const rels = fs.readdirSync(dir, { recursive: true }) as string[];
  const rootName = path.basename(path.resolve(dir));
  return rels
    .map((rel) => markerToEntry(rel.split(path.sep).join('/'), rootName))
    .filter((e): e is TemplateEntry => e !== null)
    .sort((a, b) => a.ref.localeCompare(b.ref));
}

/**
 * Copy one template (by relative ref) from a cloned registry into the local
 * templates dir, preserving the ref subpath and excluding any .git. Rejects "."
 * (the registry root is a multi-template library, not a single template).
 * Returns the destination directory.
 */
export function copyTemplate(srcDir: string, ref: string, dest: string): string {
  if (ref === '.') throw new Error('Cannot copy the registry root as a single template');
  // Defense-in-depth: refs are list-derived today, but this is an exported path
  // handler — reject traversal/absolute segments like the runtime resolver does.
  if (path.isAbsolute(ref) || ref.startsWith('~') || ref.split(/[/\\]/).includes('..')) {
    throw new Error(`Invalid template ref: "${ref}"`);
  }
  const from = path.join(srcDir, ref);
  if (!fs.existsSync(from) || !fs.statSync(from).isDirectory()) {
    throw new Error(`Template "${ref}" not found in the registry`);
  }
  const to = path.join(dest, ref);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.cpSync(from, to, { recursive: true, filter: (src) => path.basename(src) !== '.git' });
  return to;
}
