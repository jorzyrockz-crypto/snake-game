import { describe, expect, it } from 'vitest';
import { BASIC_COMBO_SFX } from './audio';

describe('basic attack specs', () => {
  it("plays Ren's basic tiers verbatim on Yuki (user correction)", () => {
    expect(BASIC_COMBO_SFX.yuki).toEqual(BASIC_COMBO_SFX.ren);
  });
});
