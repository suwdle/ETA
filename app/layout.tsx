import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Press_Start_2P } from "next/font/google";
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
  title: "ETA",
  description: "ETA는 휴가 및 일정 관리 플래너입니다. Newjeans is Five",
  icons: {
    icon: "/bunny.svg",
    shortcut: "/bunny.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ko" className={`h-full antialiased ${pressStart2P.variable}`}>
      <body className="min-h-svh bg-background text-foreground">
        <div className="mx-auto flex min-h-svh w-full min-w-0 max-w-3xl flex-col">
          <header className="sky-topbar sticky top-0 z-20">
            <div className="mx-auto flex h-12 w-full min-w-0 max-w-3xl items-center gap-2 px-4 sm:h-[4.5rem] sm:gap-3 sm:px-8">
              <div className="shrink-0 leading-tight">
                <p className="pixel-outline-text text-lg font-black tracking-[-0.06em] sm:text-2xl">ETA</p>
              </div>
              <AuthActions />
            </div>
          </header>
          <AppDataProvider>
            <DataSyncStatus />
            <main className="mx-auto w-full min-w-0 max-w-3xl flex-1 bg-transparent px-5 pb-28 pt-9 sm:px-8">
              {children}
            </main>
          </AppDataProvider>
          <BottomNavigation />
        </div>
      </body>
    </html>
  );
}
