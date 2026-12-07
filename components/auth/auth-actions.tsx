"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AuthActions() {
  const pathname = usePathname();
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);

  if (pathname === "/login") return null;

  async function signOut() {
    setIsSigningOut(true);
    setErrorMessage("");

    try {
      const { error } = await createClient().auth.signOut();
      if (error) {
        setErrorMessage(error.message);
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "로그아웃하지 못했습니다.",
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="ml-auto flex min-w-0 items-center justify-end gap-2">
      {errorMessage && <span className="min-w-0 break-words text-right text-[11px] text-destructive sm:text-xs" role="alert">{errorMessage}</span>}
      <button
        className="min-h-7 shrink-0 rounded-lg border border-border px-1.5 text-[7px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60 sm:min-h-9 sm:px-3 sm:text-sm"
        disabled={isSigningOut}
        onClick={() => void signOut()}
        type="button"
      >
        {isSigningOut ? "...." : "Logout"}
      </button>
    </div>
  );
}
