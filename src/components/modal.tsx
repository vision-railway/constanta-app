"use client";

import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Dialog } from "@/components/dialog";

export function Modal({
  children,
  path,
}: {
  children: ReactNode;
  path?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  if (path && pathname !== path) return null;

  return (
    <Dialog onClose={() => router.back()} panelClassName="max-w-2xl pt-12">
      {children}
    </Dialog>
  );
}
