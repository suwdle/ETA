import { LoginForm } from "@/app/login/login-form";

export default function LoginPage() {
  return (
    <section className="mx-auto max-w-md space-y-6 py-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase text-primary">ACCOUNT</p>
        <h1 className="text-2xl font-semibold">로그인</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          이메일과 비밀번호로 로그인하거나 새 계정을 만들 수 있습니다.
        </p>
      </header>
      <LoginForm />
    </section>
  );
}
