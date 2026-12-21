"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const baseClass =
  "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm transition-colors";
const activeClass =
  "border-zinc-900 font-medium text-zinc-900 dark:border-zinc-100 dark:text-zinc-100";
const idleClass =
  "border-transparent text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100";

export function WorkspaceNav({
  slug,
  canEdit,
  showSettings,
}: {
  slug: string;
  canEdit: boolean;
  showSettings: boolean;
}) {
  const pathname = usePathname();
  const base = `/w/${slug}`;
  const items: { href: string; label: string; active: boolean }[] = [
    { href: base, label: "Символы", active: pathname === base },
    {
      href: `${base}/collections`,
      label: "Коллекции",
      active: pathname.startsWith(`${base}/collections`),
    },
    ...(canEdit
      ? [
          {
            href: `${base}/sections`,
            label: "Разделы",
            active: pathname === `${base}/sections`,
          },
          {
            href: `${base}/tags`,
            label: "Теги",
            active: pathname === `${base}/tags`,
          },
        ]
      : []),
    ...(showSettings
      ? [
          {
            href: `${base}/settings`,
            label: "Настройки",
            active: pathname.startsWith(`${base}/settings`),
          },
        ]
      : []),
  ];

  return (
    <nav
      aria-label="Навигация по пространству"
      className="mb-6 flex gap-1 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`${baseClass} ${item.active ? activeClass : idleClass}`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
