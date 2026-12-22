"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { EllipsisIcon } from "@/components/icons";
import { Latex } from "@/components/math";
import {
  type CardSymbol,
  SymbolCard,
  SymbolMeta,
} from "@/components/symbol-card";
import type { SymbolViewMode } from "@/lib/symbol-display";

export type SymbolListItem = CardSymbol & { id: number };

const COMPACT_FORMULA_MAX_WIDTH = 140;
const MIN_WIDE_SCALE = 0.8;
const FORMULA_CLASS = "text-[19px]";

export function SymbolList<T extends SymbolListItem>({
  symbols,
  view,
  onSelect,
  renderActions,
}: {
  symbols: T[];
  view: SymbolViewMode;
  onSelect: (symbol: T) => void;
  renderActions?: (symbol: T) => ReactNode;
}) {
  if (view === "cards") {
    return (
      <ul className="grid gap-3 sm:grid-cols-2">
        {symbols.map((symbol) => (
          <SymbolCard
            key={symbol.id}
            symbol={symbol}
            onSelect={() => onSelect(symbol)}
            actions={renderActions?.(symbol)}
          />
        ))}
      </ul>
    );
  }

  return (
    <ul className="space-y-2">
      {symbols.map((symbol) => (
        <SymbolRow
          key={symbol.id}
          symbol={symbol}
          onSelect={() => onSelect(symbol)}
          actions={renderActions?.(symbol)}
        />
      ))}
    </ul>
  );
}

function SymbolRow<T extends SymbolListItem>({
  symbol,
  onSelect,
  actions,
}: {
  symbol: T;
  onSelect: () => void;
  actions?: ReactNode;
}) {
  const [layout, setLayout] = useState<"compact" | "wide">("wide");
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  const [copied, setCopied] = useState(false);
  const formulaRef = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<HTMLButtonElement>(null);
  const copiedTimerRef = useRef<number | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-observe when the formula node moves between layouts or its LaTeX changes
  useEffect(() => {
    const formula = formulaRef.current;
    if (!formula) return;

    function measure() {
      const element = formulaRef.current;
      if (!element) return;
      const width = Math.ceil(element.offsetWidth);
      const height = Math.ceil(element.offsetHeight);
      if (!width || !height) return;
      setNaturalSize((prev) =>
        prev.width === width && prev.height === height
          ? prev
          : { width, height },
      );
      const nextLayout =
        width <= COMPACT_FORMULA_MAX_WIDTH ? "compact" : "wide";
      setLayout((prev) => (prev === nextLayout ? prev : nextLayout));
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(formula);
    window.addEventListener("resize", measure);
    const fonts = document.fonts;
    let cancelled = false;
    fonts?.ready.then(() => {
      if (!cancelled) measure();
    });
    fonts?.addEventListener?.("loadingdone", measure);
    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener("resize", measure);
      fonts?.removeEventListener?.("loadingdone", measure);
    };
  }, [symbol.latex, layout]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when layout or LaTeX changes
  useEffect(() => {
    if (layout !== "wide") {
      setScale(1);
      return;
    }
    const frame = frameRef.current;
    const formula = formulaRef.current;
    if (!frame || !formula) return;

    function updateScale() {
      const element = formulaRef.current;
      const container = frameRef.current;
      if (!element || !container) return;
      const width = element.offsetWidth;
      const available = container.clientWidth;
      if (!width || !available) return;
      const next = Math.min(1, Math.max(MIN_WIDE_SCALE, available / width));
      setScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    }

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(frame);
    observer.observe(formula);
    window.addEventListener("resize", updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [layout, symbol.latex]);

  useEffect(
    () => () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    },
    [],
  );

  function markCopied() {
    setCopied(true);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
  }

  async function copyLatex() {
    await navigator.clipboard.writeText(symbol.latex);
    markCopied();
  }

  const copyButton = (
    <CopyButton
      text={symbol.latex}
      label={`Копировать LaTeX: ${symbol.name}`}
      tooltip={`Копировать LaTeX: ${symbol.name}\n${symbol.latex}`}
      copied={copied}
      onCopied={markCopied}
      className="bg-white dark:bg-zinc-900"
    />
  );

  const copiedBadge = copied ? (
    <output className="pointer-events-none absolute right-full top-1/2 z-30 mr-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-zinc-900 px-2 py-1 text-xs font-medium text-white shadow-md dark:bg-zinc-100 dark:text-zinc-900">
      Скопировано
    </output>
  ) : null;

  if (layout === "compact") {
    return (
      <li className="group symbol-row relative rounded-lg border border-zinc-200 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">
        <button
          type="button"
          onClick={onSelect}
          aria-label={`Открыть ${symbol.name}`}
          className="absolute inset-0 z-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
        />
        <div className="pointer-events-none relative z-10 flex h-[54px] items-center gap-2 px-2 sm:gap-3 sm:px-3">
          <button
            type="button"
            onClick={() => void copyLatex()}
            aria-label={`Скопировать LaTeX: ${symbol.name}`}
            className="pointer-events-auto flex h-full w-[140px] shrink-0 cursor-copy items-center overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
          >
            <span
              ref={formulaRef}
              className={`block w-max shrink-0 whitespace-nowrap ${FORMULA_CLASS}`}
            >
              <Latex latex={symbol.latex} />
            </span>
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <span
                className="min-w-0 truncate font-medium"
                title={symbol.name}
              >
                {symbol.name}
              </span>
              <CompactMeta symbol={symbol} />
            </span>
            <span
              className="w-12 shrink-0 truncate text-sm text-zinc-600 sm:w-24 dark:text-zinc-400"
              title={symbol.unit ?? undefined}
            >
              {symbol.unit ?? ""}
            </span>
          </div>
          <div className="pointer-events-auto relative flex shrink-0 items-center gap-1">
            {copiedBadge}
            <RowActions actions={actions} />
            {copyButton}
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className="group symbol-row relative rounded-lg border border-zinc-200 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">
      <button
        type="button"
        onClick={onSelect}
        aria-label={`Открыть ${symbol.name}`}
        className="absolute inset-0 z-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      />
      <div className="pointer-events-none relative z-10 space-y-2 p-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="break-words font-medium">{symbol.name}</p>
            <SymbolMeta symbol={symbol} />
          </div>
          <div className="pointer-events-auto relative flex shrink-0 items-center gap-1">
            {copiedBadge}
            <RowActions actions={actions} />
            {copyButton}
          </div>
        </div>
        <button
          ref={frameRef}
          type="button"
          onClick={() => void copyLatex()}
          className="custom-scroll pointer-events-auto block w-full cursor-copy overflow-x-auto overflow-y-hidden py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
        >
          <span
            className="relative block"
            style={
              naturalSize.width > 0
                ? {
                    width: naturalSize.width * scale,
                    height: naturalSize.height * scale,
                  }
                : undefined
            }
          >
            <span
              ref={formulaRef}
              className={`${naturalSize.width > 0 ? "absolute left-0 top-0" : ""} block w-max shrink-0 whitespace-nowrap ${FORMULA_CLASS}`}
              style={
                naturalSize.width > 0
                  ? {
                      transform: `scale(${scale})`,
                      transformOrigin: "top left",
                    }
                  : undefined
              }
            >
              <Latex latex={symbol.latex} />
            </span>
          </span>
        </button>
      </div>
    </li>
  );
}

function CompactMeta({ symbol }: { symbol: CardSymbol }) {
  if (!symbol.section?.name && symbol.tags.length === 0) return null;
  return (
    <span className="symbol-row-meta min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-xs text-zinc-500 dark:text-zinc-400">
      {symbol.section?.name && (
        <span className="inline-flex shrink-0 items-center gap-1">
          {symbol.section.color && (
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: symbol.section.color }}
            />
          )}
          <span className="max-w-36 truncate">{symbol.section.name}</span>
        </span>
      )}
      {symbol.tags.map((tag) => (
        <span
          key={tag}
          className="shrink-0 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[11px] leading-none text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
        >
          {tag}
        </span>
      ))}
    </span>
  );
}

function RowActions({ actions }: { actions?: ReactNode }) {
  const [isTouch, setIsTouch] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(hover: none), (pointer: coarse)");
    const update = () => setIsTouch(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  if (!actions) return null;

  if (!isTouch) {
    return (
      <div className="symbol-row-actions absolute right-10 top-1/2 z-20 flex -translate-y-1/2 items-center gap-1 rounded-md bg-white px-1 py-0.5 shadow-sm sm:static sm:right-auto sm:top-auto sm:translate-y-0 sm:bg-transparent sm:p-0 sm:shadow-none dark:bg-zinc-950">
        {actions}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative flex shrink-0 items-center">
      <button
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-label="Другие действия"
        aria-expanded={menuOpen}
        title="Другие действия"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      >
        <EllipsisIcon />
      </button>
      <div
        className={
          menuOpen
            ? "absolute right-0 top-full z-30 mt-1 flex items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
            : "hidden"
        }
        onClickCapture={() => setMenuOpen(false)}
      >
        {actions}
      </div>
    </div>
  );
}
