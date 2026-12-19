import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-center text-2xl font-semibold">
          Регистрация в Constanta
        </h1>
        <AuthForm mode="signup" />
      </div>
    </main>
  );
}
