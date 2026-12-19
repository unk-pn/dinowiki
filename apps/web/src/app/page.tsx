import { ApiHealthCheck } from './api-health-check';

export default function Home() {
  return (
    <main className="flex flex-1 items-center bg-stone-50 px-6 py-16 font-sans text-stone-900 sm:px-10 dark:bg-stone-950 dark:text-stone-100">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <header className="border-t-2 border-emerald-700 pt-7 dark:border-emerald-400">
          <h1 className="text-6xl font-semibold tracking-tight sm:text-8xl">
            DinoWiki
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-stone-600 sm:text-xl dark:text-stone-300">
            An open-source encyclopedia of dinosaurs and the prehistoric world.
          </p>
        </header>

        <section
          aria-labelledby="api-heading"
          className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900"
        >
          <h2 id="api-heading" className="text-xl font-semibold tracking-tight">
            API connection
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
            Verify that the frontend can reach the DinoWiki API.
          </p>
          <ApiHealthCheck />
        </section>
      </div>
    </main>
  );
}
