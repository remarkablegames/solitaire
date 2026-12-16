import { Howl } from 'howler';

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

const howls = new Map<SoundId, Howl>();

function getHowl(id: SoundId): Howl {
  if (howls.has(id)) {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    return howls.get(id)!;
  } else {
    const howl = new Howl({
      src: [SOUND_SRC[id]],
      volume: 0.5,
    });
    howls.set(id, howl);
    return howl;
  }
}

export function playSound(id: SoundId): void {
  getHowl(id).play();
}
