import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold">Регистрация в Constanta</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Личное пространство создастся автоматически
          </p>
        </div>
        <AuthForm mode="signup" />
      </div>
    </main>
  );
}
