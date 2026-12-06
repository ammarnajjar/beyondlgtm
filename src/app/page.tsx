export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-center py-32 px-6 sm:px-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
          BeyondLGTM
        </h1>
        <p className="mt-6 max-w-lg text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Engineering judgment practice through realistic technical challenges.
        </p>
        <a
          href="/login"
          className="mt-8 inline-flex h-12 items-center justify-center rounded-lg bg-primary px-8 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
        >
          Sign in
        </a>
      </main>
    </div>
  );
}
