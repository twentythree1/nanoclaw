import fs from 'fs';
import os from 'os';
import path from 'path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { copyTemplate, listTemplatesFromDir } from './templates.js';

describe('listTemplatesFromDir', () => {
  let dir: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tpl-list-'));
    fs.mkdirSync(path.join(dir, 'sales', 'sdr', 'context'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'sales', 'sdr', 'context', 'instructions.md'), 'be an sdr');
    fs.mkdirSync(path.join(dir, 'support', 'context'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'support', 'context', 'instructions.md'), 'be support');
    fs.mkdirSync(path.join(dir, 'notes'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'notes', 'readme.md'), 'ignore me');
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('lists only folders holding context/instructions.md, keyed by ref', () => {
    const list = listTemplatesFromDir(dir);
    expect(list.map((t) => t.ref)).toEqual(['sales/sdr', 'support']);
    expect(list.find((t) => t.ref === 'sales/sdr')?.name).toBe('sdr');
  });

  it('treats a folder pointed directly at a template as ref "."', () => {
    expect(listTemplatesFromDir(path.join(dir, 'sales', 'sdr'))).toEqual([{ ref: '.', name: 'sdr' }]);
  });

  it('returns empty for a missing dir', () => {
    expect(listTemplatesFromDir(path.join(dir, 'nope'))).toEqual([]);
  });
});

describe('copyTemplate', () => {
  let src: string;
  let dest: string;
  beforeEach(() => {
    src = fs.mkdtempSync(path.join(os.tmpdir(), 'tpl-src-'));
    dest = fs.mkdtempSync(path.join(os.tmpdir(), 'tpl-dest-'));
    fs.mkdirSync(path.join(src, 'sales', 'sdr', 'context'), { recursive: true });
    fs.writeFileSync(path.join(src, 'sales', 'sdr', 'context', 'instructions.md'), 'be an sdr');
    fs.mkdirSync(path.join(src, 'sales', 'sdr', '.git'), { recursive: true });
    fs.writeFileSync(path.join(src, 'sales', 'sdr', '.git', 'config'), 'gitstuff');
  });
  afterEach(() => {
    fs.rmSync(src, { recursive: true, force: true });
    fs.rmSync(dest, { recursive: true, force: true });
  });

  it('copies the ref subtree into dest, excluding .git', () => {
    copyTemplate(src, 'sales/sdr', dest);
    expect(fs.existsSync(path.join(dest, 'sales', 'sdr', 'context', 'instructions.md'))).toBe(true);
    expect(fs.existsSync(path.join(dest, 'sales', 'sdr', '.git'))).toBe(false);
  });

  it('rejects ref "."', () => {
    expect(() => copyTemplate(src, '.', dest)).toThrow();
  });
});
