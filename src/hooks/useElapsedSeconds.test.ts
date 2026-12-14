import { act, renderHook } from '@testing-library/react';

import { useElapsedSeconds } from './useElapsedSeconds';

describe('useElapsedSeconds', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns zero before the game starts', () => {
    const { result } = renderHook(() => useElapsedSeconds(null, null));

    expect(result.current).toBe(0);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current).toBe(0);
  });

  it('uses the finished timestamp once the game ends', () => {
    const { result } = renderHook(() => useElapsedSeconds(1000, 61_000));

    expect(result.current).toBe(60);

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current).toBe(60);
  });

  it('ticks every second while playing', () => {
    const startedAt = Date.now();
    const { result, unmount } = renderHook(() =>
      useElapsedSeconds(startedAt, null),
    );

    expect(result.current).toBe(0);

    act(() => {
      vi.advanceTimersByTime(3200);
    });

    expect(result.current).toBe(3);

    unmount();

    act(() => {
      vi.advanceTimersByTime(3000);
    });
  });

  it('reacts to changing start and finish times and clamps negative elapsed time', () => {
    const now = Date.now();
    const { result, rerender } = renderHook(
      ({ startedAt, finishedAt }) => useElapsedSeconds(startedAt, finishedAt),
      {
        initialProps: {
          startedAt: null as number | null,
          finishedAt: null as number | null,
        },
      },
    );

    expect(result.current).toBe(0);

    rerender({ startedAt: now - 2000, finishedAt: null });
    expect(result.current).toBe(2);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(3);

    rerender({ startedAt: now - 2000, finishedAt: now - 500 });
    expect(result.current).toBe(1);

    rerender({ startedAt: now + 5000, finishedAt: null });
    expect(result.current).toBe(0);
  });
});
