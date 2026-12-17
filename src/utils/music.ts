import { Howl } from 'howler';
import { DEFAULT_SETTINGS } from 'src/constants';
import type { AudioChannelSettings } from 'src/types';

let howl: Howl | null = null;
let settings: AudioChannelSettings = DEFAULT_SETTINGS.music;
let playing = false;

function getHowl(): Howl {
  howl ??= new Howl({
    src: ['music/jazz.ogg', 'music/jazz.mp3'],
    loop: true,
    volume: settings.volume,
  });

  return howl;
}

export function playMusic(): void {
  if (!settings.enabled || document.hidden || playing) {
    return;
  }

  playing = true;
  getHowl().play();
}

export function pauseMusic(): void {
  if (!playing) {
    return;
  }

  playing = false;
  getHowl().pause();
}

export function configureMusic(next: AudioChannelSettings): void {
  settings = next;

  if (howl) {
    howl.volume(next.volume);
  }

  if (next.enabled && !document.hidden) {
    playMusic();
  } else {
    pauseMusic();
  }
}
