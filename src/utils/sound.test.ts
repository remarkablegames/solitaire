import { Howl } from 'howler';

import { playSound } from './sound';

const playMocks: ReturnType<typeof vi.fn>[] = [];

vi.mock('howler', () => ({
  Howl: vi.fn(function () {
    const play = vi.fn();
    playMocks.push(play);
    return { play };
  }),
}));

describe('playSound', () => {
  beforeEach(() => {
    playMocks.length = 0;
    vi.clearAllMocks();
  });

  it('plays the howl for the given sound id', () => {
    playSound('click');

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
});
