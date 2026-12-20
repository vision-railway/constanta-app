"use client";

import { type FormEvent, useActionState, useState } from "react";
import { z } from "zod";
import { type AuthFormState, updatePassword } from "@/app/actions/auth";
import { resetPasswordSchema } from "@/lib/validation/auth";

type FieldErrors = NonNullable<NonNullable<AuthFormState>["errors"]>;
type FieldName = "password" | "confirmPassword";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    updatePassword,
    undefined,
  );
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
    const parsed = resetPasswordSchema.safeParse({
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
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
        <label htmlFor="password" className="block text-sm font-medium">
          Новый пароль
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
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

      <div className="space-y-1">
        <label htmlFor="confirmPassword" className="block text-sm font-medium">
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

      {state?.message && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        {pending ? "Подождите…" : "Сохранить новый пароль"}
      </button>
    </form>
  );
}
