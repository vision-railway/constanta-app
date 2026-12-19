"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export type WorkspaceNavSection = {
  id: string;
  name: string;
  color: string | null;
  count: number;
};

export type WorkspaceNavWorkspace = {
  id: string;
  name: string;
  slug: string;
  is_official: boolean;
};

export type WorkspaceNavProps = {
  slug: string;
  canEdit: boolean;
  sections: WorkspaceNavSection[];
  workspaces: WorkspaceNavWorkspace[];
  counts: {
    symbols: number;
    favorites: number;
    collections: number;
  };
};

const itemClass = (active: boolean) =>
  `flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
    active
      ? "bg-zinc-100 font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
      : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
  }`;

function Count({ value }: { value: number }) {
  return (
    <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
      {value}
    </span>
  );
}

function GroupTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="px-2.5 pb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
      {children}
    </h2>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase()).join("") || "?";
}

function NavContent({
  slug,
  canEdit,
  sections,
  workspaces,
  counts,
}: WorkspaceNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const base = `/w/${slug}`;
  const onList = pathname === base;
  const sectionParams = onList ? searchParams.getAll("section") : [];
  const activeSection =
    sectionParams.length === 1 && sectionParams[0] ? sectionParams[0] : null;
  const favoritesActive = onList && searchParams.get("favorites") === "1";
  const allActive = onList && sectionParams.length === 0 && !favoritesActive;
  const collectionsActive = pathname.startsWith(`${base}/collections`);
  const sectionsActive = pathname === `${base}/sections`;
  const tagsActive = pathname === `${base}/tags`;

  return (
    <nav aria-label="Навигация по пространству" className="space-y-5">
      <div className="space-y-0.5">
        <GroupTitle>Пространства</GroupTitle>
        {workspaces.length > 0 ? (
          <div className="max-h-48 space-y-0.5 overflow-y-auto overscroll-contain pr-0.5">
            {workspaces.map((workspace) => {
              const active = workspace.slug === slug;
              return (
                <Link
                  key={workspace.id}
                  href={`/w/${workspace.slug}`}
                  aria-current={active ? "page" : undefined}
                  className={itemClass(active)}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`flex size-5 shrink-0 items-center justify-center rounded text-[10px] font-semibold ${
                        workspace.is_official
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                          : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {initials(workspace.name)}
                    </span>
                    <span className="truncate">{workspace.name}</span>
                  </span>
                  {workspace.is_official && (
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-zinc-500">
                      оф.
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="px-2.5 py-1 text-xs text-zinc-500">
            Командных пространств пока нет.
          </p>
        )}
      </div>

      <div className="space-y-0.5">
        <GroupTitle>Пространство</GroupTitle>
        <Link
          href={base}
          aria-current={allActive ? "page" : undefined}
          className={itemClass(allActive)}
        >
          <span>Все символы</span>
          <Count value={counts.symbols} />
        </Link>
        <Link
          href={`${base}?favorites=1`}
          aria-current={favoritesActive ? "page" : undefined}
          className={itemClass(favoritesActive)}
        >
          <span>Избранное</span>
          <Count value={counts.favorites} />
        </Link>
        <Link
          href={`${base}/collections`}
          aria-current={collectionsActive ? "page" : undefined}
          className={itemClass(collectionsActive)}
        >
          <span>Коллекции</span>
          <Count value={counts.collections} />
        </Link>
      </div>

      <div className="space-y-0.5">
        <GroupTitle>Разделы</GroupTitle>
        {sections.length > 0 ? (
          sections.map((section) => {
            const active = activeSection === section.name;
            return (
              <Link
                key={section.id}
                href={`${base}?section=${encodeURIComponent(section.name)}`}
                aria-current={active ? "page" : undefined}
                className={itemClass(active)}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: section.color ?? "#a1a1aa",
                    }}
                  />
                  <span className="truncate">{section.name}</span>
                </span>
                <Count value={section.count} />
              </Link>
            );
          })
        ) : (
          <p className="px-2.5 py-1 text-xs text-zinc-500">
            Разделов пока нет.
          </p>
        )}
      </div>

      {canEdit && (
        <div className="space-y-0.5">
          <GroupTitle>Управление</GroupTitle>
          <Link
            href={`${base}/sections`}
            aria-current={sectionsActive ? "page" : undefined}
            className={itemClass(sectionsActive)}
          >
            Разделы
          </Link>
          <Link
            href={`${base}/tags`}
            aria-current={tagsActive ? "page" : undefined}
            className={itemClass(tagsActive)}
          >
            Теги
          </Link>
        </div>
      )}
    </nav>
  );
}

export function WorkspaceSidebar(props: WorkspaceNavProps) {
  return (
    <>
      <details className="group rounded-lg border border-zinc-200 lg:hidden dark:border-zinc-800">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-medium">
          <span>Разделы и навигация</span>
          <span
            aria-hidden="true"
            className="text-zinc-500 transition-transform group-open:rotate-180"
          >
            ▾
          </span>
        </summary>
        <div className="border-t border-zinc-200 p-2 dark:border-zinc-800">
          <NavContent {...props} />
        </div>
      </details>
      <aside className="hidden w-64 shrink-0 lg:order-last lg:block">
        <div className="sticky top-6">
          <NavContent {...props} />
        </div>
      </aside>
    </>
  );
}
