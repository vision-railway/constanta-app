import { ForgotPasswordForm } from "@/components/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold">Восстановление пароля</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Укажите email, и мы пришлём ссылку для сброса пароля
          </p>
        </div>
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
