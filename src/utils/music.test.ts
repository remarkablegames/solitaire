import { Howl } from 'howler';
import type { AudioChannelSettings } from 'src/types';

const playMocks: ReturnType<typeof vi.fn>[] = [];
const pauseMocks: ReturnType<typeof vi.fn>[] = [];
const volumeMocks: ReturnType<typeof vi.fn>[] = [];

vi.mock('howler', () => ({
  Howl: vi.fn(function () {
    const play = vi.fn();
    const pause = vi.fn();
    const volume = vi.fn();
    playMocks.push(play);
    pauseMocks.push(pause);
    volumeMocks.push(volume);
    return { play, pause, volume };
  }),
}));

function setHidden(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', {
    value: hidden,
    configurable: true,
  });
}

let playMusic!: () => void;
let pauseMusic!: () => void;
let configureMusic!: (settings: AudioChannelSettings) => void;

beforeEach(async () => {
  playMocks.length = 0;
  pauseMocks.length = 0;
  volumeMocks.length = 0;
  vi.clearAllMocks();
  vi.resetModules();
  setHidden(false);
  const music = await import('./music');
  playMusic = music.playMusic;
  pauseMusic = music.pauseMusic;
  configureMusic = music.configureMusic;
});

afterEach(() => {
  setHidden(false);
});

describe('configureMusic', () => {
  it('creates a howl with ogg default, mp3 fallback, looping and plays it', () => {
    configureMusic({ enabled: true, volume: 0.25 });

    expect(Howl).toHaveBeenCalledTimes(1);
    expect(Howl).toHaveBeenCalledWith({
      src: ['music/jazz.ogg', 'music/jazz.mp3'],
      loop: true,
      volume: 0.25,
    });
    expect(playMocks[0]).toHaveBeenCalledTimes(1);
  });

  it('updates the volume without restarting playback', () => {
    configureMusic({ enabled: true, volume: 0.5 });
    configureMusic({ enabled: true, volume: 0.25 });

    expect(Howl).toHaveBeenCalledTimes(1);
    expect(playMocks[0]).toHaveBeenCalledTimes(1);
    expect(volumeMocks[0]).toHaveBeenCalledWith(0.25);
  });

  it('does not create or play music while the page is hidden', () => {
    setHidden(true);

    configureMusic({ enabled: true, volume: 0.5 });
    playMusic();

    expect(Howl).not.toHaveBeenCalled();

    setHidden(false);
    playMusic();

    expect(Howl).toHaveBeenCalledTimes(1);
    expect(playMocks[0]).toHaveBeenCalledTimes(1);
  });

  it('stops music when disabled and resumes it when re-enabled', () => {
    configureMusic({ enabled: true, volume: 0.5 });

    configureMusic({ enabled: false, volume: 0.3 });

    expect(volumeMocks[0]).toHaveBeenCalledWith(0.3);
    expect(pauseMocks[0]).toHaveBeenCalledTimes(1);

    playMusic();
    expect(playMocks[0]).toHaveBeenCalledTimes(1);

    configureMusic({ enabled: true, volume: 0.3 });
    expect(playMocks[0]).toHaveBeenCalledTimes(2);
  });
});

describe('pauseMusic', () => {
  it('ignores pause before playback starts', () => {
    pauseMusic();

    expect(Howl).not.toHaveBeenCalled();
  });

  it('pauses and playMusic resumes the existing howl', () => {
    configureMusic({ enabled: true, volume: 0.5 });
    pauseMusic();
    playMusic();

    expect(pauseMocks[0]).toHaveBeenCalledTimes(1);
    expect(playMocks[0]).toHaveBeenCalledTimes(2);
  });
});
