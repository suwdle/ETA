import { useEffect, useRef } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { ArrowUpRight } from "lucide-react";
import {
  calculateDDay,
  calculateServiceProgress,
  isValidDateString,
} from "@/lib/discharge";

const progressBarColors = ["#0085fe", "#ff83b3", "#fafe51", "#20ff6d", "#fe68fb"];

interface DDayCardProps {
  serviceStartDate: string;
  dischargeDate: string;
  isReady: boolean;
}

export function DDayCard({ serviceStartDate, dischargeDate, isReady }: DDayCardProps) {
  const hasDischargeDate = isValidDateString(dischargeDate);
  const hasServiceStartDate = isValidDateString(serviceStartDate);
  const serviceProgress = calculateServiceProgress(serviceStartDate, dischargeDate);
  const progressBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (serviceProgress === null || !progressBarRef.current) return;

    const colorIndex = Math.floor(Math.random() * progressBarColors.length);
    progressBarRef.current.style.backgroundColor = progressBarColors[colorIndex];
  }, [serviceProgress]);

  return (
    <section
      aria-labelledby="dday-title"
      aria-busy={!isReady}
      className="hud-panel relative isolate overflow-hidden px-6 py-7 sm:px-8 sm:py-9"
    >
      <span
        aria-hidden="true"
        className="pixel-sparkle pointer-events-none absolute right-8 top-16"
      />
      <div className="relative">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#445a5f]">
            Escape Countdown
          </p>
          <span className="rounded-sm bg-accent px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-accent-foreground">
            ETA / 01
          </span>
        </div>
        {isReady && hasDischargeDate ? (
          <>
            <h2 id="dday-title" className="mt-5 text-6xl font-black leading-none tracking-[-0.06em] tabular-nums sm:text-7xl">
              {getDDayLabel(calculateDDay(dischargeDate))}
            </h2>
            <p className="mt-4 text-sm font-medium text-[#445a5f]">
              {format(parseISO(dischargeDate), "yyyy년 M월 d일")}
            </p>
            {serviceProgress !== null ? (
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="font">지금까지</span>
                  <span className="font-black tabular-nums">{serviceProgress.toFixed(1)}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="복무 진행률"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={serviceProgress}
                  className="h-4 overflow-hidden border-2 border-[#1e2d30] bg-[#eef8fb]"
                >
                  <div
                    className="h-full bg-primary transition-[width]"
                    style={{ width: `${serviceProgress}%` }}
                    ref={progressBarRef}
                  />
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#445a5f]">
                {hasServiceStartDate
                  ? "입대일은 전역일보다 이전이어야 합니다."
                  : "입대일을 설정하면 복무 진행률을 확인할 수 있습니다."}{" "}
                <Link href="/settings" className="font-semibold underline underline-offset-4">
                  날짜 설정
                </Link>
              </p>
            )}
          </>
        ) : (
          <div className="mt-5">
            <h2 id="dday-title" className="text-xl font-bold">
              {isReady ? "전역일을 입력해 주세요" : "불러오는 중"}
            </h2>
            {isReady && (
              <Link
                href="/settings"
                className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4"
              >
                전역일 설정
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function getDDayLabel(daysRemaining: number): string {
  if (daysRemaining === 0) return "D-DAY";
  return daysRemaining > 0 ? `D-${daysRemaining}` : `D+${Math.abs(daysRemaining)}`;
}