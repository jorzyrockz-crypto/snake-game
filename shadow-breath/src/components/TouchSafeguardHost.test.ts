import { describe, expect, it } from 'vitest';
import { classifyTouchGesture, isVerticalOverscroll } from './TouchSafeguardHost';

describe('touch gesture arbitration', () => {
  it('lets vertical and diagonal pans win over edge-back navigation', () => {
    expect(classifyTouchGesture(0, 24)).toBe('scroll');
    expect(classifyTouchGesture(12, 24)).toBe('scroll');
    expect(classifyTouchGesture(-24, 4)).toBe('scroll');
  });

  it('arms back navigation only for a deliberate right horizontal swipe', () => {
    expect(classifyTouchGesture(24, 4)).toBe('back');
    expect(classifyTouchGesture(12, 0)).toBe('back');
    expect(classifyTouchGesture(8, 0)).toBe('none');
    expect(classifyTouchGesture(0, 0)).toBe('none');
  });

  it('guards overscroll only at the relevant scroll boundary', () => {
    expect(isVerticalOverscroll(5, 0, 100, 300)).toBe(true);
    expect(isVerticalOverscroll(-5, 0, 100, 300)).toBe(false);
    expect(isVerticalOverscroll(-5, 200, 100, 300)).toBe(true);
    expect(isVerticalOverscroll(5, 200, 100, 300)).toBe(false);
    expect(isVerticalOverscroll(-5, 100, 100, 300)).toBe(false);
  });
});
