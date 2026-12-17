import { useEffect } from 'react';
import type { Settings } from 'src/types';
import {
  configureMusic,
  configureSound,
  pauseMusic,
  playMusic,
} from 'src/utils';

export function useAudioSettings(settings: Settings): void {
  useEffect(() => {
    configureSound(settings.sound);
  }, [settings.sound]);

  useEffect(() => {
    configureMusic(settings.music);
  }, [settings.music]);

  useEffect(() => {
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
}
