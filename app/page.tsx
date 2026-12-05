"use client";

import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight, Clock3 } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";
import { DDayCard } from "@/components/dashboard/dday-card";
import { PixelIcon } from "@/components/pixel-icon";
import { isValidDateString } from "@/lib/discharge";

function getEventTypeLabel(type: string): string {
  if (type === "LEAVE") return "휴가";
  if (type === "OVERNIGHT") return "외박";
  if (type === "OUTING") return "외출";
  if (type === "PROPOSAL") return "일정 제안";
  return "일반 일정";
}

export default function Home() {
  const { data, isReady } = useAppData();
  const today = format(new Date(), "yyyy-MM-dd");
  const todayLabel = format(new Date(), "yyyy.MM.dd");
  const todayEvents = data.events
    .filter(
      (event) =>
        isValidDateString(event.startDate) &&
        isValidDateString(event.endDate) &&
        event.startDate <= today &&
        event.endDate >= today,
    )
    .sort((first, second) => (first.startTime ?? "").localeCompare(second.startTime ?? ""));

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between gap-4 border-b-2 border-[#cfd6dc] pb-4">
        <div className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-md border-2 border-foreground bg-accent text-accent-foreground shadow-[2px_2px_0_var(--foreground)]">
            <PixelIcon name="home" className="size-6" />
          </span>
          <h1 className="pixel-outline-title text-3xl font-black">홈</h1>
        </div>
        <span className="border border-foreground bg-card px-2 py-1 text-xs font-bold tabular-nums">
          {todayLabel}
        </span>
      </header>
      <DDayCard
        dischargeDate={data.settings.dischargeDate}
        isReady={isReady}
      />
      <section
        aria-labelledby="today-events-title"
        className="rounded-xl border-2 border-foreground bg-card p-4 shadow-[3px_3px_0_var(--foreground)] sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-primary">Today / {todayLabel}</p>
            <h2 id="today-events-title" className="mt-1 text-lg font-black">오늘 일정</h2>
          </div>
          <Link href="/events" className="inline-flex min-h-9 items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
            전체 일정 <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        {!isReady ? (
          <p className="py-5 text-sm text-muted-foreground">일정을 불러오는 중입니다.</p>
        ) : todayEvents.length === 0 ? (
          <p className="py-5 text-sm text-muted-foreground">오늘 등록된 일정이 없습니다.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {todayEvents.map((event) => (
              <li key={event.id} className="flex items-start gap-3 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                  <Clock3 aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-medium">{event.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {event.startTime ? `${event.startTime} · ` : ""}{getEventTypeLabel(event.type)}
                    {event.proposer ? ` · ${event.proposer} 제안` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
