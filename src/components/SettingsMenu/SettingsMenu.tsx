import { useEffect, useState } from 'react';
import type { AudioChannelSettings, Settings } from 'src/types';
import { playSound } from 'src/utils';

export interface SettingsMenuProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
}

const GEAR_BUTTON_CLASS =
  'cursor-pointer rounded-md bg-white/10 px-3 py-2 text-base leading-none text-emerald-50 ring-1 ring-white/20 transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300';

const TOGGLE_BUTTON_CLASS =
  'cursor-pointer rounded-md px-2.5 py-1.5 text-sm font-semibold ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300';

const TOGGLE_ON_CLASS = `${TOGGLE_BUTTON_CLASS} bg-emerald-400/20 text-emerald-50 ring-emerald-300/40`;

const TOGGLE_OFF_CLASS = `${TOGGLE_BUTTON_CLASS} bg-white/5 text-emerald-100/70 ring-white/15`;

interface SettingsChannelProps {
  label: string;
  volumeLabel: string;
  settings: AudioChannelSettings;
  onChange: (settings: AudioChannelSettings) => void;
}

function SettingsChannel({
  label,
  volumeLabel,
  settings,
  onChange,
}: SettingsChannelProps) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-3">
        <button
          aria-pressed={settings.enabled}
          className={settings.enabled ? TOGGLE_ON_CLASS : TOGGLE_OFF_CLASS}
          onClick={() => {
            onChange({ ...settings, enabled: !settings.enabled });
            playSound('click');
          }}
          type="button"
        >
          {label}
        </button>

        <span className="text-sm text-emerald-100/65">
          {settings.enabled ? 'On' : 'Off'}
        </span>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-emerald-100/75">{volumeLabel}</span>
        <input
          className="w-full cursor-pointer accent-amber-300"
          max={1}
          min={0}
          onChange={(event) => {
            onChange({ ...settings, volume: Number(event.target.value) });
          }}
          step={0.05}
          type="range"
          value={settings.volume}
        />
      </label>
    </div>
  );
}

export function SettingsMenu({ settings, onChange }: SettingsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleMouseDown(event: MouseEvent) {
      const target = event.target;

      if (target instanceof Element && target.closest('[data-settings-menu]')) {
        return;
      }

      setIsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative" data-settings-menu="">
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Settings"
        className={GEAR_BUTTON_CLASS}
        onClick={() => {
          setIsOpen((open) => !open);
          playSound('click');
        }}
        title="Settings"
        type="button"
      >
        <span aria-hidden="true">⚙</span>
      </button>

      {isOpen && (
        <div
          aria-label="Settings"
          className="absolute top-full right-0 z-20 mt-2 w-64 rounded-xl bg-emerald-950 p-4 text-emerald-50 shadow-xl ring-1 ring-white/20 sm:w-72 dark:bg-slate-900"
          role="dialog"
        >
          <h2 className="text-md font-semibold text-emerald-50">Audio</h2>

          <div className="mt-3 grid gap-4">
            <SettingsChannel
              label="Sound"
              onChange={(sound) => {
                onChange({ ...settings, sound });
              }}
              settings={settings.sound}
              volumeLabel="Sound volume"
            />

            <SettingsChannel
              label="Music"
              onChange={(music) => {
                onChange({ ...settings, music });
              }}
              settings={settings.music}
              volumeLabel="Music volume"
            />
          </div>
        </div>
      )}
    </div>
  );
}
