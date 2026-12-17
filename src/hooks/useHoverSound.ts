import { useEffect } from 'react';
import { playHoverSound } from 'src/utils';

const HOVER_BUTTON_SELECTOR =
  'button:not(:disabled):not([data-hover-sound="off"])';

export function useHoverSound(): void {
  useEffect(() => {
    function handlePointerOver(event: PointerEvent): void {
      if (event.pointerType !== 'mouse') {
        return;
      }

      const target = event.target;

      if (!(target instanceof Element)) {
        return;
      }

      const button = target.closest(HOVER_BUTTON_SELECTOR);

      if (!button) {
        return;
      }

      const relatedTarget = event.relatedTarget;

      if (relatedTarget instanceof Node && button.contains(relatedTarget)) {
        return;
      }

      playHoverSound();
    }

    document.addEventListener('pointerover', handlePointerOver);

    return () => {
      document.removeEventListener('pointerover', handlePointerOver);
    };
  }, []);
}
