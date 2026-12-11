"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup";

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setMessage("");
    setErrorMessage("");
    setPassword("");
    setConfirmPassword("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setMessage("");

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const client = createClient();
      if (mode === "signup") {
        if (password !== confirmPassword) {
          setErrorMessage("비밀번호가 서로 일치하지 않습니다.");
          return;
        }

        const { data, error } = await client.auth.signUp({
          email: normalizedEmail,
          password,
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (!data.session) {
          setMessage("가입 요청이 완료됐습니다. 이메일 확인이 필요한 설정인지 확인해 주세요.");
          return;
        }
      } else {
        const { error } = await client.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }
      }

      router.replace("/");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "인증을 완료하지 못했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const isSignup = mode === "signup";

  return (
    <div className="hud-panel space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-2 rounded-lg bg-muted p-1">
        <button
          aria-pressed={!isSignup}
          className={`min-h-11 rounded-md px-3 text-sm font-medium sm:min-h-10 ${
            !isSignup ? "bg-[#eef8fb] text-foreground shadow-sm" : "text-muted-foreground"
          }`}
          onClick={() => changeMode("login")}
          type="button"
        >
          로그인
        </button>
        <button
          aria-pressed={isSignup}
          className={`min-h-11 rounded-md px-3 text-sm font-medium sm:min-h-10 ${
            isSignup ? "bg-[#eef8fb] text-foreground shadow-sm" : "text-muted-foreground"
          }`}
          onClick={() => changeMode("signup")}
          type="button"
        >
          회원가입
        </button>
      </div>

      <form className="space-y-3" onSubmit={submit}>
        <label className="block space-y-3 text-sm font-medium" htmlFor="login-email">
          이메일
          <input
            autoComplete="email"
            className="min-h-12 w-full rounded-lg border border-input bg-background px-3 text-[13px] font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-11 sm:text-sm"
            id="login-email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>

        <label className="block space-y-3 text-sm font-medium" htmlFor="login-password">
          비밀번호
          <input
            autoComplete={isSignup ? "new-password" : "current-password"}
            className="min-h-12 w-full rounded-lg border border-input bg-background px-3 text-base font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-11 sm:text-sm"
            id="login-password"
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>

        {isSignup && (
          <label
            className="block space-y-3 text-sm font-medium"
            htmlFor="confirm-password"
          >
            비밀번호 확인
            <input
              autoComplete="new-password"
              className="min-h-12 w-full rounded-lg border border-input bg-background px-3 text-base font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-11 sm:text-sm"
              id="confirm-password"
              minLength={8}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              type="password"
              value={confirmPassword}
            />
          </label>
        )}

        {isSignup && (
          <p className="text-xs leading-5 text-muted-foreground">
            비밀번호는 8자 이상으로 설정해 주세요. 비밀번호 재설정 메일은 현재 지원하지 않습니다.
          </p>
        )}

        <button
          className="min-h-12 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-11"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting
            ? isSignup
              ? "가입 중..."
              : "Loading..."
            : isSignup
              ? "회원가입"
              : "Press Start"}
        </button>
      </form>

      {message && (
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
      {errorMessage && (
        <p aria-live="polite" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
