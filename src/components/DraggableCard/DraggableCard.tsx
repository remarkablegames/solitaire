import { useDraggable } from '@dnd-kit/react';
import type { DragData, PlayablePileRef } from 'src/types';

import { Card, type CardProps } from '../Card';

export interface DraggableCardProps extends Omit<CardProps, 'ref'> {
  source: PlayablePileRef;
  cardIndex: number;
}

export function DraggableCard({
  source,
  cardIndex,
  dragging,
  ...cardProps
}: DraggableCardProps) {
  const data: DragData = { source, cardIndex };
  const { ref, isDragging } = useDraggable({
    id: cardProps.card.id,
    data,
  });

  return (
    <Card
      {...cardProps}
      className="opacity-100"
      dragging={dragging === true || isDragging}
      ref={ref}
    />
  );
}
