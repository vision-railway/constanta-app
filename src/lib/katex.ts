import katex from "katex";

export function renderLatex(latex: string, displayMode = false) {
  try {
    const html = katex.renderToString(latex, {
      displayMode,
      throwOnError: true,
      strict: false,
    });
    return { html };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Ошибка LaTeX",
    };
  }
}
