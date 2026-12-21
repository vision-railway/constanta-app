import * as z from "zod";
import { handleSchema } from "@/lib/validation/handles";

const email = z
  .string()
  .trim()
  .pipe(z.email({ error: "Введите корректный email." }));
const password = z
  .string()
  .min(6, { error: "Пароль должен быть не короче 6 символов." })
  .max(72, { error: "Пароль должен быть не длиннее 72 символов." });

const passwordsMatch = {
  check: (data: { password: string; confirmPassword: string }) =>
    data.password === data.confirmPassword,
  error: { message: "Пароли не совпадают.", path: ["confirmPassword"] },
};

export const signInSchema = z.object({
  email,
  password,
});

export const signUpSchema = z
  .object({
    username: handleSchema,
    email,
    password,
    confirmPassword: password,
  })
  .refine(passwordsMatch.check, passwordsMatch.error);

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z
  .object({
    password,
    confirmPassword: password,
  })
  .refine(passwordsMatch.check, passwordsMatch.error);
