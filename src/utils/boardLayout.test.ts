import { FACE_DOWN_MARGIN, FACE_UP_MARGIN } from 'src/constants';
import type { Card } from 'src/types';

import {
  getBoardHeightUnits,
  getCardMaxWidth,
  getColumnHeightUnits,
} from './boardLayout';

function card(faceUp = true): Card {
  return {
    id: faceUp ? 'up' : 'down',
    suit: 'hearts',
    rank: 1,
    faceUp,
  };
}

describe('board layout', () => {
  it('exposes the tableau card margins', () => {
    expect(FACE_UP_MARGIN).toBe('-105%');
    expect(FACE_DOWN_MARGIN).toBe('-120%');
  });

  it('measures a column in card-width units', () => {
    expect(getColumnHeightUnits([])).toBeCloseTo(1.4);
    expect(getColumnHeightUnits([card()])).toBeCloseTo(1.4);
    expect(getColumnHeightUnits([card(), card()])).toBeCloseTo(1.75);
    expect(getColumnHeightUnits([card(false), card()])).toBeCloseTo(1.75);
    expect(
      getColumnHeightUnits([card(false), card(false), card(), card()]),
    ).toBeCloseTo(2.3);
  });

  it('adds the top row and gap to the tallest column', () => {
    expect(getBoardHeightUnits([])).toBeCloseTo(3.05);
    expect(getBoardHeightUnits([[], [], [], [], [], [], []])).toBeCloseTo(3.05);
    expect(
      getBoardHeightUnits([
        [],
        [card(), card(), card()],
        [card(false), card()],
        [],
        [],
        [],
        [],
      ]),
    ).toBeCloseTo(3.75);
  });

  it('derives a card width from the tallest column', () => {
    const empty = [[], [], [], [], [], [], []];
    const tall = [[card(), card(), card()], [], [], [], [], [], []];
    const units = getBoardHeightUnits(tall).toFixed(4);

    expect(getCardMaxWidth(empty)).toBe(
      'min(100%, max(3.25rem, calc((100dvh - 16rem) / 3.0500)))',
    );
    expect(getCardMaxWidth(tall)).toBe(
      `min(100%, max(3.25rem, calc((100dvh - 16rem) / ${units})))`,
    );
  });
});
