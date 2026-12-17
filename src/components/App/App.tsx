import { Solitaire } from '../Solitaire';

export function App() {
  return (
    <main className="flex min-h-dvh flex-col bg-linear-to-br from-emerald-900 via-emerald-800 to-emerald-950 p-2 text-emerald-50 dark:from-slate-950 dark:via-emerald-950 dark:to-slate-950">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-2 2xl:max-w-5xl">
        <header className="flex flex-wrap items-baseline justify-between 2xl:mt-2">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            <span aria-hidden="true">♠</span> Solitaire
          </h1>

          <p className="hidden text-sm text-emerald-100/70 sm:flex">
            Klondike ∙ Click or drag a card to move it
          </p>
        </header>

        <Solitaire />
      </div>
    </main>
  );
}
