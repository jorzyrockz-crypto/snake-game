import { describe, expect, it } from 'vitest';
import { bootGateOpen, bootProgressPct } from './bootGate';

const base = {
  filesLoaded: true,
  shown: 61,
  total: 61,
  firstWaveDone: true,
  forced: false,
};

describe('boot gate', () => {
  it('lifts once the checklist is read, shown and stage 1 is in', () => {
    expect(bootGateOpen(base)).toBe(true);
  });

  it('waits for the parade even when the art is already down', () => {
    // Home used to appear the instant the last byte landed, while the bar was
    // still at 40% — the checklist is the bar, so the bar has to finish.
    expect(bootGateOpen({ ...base, shown: 60 })).toBe(false);
  });

  it('does not wait for the later background waves', () => {
    // The 110 MB of stages 2–6 must never hold Home: first wave only.
    expect(bootGateOpen({ ...base, firstWaveDone: false, forced: false })).toBe(false);
    expect(bootGateOpen({ ...base, firstWaveDone: true })).toBe(true);
  });

  it('does not lift before the boot tier has settled', () => {
    expect(bootGateOpen({ ...base, filesLoaded: false })).toBe(false);
  });

  it('honours the 15s ceiling without skipping the checklist', () => {
    expect(bootGateOpen({ ...base, forced: true, firstWaveDone: false })).toBe(true);
    expect(bootGateOpen({ ...base, forced: true, firstWaveDone: false, shown: 12 })).toBe(false);
  });

  it('degrades to "boot files loaded" when there is nothing to list', () => {
    expect(bootGateOpen({ ...base, total: 0 })).toBe(true);
    expect(bootGateOpen({ ...base, total: 0, filesLoaded: false })).toBe(false);
  });
});

describe('boot progress', () => {
  it('is the checklist reveal, so a name and the bar never disagree', () => {
    expect(bootProgressPct(0, 61)).toBe(0);
    expect(bootProgressPct(61, 61)).toBe(100);
    expect(bootProgressPct(30, 60)).toBe(50);
  });

  it('falls back to the library readout when there is no checklist', () => {
    expect(bootProgressPct(0, 0, 42)).toBe(42);
    expect(bootProgressPct(0, 0, Number.NaN)).toBe(0);
  });

  it('clamps rubbish input', () => {
    expect(bootProgressPct(999, 61)).toBe(100);
    expect(bootProgressPct(-5, 61)).toBe(0);
  });
});
