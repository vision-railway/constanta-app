import * as z from "zod";

export const taxonomySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Введите название." })
    .max(100, { error: "Название должно быть не длиннее 100 символов." }),
  color: z
    .string()
    .trim()
    .refine((value) => value === "" || /^#[0-9a-fA-F]{6}$/.test(value), {
      error: "Некорректный цвет.",
    })
    .transform((value) => (value === "" ? null : value)),
});
