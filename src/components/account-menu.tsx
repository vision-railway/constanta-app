"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { signOut } from "@/app/actions/auth";
import {
  BuildingIcon,
  FolderIcon,
  LayersIcon,
  LogOutIcon,
  SigmaIcon,
  StarIcon,
  TagIcon,
} from "@/components/icons";

export type AccountMenuSection = {
  id: string;
  name: string;
  color: string | null;
  count: number;
};

export type AccountMenuWorkspace = {
  slug: string;
  roleLabel: string;
  canEdit: boolean;
  sections: AccountMenuSection[];
  counts: {
    symbols: number;
    favorites: number;
    collections: number;
  };
};

export type AccountMenuProps = {
  username: string;
  workspace?: AccountMenuWorkspace;
};

const avatarColors = [
  "#be123c",
  "#c2410c",
  "#b45309",
  "#047857",
  "#0369a1",
  "#4338ca",
  "#7e22ce",
  "#a21caf",
];

function avatarInitials(username: string) {
  const words = username
    .trim()
    .split(/[._\-\s]+/)
    .filter(Boolean);
  if (words.length > 1) {
    return words
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  }
  return username.trim().slice(0, 2).toUpperCase() || "?";
}

function avatarColor(username: string) {
  let hash = 0;
  for (const char of username) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return avatarColors[hash % avatarColors.length];
}

const itemClass = (active: boolean) =>
  `flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
    active
      ? "bg-zinc-100 font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
      : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
  }`;

function GroupTitle({ children }: { children: ReactNode }) {
  return (
    <p className="px-2.5 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
      {children}
    </p>
  );
}

function MenuLink({
  href,
  icon,
  label,
  count,
  active = false,
  onNavigate,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  count?: number;
  active?: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={itemClass(active)}
    >
      <span className="flex size-4 shrink-0 items-center justify-center text-zinc-500 dark:text-zinc-400">
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && (
        <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
          {count}
        </span>
      )}
    </Link>
  );
}

function Avatar({ username }: { username: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
      style={{ backgroundColor: avatarColor(username) }}
    >
      {avatarInitials(username)}
    </span>
  );
}

export function AccountMenu({ username, workspace }: AccountMenuProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = `${pathname}?${search}`;
  const [lastLocation, setLastLocation] = useState(location);

  if (location !== lastLocation) {
    setLastLocation(location);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);
  const base = workspace ? `/w/${workspace.slug}` : null;
  const onList = base !== null && pathname === base;
  const sectionParams = onList ? searchParams.getAll("section") : [];
  const activeSection =
    sectionParams.length === 1 && sectionParams[0] ? sectionParams[0] : null;
  const favoritesActive = onList && searchParams.get("favorites") === "1";
  const allActive = onList && sectionParams.length === 0 && !favoritesActive;
  const collectionsActive =
    base !== null && pathname.startsWith(`${base}/collections`);
  const sectionsActive = base !== null && pathname === `${base}/sections`;
  const tagsActive = base !== null && pathname === `${base}/tags`;

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Меню пользователя ${username}`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="account-menu"
        className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold text-white shadow-sm ring-2 transition-shadow focus-visible:outline-none focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500 ${
          open
            ? "ring-zinc-400 dark:ring-zinc-500"
            : "ring-transparent hover:ring-zinc-300 dark:hover:ring-zinc-600"
        }`}
        style={{ backgroundColor: avatarColor(username) }}
      >
        {avatarInitials(username)}
      </button>

      {open && (
        <section
          id="account-menu"
          aria-label="Меню пользователя"
          className="absolute right-0 z-50 mt-2 max-h-[calc(100vh-5rem)] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-2 text-zinc-900 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <div className="flex items-center gap-3 px-2 py-2">
            <Avatar username={username} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{username}</p>
              <p className="truncate text-xs text-zinc-500">
                {workspace
                  ? `${workspace.roleLabel} · /${workspace.slug}`
                  : "Аккаунт"}
              </p>
            </div>
          </div>

          <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />

          <div className="space-y-0.5">
            <MenuLink
              href="/workspaces"
              icon={<BuildingIcon />}
              label="Пространства"
              active={!workspace}
              onNavigate={close}
            />
            {!workspace && (
              <MenuLink
                href="/"
                icon={<SigmaIcon />}
                label="Личное пространство"
                onNavigate={close}
              />
            )}
          </div>

          {workspace && base && (
            <>
              <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />

              <div className="space-y-0.5">
                <GroupTitle>Пространство</GroupTitle>
                <MenuLink
                  href={base}
                  icon={<SigmaIcon />}
                  label="Все символы"
                  count={workspace.counts.symbols}
                  active={allActive}
                  onNavigate={close}
                />
                <MenuLink
                  href={`${base}?favorites=1`}
                  icon={<StarIcon />}
                  label="Избранное"
                  count={workspace.counts.favorites}
                  active={favoritesActive}
                  onNavigate={close}
                />
                <MenuLink
                  href={`${base}/collections`}
                  icon={<FolderIcon />}
                  label="Коллекции"
                  count={workspace.counts.collections}
                  active={collectionsActive}
                  onNavigate={close}
                />
              </div>

              <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />

              <div className="space-y-0.5">
                <GroupTitle>Разделы</GroupTitle>
                {workspace.sections.length > 0 ? (
                  <div className="max-h-48 space-y-0.5 overflow-y-auto overscroll-contain pr-0.5">
                    {workspace.sections.map((section) => (
                      <MenuLink
                        key={section.id}
                        href={`${base}?section=${encodeURIComponent(section.name)}`}
                        icon={
                          <span
                            aria-hidden="true"
                            className="size-2 rounded-full"
                            style={{
                              backgroundColor: section.color ?? "#a1a1aa",
                            }}
                          />
                        }
                        label={section.name}
                        count={section.count}
                        active={activeSection === section.name}
                        onNavigate={close}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="px-2.5 py-1 text-xs text-zinc-500">
                    Разделов пока нет.
                  </p>
                )}
              </div>

              {workspace.canEdit && (
                <>
                  <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />

                  <div className="space-y-0.5">
                    <GroupTitle>Управление</GroupTitle>
                    <MenuLink
                      href={`${base}/sections`}
                      icon={<LayersIcon />}
                      label="Разделы"
                      active={sectionsActive}
                      onNavigate={close}
                    />
                    <MenuLink
                      href={`${base}/tags`}
                      icon={<TagIcon />}
                      label="Теги"
                      active={tagsActive}
                      onNavigate={close}
                    />
                  </div>
                </>
              )}
            </>
          )}

          <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />

          <form action={signOut}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <span className="flex size-4 shrink-0 items-center justify-center">
                <LogOutIcon />
              </span>
              Выйти
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
