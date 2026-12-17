import { Howl } from 'howler';
import { DEFAULT_SETTINGS } from 'src/constants';
import type { AudioChannelSettings } from 'src/types';

export type SoundId =
  'click' | 'drag' | 'draw' | 'drop' | 'hover' | 'redeal' | 'success';

const SOUND_SRC: Record<SoundId, string> = {
  click: 'sounds/click.mp3',
  drag: 'sounds/drag.mp3',
  draw: 'sounds/draw.mp3',
  drop: 'sounds/drop.mp3',
  hover: 'sounds/hover.mp3',
  redeal: 'sounds/redeal.mp3',
  success: 'sounds/success.mp3',
};

const HOVER_THROTTLE_MS = 150;

const howls = new Map<SoundId, Howl>();
let settings: AudioChannelSettings = DEFAULT_SETTINGS.sound;
let lastHoverAt = -Infinity;

function getHowl(id: SoundId): Howl {
  const existing = howls.get(id);

  if (existing) {
    return existing;
  }

  const howl = new Howl({
    src: [SOUND_SRC[id]],
    volume: settings.volume,
  });
  howls.set(id, howl);
  return howl;
}

export function configureSound(next: AudioChannelSettings): void {
  settings = next;

  howls.forEach((howl) => {
    howl.volume(next.volume);
  });
}

export function playSound(id: SoundId): void {
  if (!settings.enabled) {
    return;
  }

  getHowl(id).play();
}

export function playHoverSound(): void {
  const now = Date.now();

  if (now - lastHoverAt < HOVER_THROTTLE_MS) {
    return;
  }

  lastHoverAt = now;
  playSound('hover');
}
