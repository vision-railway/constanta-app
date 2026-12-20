"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";

export type AuthFormState =
  | {
      errors?: {
        username?: string[];
        email?: string[];
        password?: string[];
        confirmPassword?: string[];
      };
      message?: string;
      success?: string;
    }
  | undefined;

export async function signIn(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { message: "Неверный email или пароль." };
  }

  redirect("/");
}

export async function signUp(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const origin = (await headers()).get("origin");
  if (!origin) {
    return { message: "Не удалось определить адрес сайта." };
  }

  const supabase = await createClient();
  const pattern = parsed.data.username.replace(/[\\%_]/g, "\\$&");
  const { data: existing, error: checkError } = await supabase
    .from("profiles")
    .select("id")
    .ilike("username", pattern)
    .limit(1)
    .maybeSingle();

  if (checkError) {
    return { message: "Не удалось проверить логин. Попробуйте ещё раз." };
  }
  if (existing) {
    return { errors: { username: ["Логин уже занят."] } };
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { username: parsed.data.username },
      emailRedirectTo: `${origin}/auth/confirm`,
    },
  });

  if (error) {
    return {
      message:
        error.code === "user_already_exists"
          ? "Пользователь с таким email уже зарегистрирован."
          : "Не удалось зарегистрироваться. Попробуйте ещё раз.",
    };
  }

  if (data.session) {
    redirect("/");
  }

  return {
    success:
      "Аккаунт создан. Проверьте почту и перейдите по ссылке для подтверждения.",
  };
}

export async function requestPasswordReset(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const origin = (await headers()).get("origin");
  if (!origin) {
    return { message: "Не удалось определить адрес сайта." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo: `${origin}/auth/confirm?next=/reset-password` },
  );

  if (error) {
    return { message: "Не удалось отправить письмо. Попробуйте ещё раз." };
  }

  return {
    success:
      "Если аккаунт с таким email существует, мы отправили письмо со ссылкой для сброса пароля.",
  };
}

export async function updatePassword(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return {
      message:
        "Ссылка для сброса пароля недействительна или истекла. Запросите новую.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      message:
        "Не удалось обновить пароль. Попробуйте ещё раз или запросите новую ссылку.",
    };
  }

  await supabase.auth.signOut();
  redirect("/login?reset=1");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/collections");
}
