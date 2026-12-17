import type { Dispatch } from 'react';
import { useEffect } from 'react';
import type { GameAction } from 'src/utils';

export function useGameTimer(
  running: boolean,
  dispatch: Dispatch<GameAction>,
): void {
  useEffect(() => {
    if (!running) {
      return;
    }

    let interval: number | null = null;

    function start() {
      if (interval !== null) {
        return;
      }

      interval = window.setInterval(() => {
        dispatch({ type: 'tick' });
      }, 1000);
    }

    function stop() {
      if (interval === null) {
        return;
      }

      window.clearInterval(interval);
      interval = null;
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        stop();
      } else {
        start();
      }
    }

    handleVisibilityChange();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [running, dispatch]);
}
