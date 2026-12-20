import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { createClient } from "@/lib/supabase/server";

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}

async function ResetPasswordContent() {
  const supabase = await createClient();
  const { data: claimsData, error } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (error || !userId) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-4 text-center">
          <h1 className="text-2xl font-semibold">Ссылка недействительна</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Ссылка для сброса пароля истекла или уже была использована.
          </p>
          <div className="flex flex-col gap-2 text-sm">
            <Link href="/forgot-password" className="underline">
              Запросить новую ссылку
            </Link>
            <Link href="/login" className="underline">
              Вернуться ко входу
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold">Новый пароль</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Придумайте новый пароль для входа в Constanta
          </p>
        </div>
        <ResetPasswordForm />
      </div>
    </main>
  );
}
