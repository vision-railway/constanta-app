"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { EllipsisIcon } from "@/components/icons";
import { Latex } from "@/components/math";
import { SymbolKindIcon } from "@/components/symbol-kind-icon";
import { symbolKindLabels, type symbolKinds } from "@/lib/validation/symbols";

type SymbolKind = (typeof symbolKinds)[number];

const MIN_SCALE = 0.8;
const FORMULA_CLASS = "text-[19px]";

export type CardSymbol = {
  latex: string;
  name: string;
  kind: SymbolKind | null;
  value: string | null;
  unit: string | null;
  section: { name: string; color: string | null } | null;
  tags: string[];
};

export function SymbolCard({
  symbol,
  onSelect,
  actions,
}: {
  symbol: CardSymbol;
  onSelect: () => void;
  actions?: ReactNode;
}) {
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  const [copied, setCopied] = useState(false);
  const formulaRef = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<HTMLButtonElement>(null);
  const copiedTimerRef = useRef<number | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-observe when LaTeX changes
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
  }, [symbol.latex]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when LaTeX changes
  useEffect(() => {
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
      const next = Math.min(1, Math.max(MIN_SCALE, available / width));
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
  }, [symbol.latex]);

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
            {copied && (
              <output className="pointer-events-none absolute right-full top-1/2 z-30 mr-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-zinc-900 px-2 py-1 text-xs font-medium text-white shadow-md dark:bg-zinc-100 dark:text-zinc-900">
                Скопировано
              </output>
            )}
            <RowActions actions={actions} />
            <CopyButton
              text={symbol.latex}
              label={`Копировать LaTeX: ${symbol.name}`}
              tooltip={`Копировать LaTeX: ${symbol.name}\n${symbol.latex}`}
              copied={copied}
              onCopied={markCopied}
              className="bg-white dark:bg-zinc-900"
            />
          </div>
        </div>
        <button
          ref={frameRef}
          type="button"
          onClick={onSelect}
          className="custom-scroll pointer-events-auto block w-full cursor-default overflow-x-auto overflow-y-hidden py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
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
              <Latex
                latex={symbol.latex}
                display
                className="[&_.katex-display]:m-0"
              />
            </span>
          </span>
        </button>
      </div>
    </li>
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

export function SymbolMeta({ symbol }: { symbol: CardSymbol }) {
  return (
    <>
      {(symbol.section?.name || symbol.kind) && (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-zinc-600 dark:text-zinc-400">
          {symbol.section?.name && (
            <span className="inline-flex items-center gap-1.5">
              {symbol.section.color && (
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: symbol.section.color }}
                />
              )}
              {symbol.section.name}
            </span>
          )}
          {symbol.section?.name && symbol.kind && (
            <span aria-hidden="true">·</span>
          )}
          {symbol.kind && (
            <span className="inline-flex items-center gap-1">
              <SymbolKindIcon kind={symbol.kind} />
              {symbolKindLabels[symbol.kind]}
            </span>
          )}
        </p>
      )}
      {(symbol.value || symbol.unit) && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {[symbol.value, symbol.unit].filter(Boolean).join(" ")}
        </p>
      )}
      {symbol.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {symbol.tags.map((name) => (
            <span
              key={name}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {name}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
