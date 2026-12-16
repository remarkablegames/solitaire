import { Howl } from 'howler';

const playMocks: ReturnType<typeof vi.fn>[] = [];
const pauseMocks: ReturnType<typeof vi.fn>[] = [];

vi.mock('howler', () => ({
  Howl: vi.fn(function () {
    const play = vi.fn();
    const pause = vi.fn();
    playMocks.push(play);
    pauseMocks.push(pause);
    return { play, pause };
  }),
}));

let playMusic!: () => void;
let pauseMusic!: () => void;

beforeEach(async () => {
  playMocks.length = 0;
  pauseMocks.length = 0;
  vi.clearAllMocks();
  vi.resetModules();
  const music = await import('./music');
  playMusic = music.playMusic;
  pauseMusic = music.pauseMusic;
});

describe('playMusic', () => {
  it('creates a howl with ogg default, mp3 fallback, looping', () => {
    playMusic();

    expect(Howl).toHaveBeenCalledTimes(1);
    expect(Howl).toHaveBeenCalledWith({
      src: ['music/jazz.ogg', 'music/jazz.mp3'],
      loop: true,
      volume: 0.5,
    });
    expect(playMocks[0]).toHaveBeenCalledTimes(1);
  });

  it('reuses the same howl instance across calls', () => {
    playMusic();
    playMusic();

    expect(Howl).toHaveBeenCalledTimes(1);
    expect(playMocks[0]).toHaveBeenCalledTimes(2);
  });
});

describe('pauseMusic', () => {
  it('pauses the howl instance', () => {
    pauseMusic();

    expect(Howl).toHaveBeenCalledTimes(1);
    expect(pauseMocks[0]).toHaveBeenCalledTimes(1);
  });
});
