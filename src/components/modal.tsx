"use client";

import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

export function Modal({
  children,
  path,
}: {
  children: ReactNode;
  path?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const visible = !path || pathname === path;

  useEffect(() => {
    if (!visible) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") router.back();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, visible]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8"
    >
      <button
        type="button"
        aria-label="Закрыть"
        onClick={() => router.back()}
        className="fixed inset-0 cursor-default bg-black/50"
      />
      <div className="relative z-10 w-full max-w-2xl rounded-xl bg-white p-6 pt-12 shadow-xl dark:bg-zinc-900">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Закрыть"
          className="absolute right-4 top-4 rounded-md px-2 py-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}
