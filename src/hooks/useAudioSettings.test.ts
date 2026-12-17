import { fireEvent, renderHook } from '@testing-library/react';
import type { Settings } from 'src/types';
import {
  configureMusic,
  configureSound,
  pauseMusic,
  playMusic,
} from 'src/utils';

import { useAudioSettings } from './useAudioSettings';

vi.mock('src/utils', () => ({
  configureMusic: vi.fn(),
  configureSound: vi.fn(),
  pauseMusic: vi.fn(),
  playMusic: vi.fn(),
}));

const settings: Settings = {
  sound: { enabled: true, volume: 0.5 },
  music: { enabled: true, volume: 0.5 },
};

describe('useAudioSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(document, 'hidden', {
      value: false,
      configurable: true,
    });
  });

  it('applies settings and updates changed channels', () => {
    const { rerender } = renderHook(
      ({ value }: { value: Settings }) => {
        useAudioSettings(value);
      },
      { initialProps: { value: settings } },
    );

    expect(configureSound).toHaveBeenCalledWith(settings.sound);
    expect(configureMusic).toHaveBeenCalledWith(settings.music);

    const sound = { enabled: false, volume: 0.25 };
    rerender({ value: { ...settings, sound } });

    expect(configureSound).toHaveBeenLastCalledWith(sound);
    expect(configureMusic).toHaveBeenCalledTimes(1);

    const music = { enabled: false, volume: 0.75 };
    rerender({ value: { ...settings, sound, music } });

    expect(configureMusic).toHaveBeenLastCalledWith(music);
  });

  it('pauses music while hidden and resumes when visible', () => {
    renderHook(() => {
      useAudioSettings(settings);
    });

    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    });
    fireEvent(document, new Event('visibilitychange'));

    expect(pauseMusic).toHaveBeenCalledTimes(1);
    expect(playMusic).not.toHaveBeenCalled();

    Object.defineProperty(document, 'hidden', {
      value: false,
      configurable: true,
    });
    fireEvent(document, new Event('visibilitychange'));

    expect(playMusic).toHaveBeenCalledTimes(1);
  });

  it('removes the visibility listener on unmount', () => {
    const { unmount } = renderHook(() => {
      useAudioSettings(settings);
    });

    unmount();

    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    });
    fireEvent(document, new Event('visibilitychange'));

    expect(pauseMusic).not.toHaveBeenCalled();
    expect(playMusic).not.toHaveBeenCalled();
  });
});
