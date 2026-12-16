import { useEffect } from 'react';
import { pauseMusic, playMusic } from 'src/utils';

import { Solitaire } from '../Solitaire';

export function App() {
  useEffect(() => {
    playMusic();

    function handleVisibilityChange(): void {
      if (document.hidden) {
        pauseMusic();
      } else {
        playMusic();
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <main className="flex min-h-dvh flex-col bg-linear-to-br from-emerald-900 via-emerald-800 to-emerald-950 px-2 py-3 text-emerald-50 sm:px-6 sm:py-6 dark:from-slate-950 dark:via-emerald-950 dark:to-slate-950">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 sm:gap-4">
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            <span aria-hidden="true">♠</span> Solitaire
          </h1>
          <p className="text-sm text-emerald-100/70">
            Klondike · Click or drag a card to move it
          </p>
        </header>

        <Solitaire />
      </div>
    </main>
  );
}
