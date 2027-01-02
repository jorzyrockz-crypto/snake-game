// Joystick axis resolution: keyboard movement has independent X/Y axes, so
// the touch stick must engage both axes on a diagonal instead of collapsing
// to the dominant one. Near-axis drags stay single-axis.
import { describe, expect, it } from 'vitest';
import { directionsFromDelta } from './TouchControls';

describe('directionsFromDelta', () => {
  it('returns no axes inside the deadzone', () => {
    expect(directionsFromDelta(0, 0)).toEqual([]);
    expect(directionsFromDelta(11, 0)).toEqual([]);
    expect(directionsFromDelta(0, -11)).toEqual([]);
  });

  it('stays single-axis for near-axis drags', () => {
    expect(directionsFromDelta(50, 0)).toEqual(['right']);
    expect(directionsFromDelta(-50, 0)).toEqual(['left']);
    expect(directionsFromDelta(0, -50)).toEqual(['up']);
    expect(directionsFromDelta(0, 50)).toEqual(['down']);
    // Minor component below half the dominant one does not engage.
    expect(directionsFromDelta(50, 24)).toEqual(['right']);
    expect(directionsFromDelta(-50, 20)).toEqual(['left']);
    expect(directionsFromDelta(20, -50)).toEqual(['up']);
  });

  it('honours a custom deadzone', () => {
    // Larger deadzone: small drags that engage at the default 12px stay silent.
    expect(directionsFromDelta(20, 0, 30)).toEqual([]);
    expect(directionsFromDelta(31, 0, 30)).toEqual(['right']);
    // Both components must clear it for a diagonal.
    expect(directionsFromDelta(31, 29, 30)).toEqual(['right']);
    expect(directionsFromDelta(31, 31, 30)).toEqual(['right', 'down']);
    // Smaller deadzone: tiny drags engage sooner.
    expect(directionsFromDelta(5, 0, 4)).toEqual(['right']);
    expect(directionsFromDelta(3, 0, 4)).toEqual([]);
  });

  it('engages both axes on a true diagonal', () => {
    expect(directionsFromDelta(50, 50)).toEqual(['right', 'down']);
    expect(directionsFromDelta(-40, -40)).toEqual(['left', 'up']);
    expect(directionsFromDelta(50, 30)).toEqual(['right', 'down']);
    expect(directionsFromDelta(-30, 50)).toEqual(['left', 'down']);
  });
});
