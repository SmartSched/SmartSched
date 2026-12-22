import { afterEach, describe, expect, it, vi } from 'vitest';
import { localNow, todayIso } from './today';

describe('todayIso', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the local date with zero-padded month and day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 5, 9, 7));

    expect(todayIso()).toBe('2026-01-05');
  });

  it('returns the correct date just before midnight', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 5, 23, 59));

    expect(todayIso()).toBe('2026-01-05');
  });
});

describe('localNow', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the local date and time with zero-padded values', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 5, 9, 7));

    expect(localNow()).toBe('2026-01-05T09:07');
  });

  it('drops seconds from the returned time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 5, 9, 7, 42));

    expect(localNow()).toBe('2026-01-05T09:07');
  });
});
