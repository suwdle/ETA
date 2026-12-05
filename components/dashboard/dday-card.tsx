import Link from "next/link";
import { format, parseISO } from "date-fns";
import { ArrowUpRight } from "lucide-react";
import { calculateDDay, isValidDateString } from "@/lib/discharge";

interface DDayCardProps {
  dischargeDate: string;
  isReady: boolean;
}

export function DDayCard({ dischargeDate, isReady }: DDayCardProps) {
  const hasDischargeDate = isValidDateString(dischargeDate);

  return (
    <section
      aria-labelledby="dday-title"
      aria-busy={!isReady}
      className="relative isolate overflow-hidden rounded-sm border-4 border-black bg-[#aa89e2] px-6 py-7 text-primary-foreground shadow-[6px_6px_0_#494493,-3px_-3px_0_#514bb3,3px_-3px_0_#8b71d1,-3px_3px_0_#8b71d1] sm:px-8 sm:py-9"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full border-[22px] border-accent/55"
      />
      <div className="relative">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary-foreground/75">
            Service Countdown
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
            <p className="mt-4 text-sm font-medium text-primary-foreground/80">
              {format(parseISO(dischargeDate), "yyyy년 M월 d일")}
            </p>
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