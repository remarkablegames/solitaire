import { useEffect, useState } from 'react';

export function useElapsedSeconds(
  startedAt: number | null,
  finishedAt: number | null,
): number {
  const [now, setNow] = useState(() => Date.now());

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

  if (startedAt === null) {
    return 0;
  }

  return Math.max(0, Math.floor(((finishedAt ?? now) - startedAt) / 1000));
}
