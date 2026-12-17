import { act, renderHook } from '@testing-library/react';

import { useGameTimer } from './useGameTimer';

describe('useGameTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      configurable: true,
    });
  });

  it('does not tick when not running', () => {
    const dispatch = vi.fn();
    renderHook(() => {
      useGameTimer(false, dispatch);
    });

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(dispatch).not.toHaveBeenCalled();
  });

  it('ticks every second while running', () => {
    const dispatch = vi.fn();
    renderHook(() => {
      useGameTimer(true, dispatch);
    });

    act(() => {
      vi.advanceTimersByTime(3200);
    });

    expect(dispatch).toHaveBeenCalledTimes(3);
    expect(dispatch).toHaveBeenCalledWith({ type: 'tick' });
  });

  it('stops ticking when running becomes false', () => {
    const dispatch = vi.fn();
    const { rerender } = renderHook(
      ({ running }) => {
        useGameTimer(running, dispatch);
      },
      { initialProps: { running: true } },
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(dispatch).toHaveBeenCalledTimes(1);

    rerender({ running: false });

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it('pauses while the page is hidden and resumes when visible', () => {
    const dispatch = vi.fn();
    renderHook(() => {
      useGameTimer(true, dispatch);
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(dispatch).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(5000);
    });

    expect(dispatch).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      configurable: true,
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(2000);
    });

    expect(dispatch).toHaveBeenCalledTimes(3);
  });

  it('does not start a second interval for repeated visibility changes', () => {
    const dispatch = vi.fn();
    renderHook(() => {
      useGameTimer(true, dispatch);
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(1000);
    });

    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it('ignores repeated hide events and stops on unmount', () => {
    const dispatch = vi.fn();
    const { unmount } = renderHook(() => {
      useGameTimer(true, dispatch);
    });

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(5000);
    });

    expect(dispatch).not.toHaveBeenCalled();

    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      configurable: true,
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    unmount();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(dispatch).not.toHaveBeenCalled();
  });

  it('stays stopped when mounted hidden', () => {
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });
    const dispatch = vi.fn();
    renderHook(() => {
      useGameTimer(true, dispatch);
    });

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(dispatch).not.toHaveBeenCalled();
  });
});
