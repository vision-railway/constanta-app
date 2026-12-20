import Link from "next/link";
import type { ReactNode } from "react";

export function CollectionList({ children }: { children: ReactNode }) {
  return <ul className="space-y-3">{children}</ul>;
}

export function CollectionCard({
  href,
  name,
  badge,
  description,
  meta,
  actions,
}: {
  href: string;
  name: string;
  badge?: ReactNode;
  description?: string | null;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">
      <Link href={href} className="min-w-0 flex-1 basis-64">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{name}</p>
          {badge}
        </div>
        {description && (
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {description}
          </p>
        )}
        {meta && (
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {meta}
          </p>
        )}
      </Link>
      {actions && (
        <div className="flex flex-wrap items-start gap-2">{actions}</div>
      )}
    </li>
  );
}

export function CollectionBadge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
      {children}
    </span>
  );
}

export function CollectionSearchForm({
  action,
  query,
  label,
  placeholder,
}: {
  action: string;
  query: string;
  label: string;
  placeholder: string;
}) {
  return (
    <form
      action={action}
      method="get"
      className="flex flex-wrap items-center gap-2"
    >
      <input
        name="q"
        type="search"
        defaultValue={query}
        aria-label={label}
        placeholder={placeholder}
        className="min-w-48 flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
      />
      <button
        type="submit"
        className="rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
      >
        Найти
      </button>
      {query && (
        <Link
          href={action}
          className="px-2 text-sm text-zinc-600 hover:underline dark:text-zinc-400"
        >
          Сбросить
        </Link>
      )}
    </form>
  );
}

export function collectionEmptyMessage(query: string, empty: string) {
  return query ? `По запросу «${query}» ничего не найдено.` : empty;
}
