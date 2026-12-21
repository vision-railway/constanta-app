import type { ReactNode } from "react";
import {
  EllipsisIcon,
  OperatorIcon,
  PiIcon,
  RulerIcon,
  TagIcon,
  VariableIcon,
} from "@/components/icons";
import type { symbolKinds } from "@/lib/validation/symbols";

type SymbolKind = (typeof symbolKinds)[number];

const kindIcons: Record<
  SymbolKind,
  (props: { className?: string }) => ReactNode
> = {
  constant: PiIcon,
  variable: VariableIcon,
  label: TagIcon,
  operator: OperatorIcon,
  unit: RulerIcon,
  other: EllipsisIcon,
};

export function SymbolKindIcon({
  kind,
  className = "size-3.5",
}: {
  kind: SymbolKind;
  className?: string;
}) {
  const Icon = kindIcons[kind];
  return <Icon className={className} />;
}
