import { Solitaire } from '../Solitaire';

export function App() {
  return (
    <main className="flex min-h-dvh flex-col bg-linear-to-br from-emerald-900 via-emerald-800 to-emerald-950 px-2 py-3 text-emerald-50 sm:px-6 sm:py-6 dark:from-slate-950 dark:via-emerald-950 dark:to-slate-950">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 sm:gap-4">
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            <span aria-hidden="true">♠</span> Solitaire
          </h1>
          <p className="text-sm text-emerald-100/70">
            Klondike · Click or drag a card to move it
          </p>
        </header>

        <Solitaire />

        <p className="text-center text-sm text-emerald-100/60">
          Click a card, then a destination. Double-click to send it to its
          foundation. Press Escape to cancel.
        </p>
      </div>
    </main>
  );
}
