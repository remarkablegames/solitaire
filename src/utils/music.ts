import { Howl } from 'howler';

let howl: Howl | null = null;

function getHowl(): Howl {
  howl ??= new Howl({
    src: ['music/jazz.ogg', 'music/jazz.mp3'],
    loop: true,
    volume: 0.5,
  });

  return howl;
}

export function playMusic(): void {
  getHowl().play();
}

export function pauseMusic(): void {
  getHowl().pause();
}
