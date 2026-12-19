import { renderLatex } from "@/lib/katex";

export function Latex({
  latex,
  display = false,
  className,
}: {
  latex: string;
  display?: boolean;
  className?: string;
}) {
  const result = renderLatex(latex, display);

  if ("error" in result) {
    return (
      <code
        title={result.error}
        className={`${className ?? ""} rounded bg-red-50 px-1 font-mono text-sm text-red-700 dark:bg-red-950 dark:text-red-300`}
      >
        {latex}
      </code>
    );
  }

  return (
    <span
      className={className}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: KaTeX escapes its input and trust is off by default.
      dangerouslySetInnerHTML={{ __html: result.html }}
    />
  );
}
