import { flushSync } from 'react-dom';

type ViewTransitionDocument = Omit<Document, 'startViewTransition'> & {
  startViewTransition?: (callback: () => void) => ViewTransition;
};

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function runViewTransition(update: () => void): ViewTransition | null {
  const viewTransitionDocument = document as ViewTransitionDocument;

  if (!viewTransitionDocument.startViewTransition) {
    update();
    return null;
  }

  let updated = false;

  const commit = () => {
    if (updated) {
      return;
    }

    updated = true;
    // eslint-disable-next-line react-dom/no-flush-sync -- View transitions capture the DOM synchronously.
    flushSync(update);
  };

  try {
    return viewTransitionDocument.startViewTransition(commit);
  } catch {
    commit();
    return null;
  }
}
