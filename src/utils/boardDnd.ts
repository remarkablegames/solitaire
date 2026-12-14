import type { DragEndEvent } from '@dnd-kit/react';
import type { Destination, DragData, DropData } from 'src/types';

export interface BoardDndHandlers {
  handleDragStart: () => void;
  handleDragEnd: (event: DragEndEvent) => void;
}

export function createBoardDndHandlers(
  onDragStart: () => void,
  onDrop: (drag: DragData, destination: Destination) => void,
): BoardDndHandlers {
  return {
    handleDragStart() {
      onDragStart();
    },
    handleDragEnd(event) {
      if (event.canceled) {
        return;
      }

      const sourceData = event.operation.source?.data as DragData | undefined;
      const targetData = event.operation.target?.data as DropData | undefined;

      if (sourceData && targetData) {
        onDrop(sourceData, targetData.destination);
      }
    },
  };
}
