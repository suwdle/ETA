"use client";

import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ko } from "date-fns/locale";
import { PixelIcon } from "@/components/pixel-icon";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useAppData } from "@/hooks/use-app-data";
import { calculatePerformanceOvernightDates } from "@/lib/calendar";
import { isValidDateString } from "@/lib/discharge";
import type { Event } from "@/types";

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
const calendarSelectionColors = ["#0085fe", "#ff83b3", "#fafe51", "#20ff6d", "#fe68fb"];

function getRandomCalendarSelectionColor(currentColor: string): string {
  const availableColors = calendarSelectionColors.filter((color) => color !== currentColor);
  return availableColors[Math.floor(Math.random() * availableColors.length)];
}

type EventKind = "leave" | "overnight" | "general" | "plan";
type CalendarCategory = "leave-overnight" | "outing" | "general";
type CalendarFilter = "all" | CalendarCategory;

const calendarFilters: { value: CalendarFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "leave-overnight", label: "휴가·외박" },
  { value: "outing", label: "외출" },
  { value: "general", label: "일반 일정" },
];

function getEventKind(event: Event): EventKind {
  if (event.status === "PROPOSED") return "plan";
  if (event.type === "OVERNIGHT" || event.overnightId) return "overnight";
  if (event.type === "LEAVE" || event.leaveId || event.rewardLeaveId) return "leave";
  return "general";
}

function getCalendarCategory(event: Event): CalendarCategory {
  if (event.type === "LEAVE" || event.type === "OVERNIGHT" || event.leaveId || event.rewardLeaveId || event.overnightId) {
    return "leave-overnight";
  }
  if (event.type === "OUTING") return "outing";
  return "general";
}

function matchesCalendarFilter(event: Event, filter: CalendarFilter): boolean {
  return filter === "all" || getCalendarCategory(event) === filter;
}

function formatDisplayDate(dateString: string): string {
  return isValidDateString(dateString)
    ? format(parseISO(dateString), "yyyy.MM.dd")
    : dateString;
}

function formatDisplayDateRange(startDate: string, endDate: string): string {
  const formattedStartDate = formatDisplayDate(startDate);
  if (startDate === endDate) return formattedStartDate;

  if (isValidDateString(startDate) && isValidDateString(endDate)) {
    const parsedStartDate = parseISO(startDate);
    const parsedEndDate = parseISO(endDate);
    const formattedEndDate =
      format(parsedStartDate, "yyyy") === format(parsedEndDate, "yyyy")
        ? format(parsedEndDate, "MM.dd")
        : formatDisplayDate(endDate);
    return `${formattedStartDate} ~ ${formattedEndDate}`;
  }

  return `${formattedStartDate} ~ ${formatDisplayDate(endDate)}`;
}

function getEventTypeLabel(event: Event): string {
  if (event.type === "LEAVE" || event.leaveId || event.rewardLeaveId) return "휴가";
  if (event.type === "OVERNIGHT" || event.overnightId) return "외박";
  if (event.type === "OUTING") return "외출";
  if (event.type === "PROPOSAL") return "일정 제안";
  return "일반 일정";
}

function getEventStatusLabel(status: Event["status"]): string {
  switch (status) {
    case "PROPOSED":
      return "계획";
    case "REJECTED":
      return "거절";
    case "CONFIRMED":
      return "확정";
    case "COMPLETED":
      return "완료";
  }
}

function getEventStatusColor(status: Event["status"]): string {
  switch (status) {
    case "CONFIRMED":
      return "bg-green-100 text-green-800";
    case "COMPLETED":
      return "bg-fuchsia-100 text-fuchsia-800";
    case "PROPOSED":
      return "bg-[#d9f3ff] text-[#075985]";
    case "REJECTED":
      return "bg-red-100 text-red-800";
  }
}

function getEventTone(kind: EventKind) {
  if (kind === "plan") {
    return {
      text: "text-[#075985]",
      dot: "bg-[#0284c7]",
    };
  }
  if (kind === "leave" || kind === "overnight") {
    return {
      text: "text-[#9d174d]",
      dot: "bg-[#db4380]",
    };
  }
  return {
    text: "text-muted-foreground",
    dot: "bg-muted-foreground",
  };
}

export default function CalendarPage() {
  const { data, isReady } = useAppData();
  const [displayedMonth, setDisplayedMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()));
  const [selectedDateColor, setSelectedDateColor] = useState(calendarSelectionColors[0]);
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilter>("all");
  const [isCategoryFilterExpanded, setIsCategoryFilterExpanded] = useState(true);
  const today = startOfDay(new Date());

  const gridStart = startOfWeek(startOfMonth(displayedMonth), { weekStartsOn: 0 });
  const gridEnd = endOfWeek(endOfMonth(displayedMonth), { weekStartsOn: 0 });
  const calendarDays = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const monthRangeStart = format(gridStart, "yyyy-MM-dd");
  const monthRangeEnd = format(gridEnd, "yyyy-MM-dd");
  const performanceOvernightDates = new Set(
    calculatePerformanceOvernightDates(
      data.settings.performanceOvernightBaseDate ?? "",
      data.settings.performanceOvernightCycleWeeks,
      monthRangeStart,
      monthRangeEnd,
      data.settings.dischargeDate,
    ),
  );
  const selectedDateKey = format(selectedDate, "yyyy-MM-dd");
  const selectedDateEvents = data.events
    .filter(
      (event) =>
        matchesCalendarFilter(event, calendarFilter) &&
        isValidDateString(event.startDate) &&
        isValidDateString(event.endDate) &&
        event.startDate <= selectedDateKey &&
        event.endDate >= selectedDateKey,
    )
    .sort((first, second) => first.startDate.localeCompare(second.startDate));
  const hasPerformanceOvernight = performanceOvernightDates.has(selectedDateKey);

  function showMonth(month: Date) {
    const firstDay = startOfMonth(month);
    setDisplayedMonth(firstDay);
    setSelectedDate(firstDay);
  }

  function selectDay(day: Date) {
    if (!isSameMonth(day, displayedMonth)) {
      setDisplayedMonth(startOfMonth(day));
    }
    setSelectedDate(day);
    setSelectedDateColor(getRandomCalendarSelectionColor(selectedDateColor));
  }

  function getEventsOnDay(day: Date): Event[] {
    const dateKey = format(day, "yyyy-MM-dd");
    return data.events
      .filter(
        (event) =>
          matchesCalendarFilter(event, calendarFilter) &&
          isValidDateString(event.startDate) &&
          isValidDateString(event.endDate) &&
          event.startDate <= dateKey &&
          event.endDate >= dateKey,
      )
      .sort((first, second) => first.startDate.localeCompare(second.startDate));
  }

  return (
    <section aria-labelledby="calendar-title" className="space-y-5">
      <header className="flex items-center gap-4 border-b-2 border-[#1e2d30] pb-4">
        <span className="hud-panel grid size-10 shrink-0 place-items-center text-[#142326] sm:size-12">
          <PixelIcon name="calendar" className="size-5 sm:size-6" />
        </span>
        <div>
          <h1 id="calendar-title" className="sky-title sky-title--calendar text-2xl font-black sm:text-3xl">캘린더</h1>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="이전 달"
            title="이전 달"
            onClick={() => showMonth(subMonths(displayedMonth, 1))}
            className="grid size-10 place-items-center rounded-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <h2 aria-live="polite" className="min-w-32 text-center text-lg font-black tabular-nums">
            {format(displayedMonth, "yyyy년 M월", { locale: ko })}
          </h2>
          <button
            type="button"
            aria-label="다음 달"
            title="다음 달"
            onClick={() => showMonth(addMonths(displayedMonth, 1))}
            className="grid size-10 place-items-center rounded-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const currentDate = startOfDay(new Date());
              setDisplayedMonth(startOfMonth(currentDate));
              setSelectedDate(currentDate);
            }}
            className="min-h-10 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            오늘
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={isCategoryFilterExpanded}
            aria-controls="calendar-category-filters"
            onClick={() => setIsCategoryFilterExpanded((expanded) => !expanded)}
            className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ChevronDown
              aria-hidden="true"
              className={`size-4 transition-transform ${isCategoryFilterExpanded ? "rotate-180" : ""}`}
            />
            {isCategoryFilterExpanded ? "카테고리 숨기기" : "카테고리 펼치기"}
          </button>
          <div
            id="calendar-category-filters"
            aria-label="일정 카테고리 필터"
            className="flex flex-wrap gap-2"
            hidden={!isCategoryFilterExpanded}
            role="group"
          >
            {calendarFilters.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={calendarFilter === value}
                onClick={() => setCalendarFilter(value)}
                className={`min-h-9 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring sm:font-semibold ${
                  calendarFilter === value
                    ? "border-[#1e2d30] bg-[#1e2d30] text-white"
                    : "border-border bg-[#f8fcfd] hover:bg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-sm border border-[#db4380] bg-[#ffe0ed]" />
            휴가·외박 일정
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-sm border border-[#0284c7] bg-[#d9f3ff]" />
            계획
          </span>
        </div>
      </div>

      <div
        id="calendar-grid"
        role="grid"
        aria-label={`${format(displayedMonth, "yyyy년 M월", { locale: ko })} 일정`}
        className="calendar-readable-font hud-panel overflow-hidden"
      >
        <div role="row" className="grid grid-cols-7 border-b border-[#cfd6dc] bg-secondary py-1 text-center text-xs font-bold text-secondary-foreground">
          {weekdays.map((weekday) => (
            <div key={weekday} role="columnheader" className="py-1">{weekday}</div>
          ))}
        </div>
        {Array.from({ length: calendarDays.length / 7 }, (_, weekIndex) => {
          const week = calendarDays.slice(weekIndex * 7, weekIndex * 7 + 7);
          return (
            <div key={format(week[0], "yyyy-MM-dd")} role="row" className="grid grid-cols-7 border-b border-[#cfd6dc] last:border-b-0 sm:border-border sm:last:border-b">
              {week.map((day) => {
                const dayKey = format(day, "yyyy-MM-dd");
                const dayEvents = getEventsOnDay(day);
                const hasLeaveOrOvernight = dayEvents.some(
                  (event) =>
                    event.status !== "PROPOSED" &&
                    getCalendarCategory(event) === "leave-overnight",
                );
                const hasPlannedEvent = dayEvents.some((event) => event.status === "PROPOSED");
                const isSelected = isSameDay(day, selectedDate);
                const isCurrentMonth = isSameMonth(day, displayedMonth);
                const hasOvernightAvailability = performanceOvernightDates.has(dayKey);
                const visibleEvents = dayEvents.slice(0, hasOvernightAvailability ? 1 : 2);
                const hiddenCount = dayEvents.length - visibleEvents.length;
                const eventTitleLineClamp = dayEvents.length > 1
                  ? "line-clamp-1"
                  : hasOvernightAvailability
                    ? "line-clamp-2"
                    : "line-clamp-3";
                const accessibilityLabel = [
                  format(day, "M월 d일 EEEE", { locale: ko }),
                  `${dayEvents.length}개 일정`,
                  hasOvernightAvailability ? "성과제외박 주기" : "",
                ].filter(Boolean).join(", ");

                return (
                  <div key={dayKey} role="gridcell" aria-selected={isSelected} className="min-w-0 border-r-0 sm:border-r sm:border-border sm:last:border-r-0">
                    <button
                      type="button"
                      aria-label={accessibilityLabel}
                      aria-pressed={isSelected}
                      aria-current={isSameDay(day, today) ? "date" : undefined}
                      onClick={() => selectDay(day)}
                      style={
                        hasLeaveOrOvernight
                          ? { backgroundColor: "#ffe0ed" }
                          : hasPlannedEvent
                            ? { backgroundColor: "#d9f3ff" }
                            : isSelected
                              ? { backgroundColor: selectedDateColor }
                              : undefined
                      }
                      className={`flex min-h-[4.5rem] w-full min-w-0 flex-col items-start gap-0.5 p-1 text-left transition-colors focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring sm:min-h-20 sm:p-2 ${
                        isSelected ? "ring-2 ring-inset ring-[#142326]" : "bg-[#f8fcfd] hover:bg-[#eef8fb]"
                      } ${isCurrentMonth || isSelected ? "" : "text-muted-foreground/55"}`}
                    >
                      <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${
                        isSameDay(day, today)
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "font-medium"
                      }`}>
                        {format(day, "d")}
                      </span>
                      <span className="w-full min-w-0 space-y-0.5">
                        {hasOvernightAvailability && (
                          <span className="flex min-w-0 items-center gap-1 text-[10px] leading-3 text-[#142326]">
                            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[#142326]" />
                            <span className="truncate">성과제</span>
                          </span>
                        )}
                        {visibleEvents.map((calendarEvent) => {
                          const kind = getEventKind(calendarEvent);
                          const tone = getEventTone(kind);
                          return (
                            <span key={calendarEvent.id} title={calendarEvent.title} className={`flex min-w-0 items-start gap-1 text-[10px] leading-3 sm:items-center ${tone.text}`}>
                              <span aria-hidden="true" className={`mt-[3px] size-1.5 shrink-0 rounded-full sm:mt-0 ${tone.dot}`} />
                              <span className={`min-w-0 break-words ${eventTitleLineClamp} sm:line-clamp-none sm:truncate`}>{calendarEvent.title || getEventTypeLabel(calendarEvent)}</span>
                            </span>
                          );
                        })}
                        {hiddenCount > 0 && (
                          <span className="block truncate pl-1 text-[10px] leading-3 text-muted-foreground">+{hiddenCount}개</span>
                        )}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <section
        aria-labelledby="selected-date-title"
        aria-busy={!isReady}
        className="hud-panel p-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="selected-date-title" className="text-sm font-medium sm:text-lg sm:font-semibold">
            {format(selectedDate, "M월 d일 (EEEE)", { locale: ko })}
          </h2>
          {isSameDay(selectedDate, today) && (
            <span className="text-xs font-medium text-primary">오늘</span>
          )}
        </div>

        <div>
          {hasPerformanceOvernight && (
            <div className="mt-3 flex items-center gap-2 rounded-md bg-[#d9f3ff] px-3 py-2 text-sm text-[#142326]">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#142326]" />
              <span>성과제외박 주기일</span>
            </div>
          )}

          {!isReady ? (
            <p className="py-5 text-center text-sm text-muted-foreground">일정을 불러오는 중입니다.</p>
          ) : selectedDateEvents.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-5 text-center">
              <p className="text-sm text-muted-foreground">등록된 일정이 없습니다.</p>
              <Link
                href="/events"
                className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
              >
                <Plus aria-hidden="true" className="size-4" /> 일정 추가
              </Link>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {selectedDateEvents.map((event) => {
                const kind = getEventKind(event);
                const tone = getEventTone(kind);
                const dateRange = formatDisplayDateRange(event.startDate, event.endDate);
                return (
                  <li key={event.id} className="flex items-start gap-3 py-3">
                    <span aria-hidden="true" className={`mt-2 size-2 shrink-0 rounded-full ${tone.dot}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="break-words text-sm font-medium">{event.title || getEventTypeLabel(event)}</h3>
                        <span className={`rounded-sm px-2 py-0.5 font-sans text-xs ${getEventStatusColor(event.status)}`}>
                          {getEventStatusLabel(event.status)}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground sm:text-xs">
                        <Clock3 aria-hidden="true" className="size-3 shrink-0" />
                        {getEventTypeLabel(event)} · {dateRange}
                      </p>
                      {event.description && (
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{event.description}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </section>
  );
}