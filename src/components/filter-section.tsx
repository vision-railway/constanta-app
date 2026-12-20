"use client";

import { type ReactNode, useId, useState } from "react";
import { ChevronDownIcon } from "@/components/icons";

export function FilterSection({
  title,
  active = false,
  defaultOpen = true,
  children,
}: {
  title: string;
  active?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <section className="border-t border-filter-line pt-4 first:border-t-0 first:pt-0">
      <h3>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={contentId}
          className={`flex w-full items-center justify-between gap-2 rounded-md py-1 text-left text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            active ? "text-accent-text" : "text-current hover:text-zinc-500"
          }`}
        >
          <span>{title}</span>
          <ChevronDownIcon
            className={`size-4 shrink-0 transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </h3>
      <div
        id={contentId}
        aria-hidden={!open}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-2">{children}</div>
        </div>
      </div>
    </section>
  );
}
