import { describe, expect, it } from 'vitest';
import { COMMITMENTS, FOCUS_TIMES, formatWakeTime, labelFor } from './survey';

describe('labelFor', () => {
  it('returns the matching label for an existing key', () => {
    expect(labelFor(COMMITMENTS, 'classes')).toBe('Classes');
    expect(labelFor(FOCUS_TIMES, 'morning')).toBe('Morning (9–12)');
  });

  it('returns an em dash for a missing key or null', () => {
    expect(labelFor(COMMITMENTS, 'unknown')).toBe('—');
    expect(labelFor(FOCUS_TIMES, null)).toBe('—');
  });
});

describe('formatWakeTime', () => {
  it('formats morning, midnight, noon, and afternoon times', () => {
    expect(formatWakeTime('07:30')).toBe('7:30 AM');
    expect(formatWakeTime('00:15')).toBe('12:15 AM');
    expect(formatWakeTime('12:00')).toBe('12:00 PM');
    expect(formatWakeTime('13:05')).toBe('1:05 PM');
  });

  it('ignores trailing seconds', () => {
    expect(formatWakeTime('06:30:00')).toBe('6:30 AM');
  });

  it('returns an em dash for null or empty string', () => {
    expect(formatWakeTime(null)).toBe('—');
    expect(formatWakeTime('')).toBe('—');
  });
});
