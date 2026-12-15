import { useEffect, useState } from 'react';

export function useElapsedSeconds(
  startedAt: number | null,
  finishedAt: number | null,
): number {
  const [now, setNow] = useState(() => Date.now());
  const [timer, setTimer] = useState({
    pausedTime: 0,
    hiddenAt: null as number | null,
  });

  useEffect(() => {
    if (startedAt === null || finishedAt !== null) {
      return;
    }

    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [startedAt, finishedAt]);

  useEffect(() => {
    function handleVisibilityChange() {
      const stamp = Date.now();

      if (document.visibilityState === 'hidden') {
        setTimer((state) => ({ ...state, hiddenAt: stamp }));
      } else {
        setTimer((state) => {
          if (state.hiddenAt === null) {
            return state;
          }

          return {
            pausedTime: state.pausedTime + stamp - state.hiddenAt,
            hiddenAt: null,
          };
        });
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  if (startedAt === null) {
    return 0;
  }

  const referenceTime = timer.hiddenAt ?? now;
  const offset = finishedAt !== null ? 0 : timer.pausedTime;

  return Math.max(
    0,
    Math.floor(((finishedAt ?? referenceTime) - startedAt - offset) / 1000),
  );
}
