import type { DragEndEvent } from '@dnd-kit/react';
import type { Destination, DragData } from 'src/types';

import { createBoardDndHandlers } from './boardDnd';

interface EventParts {
  canceled?: boolean;
  source?: DragData | null;
  target?: Destination | null;
}

function createEvent({
  canceled = false,
  source = null,
  target = null,
}: EventParts = {}): DragEndEvent {
  return {
    canceled,
    operation: {
      source: source ? { data: source } : null,
      target: target ? { data: { destination: target } } : null,
    },
  } as unknown as DragEndEvent;
}

describe('createBoardDndHandlers', () => {
  it('forwards drag start', () => {
    const onDragStart = vi.fn();
    const onDrop = vi.fn();
    const { handleDragStart } = createBoardDndHandlers(onDragStart, onDrop);

    handleDragStart();

    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('ignores canceled drags', () => {
    const onDragStart = vi.fn();
    const onDrop = vi.fn();
    const { handleDragEnd } = createBoardDndHandlers(onDragStart, onDrop);
    const drag: DragData = {
      source: { kind: 'waste' },
      cardIndex: 0,
    };
    const destination: Destination = { kind: 'tableau', index: 0 };

    handleDragEnd(
      createEvent({ canceled: true, source: drag, target: destination }),
    );

    expect(onDrop).not.toHaveBeenCalled();
  });

  it.each<{
    label: string;
    source: DragData | null;
    target: Destination | null;
  }>([
    {
      label: 'no source or target',
      source: null,
      target: null,
    },
    {
      label: 'source without target',
      source: { source: { kind: 'waste' }, cardIndex: 0 },
      target: null,
    },
    {
      label: 'target without source',
      source: null,
      target: { kind: 'tableau', index: 0 },
    },
  ])('does not drop with $label', ({ source, target }) => {
    const onDrop = vi.fn();
    const { handleDragEnd } = createBoardDndHandlers(vi.fn(), onDrop);

    handleDragEnd(createEvent({ source, target }));

    expect(onDrop).not.toHaveBeenCalled();
  });

  it('forwards valid drags with their source and destination', () => {
    const onDrop = vi.fn();
    const { handleDragEnd } = createBoardDndHandlers(vi.fn(), onDrop);
    const drag: DragData = {
      source: { kind: 'foundation', suit: 'hearts' },
      cardIndex: 2,
    };
    const destination: Destination = { kind: 'tableau', index: 4 };

    handleDragEnd(createEvent({ source: drag, target: destination }));

    expect(onDrop).toHaveBeenCalledWith(drag, destination);
  });
});
