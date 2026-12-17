import { Howl } from 'howler';
import type { AudioChannelSettings } from 'src/types';

import type { SoundId } from './sound';

const playMocks: ReturnType<typeof vi.fn>[] = [];
const volumeMocks: ReturnType<typeof vi.fn>[] = [];

vi.mock('howler', () => ({
  Howl: vi.fn(function () {
    const play = vi.fn();
    const volume = vi.fn();
    playMocks.push(play);
    volumeMocks.push(volume);
    return { play, volume };
  }),
}));

let playSound!: (id: SoundId) => void;
let playHoverSound!: () => void;
let configureSound!: (settings: AudioChannelSettings) => void;

beforeEach(async () => {
  playMocks.length = 0;
  volumeMocks.length = 0;
  vi.clearAllMocks();
  vi.resetModules();
  const sound = await import('./sound');
  playSound = sound.playSound;
  playHoverSound = sound.playHoverSound;
  configureSound = sound.configureSound;
});

describe('playSound', () => {
  it('plays the howl for the given sound id with the default volume', () => {
    playSound('click');

    expect(Howl).toHaveBeenCalledWith({
      src: ['sounds/click.mp3'],
      volume: 0.5,
    });
    expect(playMocks[0]).toHaveBeenCalledTimes(1);
  });

  it('reuses the same howl instance for the same id', () => {
    playSound('draw');
    playSound('draw');

    expect(Howl).toHaveBeenCalledTimes(1);
    expect(playMocks[0]).toHaveBeenCalledTimes(2);
  });

  it('creates separate howl instances for different ids', () => {
    playSound('drop');
    playSound('success');

    expect(Howl).toHaveBeenCalledTimes(2);
    expect(playMocks[0]).toHaveBeenCalledTimes(1);
    expect(playMocks[1]).toHaveBeenCalledTimes(1);
  });

  it('does not play sounds while disabled', () => {
    configureSound({ enabled: false, volume: 0.5 });

    playSound('click');

    expect(Howl).not.toHaveBeenCalled();
  });
});

describe('playHoverSound', () => {
  it('throttles repeated hover sounds', () => {
    const dateNow = vi.spyOn(Date, 'now');
    dateNow.mockReturnValue(1000);

    playHoverSound();

    expect(playMocks[0]).toHaveBeenCalledTimes(1);

    dateNow.mockReturnValue(1030);
    playHoverSound();

    expect(playMocks[0]).toHaveBeenCalledTimes(1);

    dateNow.mockReturnValue(1080);
    playHoverSound();

    expect(playMocks[0]).toHaveBeenCalledTimes(2);

    dateNow.mockRestore();
  });
});

describe('configureSound', () => {
  it('updates existing howls and uses the volume for new ones', () => {
    playSound('click');

    configureSound({ enabled: true, volume: 0.25 });

    expect(volumeMocks[0]).toHaveBeenCalledWith(0.25);

    playSound('draw');

    expect(Howl).toHaveBeenLastCalledWith({
      src: ['sounds/draw.mp3'],
      volume: 0.25,
    });
  });

  it('resumes playing after being re-enabled', () => {
    configureSound({ enabled: false, volume: 0.5 });
    playSound('click');
    expect(Howl).not.toHaveBeenCalled();

    configureSound({ enabled: true, volume: 0.3 });
    playSound('click');

    expect(Howl).toHaveBeenCalledWith({
      src: ['sounds/click.mp3'],
      volume: 0.3,
    });
    expect(playMocks[0]).toHaveBeenCalledTimes(1);
  });
});
