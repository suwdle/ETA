import { LoginForm } from "@/app/login/login-form";

export default function LoginPage() {
  return (
    <section className="mx-auto max-w-md space-y-6 py-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase text-primary">ACCOUNT</p>
        <h1 className="text-2xl font-semibold">로그인</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          이메일로 전송된 일회용 인증 코드로 로그인하세요. 처음 로그인하면 계정이 만들어집니다.
        </p>
      </header>
      <LoginForm />
    </section>
  );
}
