import * as z from "zod";

export const symbolKinds = [
  "constant",
  "variable",
  "label",
  "operator",
  "unit",
  "other",
] as const;

export const symbolKindLabels: Record<(typeof symbolKinds)[number], string> = {
  constant: "константа",
  variable: "переменная",
  label: "обозначение",
  operator: "оператор",
  unit: "единица",
  other: "другое",
};

export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseId(value: string) {
  if (!/^[1-9]\d{0,15}$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

export function parseAliases(value: string) {
  return value
    .split(/[,\n]/)
    .map((alias) => alias.trim())
    .filter(Boolean);
}

export const symbolSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Введите название." })
    .max(200, { error: "Название должно быть не длиннее 200 символов." }),
  latex: z
    .string()
    .trim()
    .min(1, { error: "Введите LaTeX-обозначение." })
    .max(2000, {
      error: "LaTeX-обозначение должно быть не длиннее 2000 символов.",
    }),
  kind: z
    .union([
      z.enum(symbolKinds, { error: "Некорректный тип символа." }),
      z.literal(""),
    ])
    .transform((value) => (value === "" ? null : value)),
  value: z
    .string()
    .trim()
    .max(200, { error: "Значение должно быть не длиннее 200 символов." }),
  unit: z.string().trim().max(100, {
    error: "Единица измерения должна быть не длиннее 100 символов.",
  }),
  notes_md: z
    .string()
    .max(50000, { error: "Заметки должны быть не длиннее 50 000 символов." }),
  section_id: z
    .string()
    .refine((value) => value === "" || parseId(value) !== null, {
      error: "Некорректный раздел.",
    })
    .transform((value) => (value === "" ? null : Number(value))),
  aliases: z.string().refine((value) => parseAliases(value).length <= 20, {
    error: "Не более 20 синонимов.",
  }),
  tag_names: z
    .array(
      z
        .string()
        .trim()
        .min(1, { error: "Название тега не может быть пустым." })
        .max(100, {
          error: "Название тега должно быть не длиннее 100 символов.",
        }),
    )
    .max(20, { error: "Не более 20 тегов." }),
});
