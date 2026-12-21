import Link from "next/link";
import type { ReactNode } from "react";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
      {children}
    </main>
  );
}

export function PageLoading() {
  return (
    <PageShell>
      <p className="text-sm text-zinc-500">Загрузка…</p>
    </PageShell>
  );
}

export function PageHeader({
  title,
  badge,
  subtitle,
  description,
  back,
  right,
}: {
  title: string;
  badge?: ReactNode;
  subtitle?: string;
  description?: string;
  back?: { href: string; label: string };
  right?: ReactNode;
}) {
  return (
    <header className="mb-6 border-b border-zinc-200 pb-5 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            href="/"
            aria-label="Constanta"
            className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-900 hover:text-zinc-600 dark:text-zinc-100 dark:hover:text-zinc-300"
          >
            <span
              aria-hidden="true"
              className="flex size-5 items-center justify-center rounded bg-zinc-900 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              ∑
            </span>
            Constanta
          </Link>
          {back && (
            <p className="mt-2 text-sm">
              <Link
                href={back.href}
                className="text-zinc-600 hover:underline dark:text-zinc-400"
              >
                ← {back.label}
              </Link>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold">{title}</h1>
            {badge}
          </div>
          {subtitle && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {subtitle}
            </p>
          )}
          {description && (
            <p className="mt-1 max-w-2xl whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-400">
              {description}
            </p>
          )}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  );
}

export function LoginLink() {
  return (
    <Link
      href="/login"
      className="shrink-0 rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
    >
      Войти
    </Link>
  );
}
