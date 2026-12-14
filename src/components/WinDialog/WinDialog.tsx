import type { LifetimeStats } from 'src/types';
import { formatTime } from 'src/utils/format';

export interface WinDialogProps {
  elapsedSeconds: number;
  moves: number;
  score: number;
  stats: LifetimeStats;
  onNewGame: () => void;
  onClose: () => void;
}

const PRIMARY_BUTTON_CLASS =
  'w-full cursor-pointer rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700';
const SECONDARY_BUTTON_CLASS =
  'w-full cursor-pointer rounded-md bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600';

export function WinDialog({
  elapsedSeconds,
  moves,
  score,
  stats,
  onNewGame,
  onClose,
}: WinDialogProps) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4">
      <div
        aria-labelledby="win-dialog-title"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl bg-white p-6 text-center text-slate-900 shadow-2xl dark:bg-slate-800 dark:text-slate-100"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onClose();
          }
        }}
        role="dialog"
      >
        <p
          aria-hidden="true"
          className="text-2xl tracking-[0.3em] text-emerald-700 dark:text-emerald-400"
        >
          ♠ <span className="text-red-600">♥</span>{' '}
          <span className="text-slate-900 dark:text-slate-100">♣</span>{' '}
          <span className="text-red-600">♦</span>
        </p>

        <h2
          className="mt-2 text-3xl font-bold tracking-tight"
          id="win-dialog-title"
        >
          You win!
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Every suit is home.
        </p>

        <dl className="mt-5 grid grid-cols-3 gap-2 rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-900/60">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Time</dt>
            <dd className="font-semibold tabular-nums">
              {formatTime(elapsedSeconds)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Moves</dt>
            <dd className="font-semibold tabular-nums">{moves}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Score</dt>
            <dd className="font-semibold tabular-nums">{score}</dd>
          </div>
        </dl>

        <div className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          <p className="font-semibold text-slate-800 dark:text-slate-100">
            Lifetime record
          </p>
          <p className="mt-1">
            {String(stats.gamesWon)} {stats.gamesWon === 1 ? 'win' : 'wins'} ·
            Best time{' '}
            {stats.bestTimeSeconds === null
              ? '—'
              : formatTime(stats.bestTimeSeconds)}{' '}
            · Fewest moves {String(stats.fewestMoves ?? '—')}
          </p>
        </div>

        <div className="mt-6 grid gap-2">
          <button
            autoFocus
            className={PRIMARY_BUTTON_CLASS}
            onClick={onNewGame}
            type="button"
          >
            Play again
          </button>
          <button
            className={SECONDARY_BUTTON_CLASS}
            onClick={onClose}
            type="button"
          >
            View board
          </button>
        </div>
      </div>
    </div>
  );
}
