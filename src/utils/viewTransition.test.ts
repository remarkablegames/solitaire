import { prefersReducedMotion, runViewTransition } from './viewTransition';

interface TransitionDocument {
  startViewTransition?: (callback: () => void) => ViewTransition;
}

const transitionDocument = document as unknown as TransitionDocument;

function createTransition(): ViewTransition {
  return {
    finished: Promise.resolve(),
    skipTransition: vi.fn(),
  } as unknown as ViewTransition;
}

describe('view transitions', () => {
  afterEach(() => {
    delete transitionDocument.startViewTransition;
    vi.unstubAllGlobals();
  });

  it('reads the reduced motion preference', () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal('matchMedia', matchMedia);

    expect(prefersReducedMotion()).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });

  it('defaults to moving when the preference cannot be read', () => {
    vi.stubGlobal('matchMedia', () => {
      throw new Error('unsupported');
    });

    expect(prefersReducedMotion()).toBe(false);
  });

  it('updates immediately without the view transition API', () => {
    transitionDocument.startViewTransition = undefined;
    const update = vi.fn();

    expect(runViewTransition(update)).toBeNull();
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('runs the update inside a view transition', () => {
    const transition = createTransition();
    const update = vi.fn();
    const startViewTransition = vi.fn((callback: () => void) => {
      callback();
      return transition;
    });
    transitionDocument.startViewTransition = startViewTransition;

    expect(runViewTransition(update)).toBe(transition);
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('commits only once when the callback runs twice', () => {
    const update = vi.fn();
    transitionDocument.startViewTransition = vi.fn((callback: () => void) => {
      callback();
      callback();
      return createTransition();
    });

    runViewTransition(update);

    expect(update).toHaveBeenCalledTimes(1);
  });

  it('falls back when starting the transition throws', () => {
    const update = vi.fn();
    transitionDocument.startViewTransition = vi.fn(() => {
      throw new Error('transition failed');
    });

    expect(runViewTransition(update)).toBeNull();
    expect(update).toHaveBeenCalledTimes(1);
  });
});
