"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";

export function CopyButton({
  text,
  label = "Копировать",
  className = "",
  tooltip,
  copied: controlledCopied,
  onCopied,
}: {
  text: string;
  label?: string;
  className?: string;
  tooltip?: string;
  copied?: boolean;
  onCopied?: () => void;
}) {
  const [localCopied, setLocalCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  async function copy() {
    await navigator.clipboard.writeText(text);
    onCopied?.();
    if (controlledCopied === undefined) {
      setLocalCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setLocalCopied(false), 1500);
    }
  }

  const copied = controlledCopied ?? localCopied;
  const title = copied ? "Скопировано" : (tooltip ?? label);

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? "Скопировано" : label}
      title={title}
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${copied ? "text-emerald-600 dark:text-emerald-400" : ""} ${className}`}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </button>
  );
}
