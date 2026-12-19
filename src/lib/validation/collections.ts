import * as z from "zod";

export const collectionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Введите название." })
    .max(100, { error: "Название должно быть не длиннее 100 символов." }),
  description: z
    .string()
    .trim()
    .max(2000, { error: "Описание должно быть не длиннее 2000 символов." }),
  visibility: z.enum(["private", "public"], {
    error: "Некорректная видимость.",
  }),
});
