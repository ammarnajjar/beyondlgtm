import Link from "next/link";

export default function ChallengeLayout({ children }: React.PropsWithChildren) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
      >
        ← Home
      </Link>
      {children}
    </div>
  );
}
