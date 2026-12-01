"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function sendCode() {
    const normalizedEmail = email.trim().toLowerCase();
    setIsSubmitting(true);
    setErrorMessage("");
    setMessage("");

    try {
      const { error } = await createClient().auth.signInWithOtp({
        email: normalizedEmail,
        options: { shouldCreateUser: true },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setEmail(normalizedEmail);
      setStep("code");
      setMessage("이메일로 전송된 6자리 인증 코드를 입력해 주세요.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "인증 코드를 보내지 못했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setMessage("");

    try {
      const { error } = await createClient().auth.verifyOtp({
        email,
        token: code.trim(),
        type: "email",
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "인증 코드를 확인하지 못했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendCode();
  }

  return (
    <div className="space-y-4">
      {step === "email" ? (
        <form className="space-y-3" onSubmit={submitEmail}>
          <label className="block space-y-1.5 text-sm font-medium" htmlFor="login-email">
            이메일
            <input
              autoComplete="email"
              className="min-h-11 w-full rounded-lg border border-input bg-background px-3 font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              id="login-email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <button
            className="min-h-11 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "전송 중..." : "인증 코드 받기"}
          </button>
        </form>
      ) : (
        <form className="space-y-3" onSubmit={verifyCode}>
          <p className="text-sm text-muted-foreground">{email}</p>
          <label className="block space-y-1.5 text-sm font-medium" htmlFor="login-code">
            인증 코드
            <input
              autoComplete="one-time-code"
              className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-center text-lg tracking-[0.3em] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              id="login-code"
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              pattern="[0-9]{6}"
              required
              value={code}
            />
          </label>
          <button
            className="min-h-11 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "확인 중..." : "로그인"}
          </button>
          <div className="flex items-center justify-between text-sm">
            <button
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              disabled={isSubmitting}
              onClick={() => {
                setStep("email");
                setCode("");
                setMessage("");
                setErrorMessage("");
              }}
              type="button"
            >
              이메일 변경
            </button>
            <button
              className="text-primary underline-offset-4 hover:underline disabled:opacity-60"
              disabled={isSubmitting}
              onClick={() => void sendCode()}
              type="button"
            >
              코드 다시 받기
            </button>
          </div>
        </form>
      )}
      {message && <p aria-live="polite" className="text-sm text-muted-foreground">{message}</p>}
      {errorMessage && <p aria-live="polite" className="text-sm text-destructive">{errorMessage}</p>}
    </div>
  );
}
