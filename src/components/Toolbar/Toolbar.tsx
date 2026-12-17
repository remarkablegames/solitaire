import type { DrawCount, Settings as SettingsType } from 'src/types';
import { formatTime, playSound } from 'src/utils';

import { Button } from '../Button';
import { Settings } from '../Settings';

export interface ToolbarProps {
  drawCount: DrawCount;
  elapsedSeconds: number;
  moves: number;
  score: number;
  settings: SettingsType;
  canUndo: boolean;
  canAutoFinish: boolean;
  isAutoFinishing: boolean;
  onNewGame: () => void;
  onUndo: () => void;
  onDrawCountChange: (drawCount: DrawCount) => void;
  onAutoFinish: () => void;
  onSettingsChange: (settings: SettingsType) => void;
}

const BUTTON_CLASS =
  'cursor-pointer rounded-md bg-white/10 px-3 py-2 text-sm font-semibold text-emerald-50 ring-1 ring-white/20 transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white/10';

const AUTO_FINISH_BUTTON_CLASS =
  'cursor-pointer rounded-md bg-amber-300 px-3 py-2 text-sm font-semibold text-emerald-950 ring-1 ring-amber-200 transition-colors hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-amber-300';

export function Toolbar({
  drawCount,
  elapsedSeconds,
  moves,
  score,
  settings,
  canUndo,
  canAutoFinish,
  isAutoFinishing,
  onNewGame,
  onUndo,
  onDrawCountChange,
  onAutoFinish,
  onSettingsChange,
}: ToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-950/40 p-2 ring-1 ring-white/10">
      <Button
        className={BUTTON_CLASS}
        aria-label="New Game"
        onClick={onNewGame}
        title="New Game"
      >
        ＋<span className="hidden sm:inline"> New</span>
        <span className="hidden md:inline"> Game</span>
      </Button>

      <Button
        className={BUTTON_CLASS}
        disabled={!canUndo}
        aria-label="Undo"
        onClick={onUndo}
        title="Undo"
      >
        ↺<span className="hidden md:inline"> Undo</span>
      </Button>

      {(canAutoFinish || isAutoFinishing) && (
        <Button
          className={AUTO_FINISH_BUTTON_CLASS}
          disabled={isAutoFinishing}
          onClick={onAutoFinish}
          title="Auto Finish"
        >
          🏁
          <span className="hidden md:inline">
            {isAutoFinishing ? ' Finishing...' : ' Auto Finish'}
          </span>
        </Button>
      )}

      <label className="flex items-center gap-2 px-1 text-sm font-medium text-emerald-50">
        <span className="hidden md:inline">Draw</span>

        <select
          className="cursor-pointer rounded-md bg-emerald-950 px-2 py-1.5 text-sm font-semibold text-emerald-50 ring-1 ring-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          onChange={(event) => {
            onDrawCountChange(event.target.value === '1' ? 1 : 3);
            playSound('click');
          }}
          value={drawCount}
          title="Draw"
        >
          <option value={1}>1 card</option>
          <option value={3}>3 card</option>
        </select>
      </label>

      <dl className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <div className="hidden items-baseline gap-1.5 sm:flex">
          <dt className="text-emerald-100/65">Score</dt>
          <dd className="font-semibold text-emerald-50 tabular-nums">
            {score}
          </dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-emerald-100/65">Time</dt>
          <dd className="font-semibold text-emerald-50 tabular-nums">
            {formatTime(elapsedSeconds)}
          </dd>
        </div>
        <div className="hidden items-baseline gap-1.5 sm:flex">
          <dt className="text-emerald-100/65">Moves</dt>
          <dd className="font-semibold text-emerald-50 tabular-nums">
            {moves}
          </dd>
        </div>
      </dl>

      <Settings onChange={onSettingsChange} settings={settings} />
    </div>
  );
}
