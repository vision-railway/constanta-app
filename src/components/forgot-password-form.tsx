"use client";

import Link from "next/link";
import { type FormEvent, useActionState, useState } from "react";
import { z } from "zod";
import { type AuthFormState, requestPasswordReset } from "@/app/actions/auth";
import { forgotPasswordSchema } from "@/lib/validation/auth";

type FieldErrors = NonNullable<NonNullable<AuthFormState>["errors"]>;

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    requestPasswordReset,
    undefined,
  );
  const [email, setEmail] = useState("");
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [edited, setEdited] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const parsed = forgotPasswordSchema.safeParse({
      email: formData.get("email"),
    });

    setEdited(false);

    if (!parsed.success) {
      event.preventDefault();
      setClientErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }

    setClientErrors({});
  }

  const emailError =
    pending || edited
      ? undefined
      : (clientErrors.email?.[0] ?? state?.errors?.email?.[0]);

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
            setEdited(true);
          }}
          className="w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
        {emailError && <p className="text-sm text-red-600">{emailError}</p>}
      </div>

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
        {pending ? "Подождите…" : "Отправить ссылку"}
      </button>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        Вспомнили пароль?{" "}
        <Link href="/login" className="underline">
          Войти
        </Link>
      </p>
    </form>
  );
}
