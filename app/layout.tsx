import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Press_Start_2P } from "next/font/google";
import { Plane } from "lucide-react";
import { AuthActions } from "@/components/auth/auth-actions";
import { BottomNavigation } from "@/components/bottom-navigation";
import { DataSyncStatus } from "@/components/data-sync-status";
import { AppDataProvider } from "@/hooks/use-app-data";
import "./globals.css";

const pressStart2P = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-press-start-2p",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ETA | Essential Timetable for Airforce",
  description: "ETA는 공군 병사를 위한 개인 휴가 및 일정 관리 플래너입니다.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ko" className={`h-full antialiased ${pressStart2P.variable}`}>
      <body className="min-h-svh bg-background text-foreground">
        <div className="mx-auto flex min-h-svh w-full max-w-3xl flex-col border-x border-[#cfd6dc] bg-background/90">
          <header className="sticky top-0 z-20 border-b-2 border-[#cfd6dc] bg-background/95 backdrop-blur">
            <div className="mx-auto flex h-[4.5rem] max-w-3xl items-center gap-3 px-5 sm:px-8">
              <span className="grid size-10 place-items-center rounded-md border-2 border-foreground bg-accent text-accent-foreground shadow-[2px_2px_0_var(--foreground)]">
                <Plane aria-hidden="true" className="size-5" />
              </span>
              <div className="leading-tight">
                <p className="pixel-outline-title text-lg font-black tracking-[-0.06em]">ETA</p>
                <p className="mt-0.5 text-[10px] font-bold tracking-[0.18em] text-muted-foreground">
                  Essential Timetable for Airforce
                </p>
              </div>
              <AuthActions />
            </div>
          </header>
          <AppDataProvider>
            <DataSyncStatus />
            <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-28 pt-9 sm:px-8">
              {children}
            </main>
          </AppDataProvider>
          <BottomNavigation />
        </div>
      </body>
    </html>
  );
}
