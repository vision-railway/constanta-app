import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold">Вход в Constanta</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Справочник физических символов и констант
          </p>
        </div>
        <Suspense fallback={null}>
          <ResetNotice searchParams={searchParams} />
        </Suspense>
        <AuthForm mode="login" />
      </div>
    </main>
  );
}

async function ResetNotice({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { reset } = await searchParams;

  if (!reset) return null;

  return (
    <output className="block text-center text-sm text-emerald-600">
      Пароль обновлён. Войдите с новым паролем.
    </output>
  );
}
