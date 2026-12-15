import type { Card } from 'src/types';

const CARD_HEIGHT_RATIO = 7 / 5;
const FACE_UP_MARGIN_PERCENT = 105;
const FACE_DOWN_MARGIN_PERCENT = 120;
const ROW_GAP_RATIO = 0.25;
// Header, toolbar, board padding, and help text around the playing area.
const VIEWPORT_CHROME = '16rem';
const MIN_CARD_WIDTH = '3.25rem';

export const FACE_UP_MARGIN = `-${String(FACE_UP_MARGIN_PERCENT)}%`;
export const FACE_DOWN_MARGIN = `-${String(FACE_DOWN_MARGIN_PERCENT)}%`;

export function getColumnHeightUnits(cards: readonly Card[]): number {
  return cards
    .slice(1)
    .reduce(
      (height, card) =>
        height +
        CARD_HEIGHT_RATIO -
        (card.faceUp ? FACE_UP_MARGIN_PERCENT : FACE_DOWN_MARGIN_PERCENT) / 100,
      CARD_HEIGHT_RATIO,
    );
}

export function getBoardHeightUnits(tableau: readonly Card[][]): number {
  const tallestColumn = Math.max(
    CARD_HEIGHT_RATIO,
    ...tableau.map(getColumnHeightUnits),
  );

  return CARD_HEIGHT_RATIO + ROW_GAP_RATIO + tallestColumn;
}

export function getCardMaxWidth(tableau: readonly Card[][]): string {
  const units = getBoardHeightUnits(tableau).toFixed(4);

  return `min(100%, max(${MIN_CARD_WIDTH}, calc((100dvh - ${VIEWPORT_CHROME}) / ${units})))`;
}
