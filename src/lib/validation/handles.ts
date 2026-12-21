import * as z from "zod";

const reservedHandles = new Set([
  "admin",
  "api",
  "new",
  "login",
  "signup",
  "auth",
  "settings",
]);

export const handleSchema = z
  .string()
  .trim()
  .min(2, { error: "Логин или адрес: не короче 2 символов." })
  .max(50, { error: "Логин или адрес: не длиннее 50 символов." })
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    error:
      "Только строчные латинские буквы, цифры и дефис; дефис не в начале, не в конце и не подряд.",
  })
  .refine((value) => !reservedHandles.has(value), {
    error: "Это имя зарезервировано.",
  });
