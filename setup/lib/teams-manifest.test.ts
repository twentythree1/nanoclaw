import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { buildTeamsAppPackage } from './teams-manifest.js';

describe('buildTeamsAppPackage', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'teams-manifest-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('emits supportsFiles: true so the Teams paperclip UI is enabled', () => {
    const { manifestPath } = buildTeamsAppPackage({
      appId: '00000000-0000-0000-0000-000000000000',
      shortName: 'NanoClaw',
      longDescription: 'NanoClaw personal assistant powered by Claude.',
      websiteUrl: 'https://example.com',
      outDir: tmpDir,
    });
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    expect(manifest.bots[0].supportsFiles).toBe(true);
  });
});
