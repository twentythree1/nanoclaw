import { afterEach, describe, expect, it } from 'vitest';

import { getPickedTemplate, setPickedTemplate, templateCliArgs } from './picked-template.js';

describe('picked-template', () => {
  afterEach(() => {
    delete process.env.NANOCLAW_TEMPLATE_PATH;
  });

  it('round-trips a pick and renders it as --template args', () => {
    setPickedTemplate('sales/sdr');
    expect(getPickedTemplate()).toBe('sales/sdr');
    expect(templateCliArgs()).toEqual(['--template', 'sales/sdr']);
  });

  it('trims and treats blank as no pick', () => {
    setPickedTemplate('  sales/sdr  ');
    expect(getPickedTemplate()).toBe('sales/sdr');
    setPickedTemplate('   ');
    expect(getPickedTemplate()).toBeUndefined();
    expect(templateCliArgs()).toEqual([]);
  });

  it('clears the pick on undefined', () => {
    setPickedTemplate('sales/sdr');
    setPickedTemplate(undefined);
    expect(process.env.NANOCLAW_TEMPLATE_PATH).toBeUndefined();
    expect(templateCliArgs()).toEqual([]);
  });
});
