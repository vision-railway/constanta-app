"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "@/components/icons";

const dialogStack: symbol[] = [];

export function Dialog({
  children,
  onClose,
  labelledBy,
  panelClassName = "max-w-lg",
  variant = "dialog",
}: {
  children: ReactNode;
  onClose: () => void;
  labelledBy?: string;
  panelClassName?: string;
  variant?: "dialog" | "drawer";
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const token = Symbol("dialog");
    dialogStack.push(token);
    const previousFocus = document.activeElement as HTMLElement | null;
    const restoreFocus = Boolean(previousFocus?.matches(":focus-visible"));
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) {
      panel.focus();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && dialogStack.at(-1) === token) {
        closeRef.current();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      const index = dialogStack.indexOf(token);
      if (index !== -1) dialogStack.splice(index, 1);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (restoreFocus && previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const content = (
    <div
      className={
        variant === "drawer"
          ? "fixed inset-0 z-50 flex justify-end"
          : "fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8"
      }
    >
      <button
        type="button"
        aria-label="Закрыть"
        onClick={() => closeRef.current()}
        className="fixed inset-0 cursor-default bg-black/50"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={
          variant === "drawer"
            ? "filter-drawer-in relative z-10 flex h-dvh w-full flex-col overflow-hidden bg-white shadow-2xl outline-none dark:bg-zinc-950"
            : `relative z-10 w-full ${panelClassName} rounded-xl bg-white p-6 shadow-xl outline-none dark:bg-zinc-900`
        }
      >
        <button
          type="button"
          onClick={() => closeRef.current()}
          aria-label="Закрыть"
          className="absolute right-4 top-4 inline-flex size-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <XIcon />
        </button>
        {children}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(content, document.body);
}
