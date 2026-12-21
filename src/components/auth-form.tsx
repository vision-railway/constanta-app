"use client";

import Link from "next/link";
import { type FormEvent, useActionState, useState } from "react";
import { z } from "zod";
import { type AuthFormState, signIn, signUp } from "@/app/actions/auth";
import { signInSchema, signUpSchema } from "@/lib/validation/auth";

type FieldErrors = NonNullable<NonNullable<AuthFormState>["errors"]>;
type FieldName = keyof FieldErrors;

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignUp = mode === "signup";
  const action = isSignUp ? signUp : signIn;
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    action,
    undefined,
  );
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [editedFields, setEditedFields] = useState<Set<FieldName>>(new Set());

  function clearFieldError(field: FieldName) {
    setClientErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev,
    );
    setEditedFields((prev) =>
      prev.has(field) ? prev : new Set(prev).add(field),
    );
  }

  function getFieldError(field: FieldName) {
    if (pending || editedFields.has(field)) return undefined;
    return clientErrors[field]?.[0] ?? state?.errors?.[field]?.[0];
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const parsed = isSignUp
      ? signUpSchema.safeParse({
          username: formData.get("username"),
          email: formData.get("email"),
          password: formData.get("password"),
          confirmPassword: formData.get("confirmPassword"),
        })
      : signInSchema.safeParse({
          email: formData.get("email"),
          password: formData.get("password"),
        });

    setEditedFields(new Set());

    if (!parsed.success) {
      event.preventDefault();
      setClientErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }

    setClientErrors({});
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4"
    >
      <div className="space-y-1">
        <label htmlFor="email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearFieldError("email");
          }}
          className={inputClass}
        />
        {getFieldError("email") && (
          <p className="text-sm text-red-600">{getFieldError("email")}</p>
        )}
      </div>

      {isSignUp && (
        <div className="space-y-1">
          <label htmlFor="username" className="block text-sm font-medium">
            Логин
          </label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            required
            maxLength={50}
            placeholder="Например, rain"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              clearFieldError("username");
            }}
            className={inputClass}
          />
          {getFieldError("username") ? (
            <p className="text-sm text-red-600">{getFieldError("username")}</p>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Строчные латинские буквы, цифры и дефис. Это же адрес личного
              пространства.
            </p>
          )}
        </div>
      )}

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="password" className="block text-sm font-medium">
            Пароль
          </label>
          {!isSignUp && (
            <Link
              href="/forgot-password"
              className="text-xs text-zinc-600 underline dark:text-zinc-400"
            >
              Забыли пароль?
            </Link>
          )}
        </div>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          required
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearFieldError("password");
          }}
          className={inputClass}
        />
        {getFieldError("password") && (
          <p className="text-sm text-red-600">{getFieldError("password")}</p>
        )}
      </div>

      {isSignUp && (
        <div className="space-y-1">
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium"
          >
            Повторите пароль
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              clearFieldError("confirmPassword");
            }}
            className={inputClass}
          />
          {getFieldError("confirmPassword") && (
            <p className="text-sm text-red-600">
              {getFieldError("confirmPassword")}
            </p>
          )}
        </div>
      )}

      {state?.message && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}
      {state?.success && (
        <output className="block text-sm text-emerald-600">
          {state.success}
        </output>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        {pending ? "Подождите…" : isSignUp ? "Зарегистрироваться" : "Войти"}
      </button>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        {isSignUp ? (
          <>
            Уже есть аккаунт?{" "}
            <Link href="/login" className="underline">
              Войти
            </Link>
          </>
        ) : (
          <>
            Нет аккаунта?{" "}
            <Link href="/signup" className="underline">
              Зарегистрироваться
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
