"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { format, parseISO } from "date-fns";
import {
  BedDouble,
  Clock3,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { PixelIcon } from "@/components/pixel-icon";
import { useAppData } from "@/hooks/use-app-data";
import { deleteEvent, saveEvent } from "@/lib/events";
import { calculateNextPerformanceOvernight } from "@/lib/leave";
import { isValidDateString } from "@/lib/discharge";
import type { Event, EventStatus, EventType, LeaveEventType } from "@/types";

type EventDraft = {
  title: string;
  type: EventType;
  startDate: string;
  endDate: string;
  startTime: string;
  status: EventStatus;
  proposer: string;
  description: string;
  leaveType: LeaveEventType;
  leaveDays: string;
  leaveId: string;
  rewardLeaveId: string;
};

type EventCategory = "leave-overnight" | "outing" | "general" | "plan";
type EventFilter = "all" | EventCategory;

const inputBaseClassName =
  "h-11 w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";
const inputClassName = `${inputBaseClassName} text-sm`;
const compactInputClassName = `${inputBaseClassName} text-xs sm:text-sm`;
const timeInputClassName = `${inputBaseClassName} text-[10px] sm:text-sm`;
const dateInputClassName = `${inputBaseClassName} text-[9px] font-normal sm:text-sm`;
const dateFilterInputClassName = `${dateInputClassName} event-date-filter-input`;

const eventTypeOptions: { value: EventType; label: string }[] = [
  { value: "GENERAL", label: "일반 일정" },
  { value: "LEAVE", label: "휴가" },
  { value: "OUTING", label: "외출" },
  { value: "OVERNIGHT", label: "외박" },
];

const eventStatusOptions: { value: EventStatus; label: string }[] = [
  { value: "PROPOSED", label: "계획" },
  { value: "REJECTED", label: "거절" },
  { value: "CONFIRMED", label: "확정" },
  { value: "COMPLETED", label: "완료" },
];

const eventFilters: { value: EventFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "leave-overnight", label: "휴가·외박" },
  { value: "outing", label: "외출" },
  { value: "general", label: "일반 일정" },
  { value: "plan", label: "계획" },
];

function getEventCategory(event: Event): EventCategory {
  if (event.status === "PROPOSED") return "plan";
  if (
    event.type === "LEAVE" ||
    event.type === "OVERNIGHT" ||
    event.leaveId ||
    event.rewardLeaveId ||
    event.overnightId
  ) {
    return "leave-overnight";
  }
  if (event.type === "OUTING") return "outing";
  return "general";
}

function localDateString(): string {
  const today = new Date();
  return format(today, "yyyy-MM-dd");
}

function markPastConfirmedEventsCompleted(
  events: Event[],
  today: string,
  updatedAt: string,
): Event[] {
  let hasChanges = false;
  const updatedEvents = events.map((event) => {
    if (
      event.status !== "CONFIRMED" ||
      !isValidDateString(event.endDate) ||
      event.endDate >= today
    ) {
      return event;
    }

    hasChanges = true;
    return { ...event, status: "COMPLETED" as const, updatedAt };
  });

  return hasChanges ? updatedEvents : events;
}

function createEmptyDraft(): EventDraft {
  const today = localDateString();
  return {
    title: "",
    type: "GENERAL",
    startDate: today,
    endDate: today,
    startTime: "",
    status: "CONFIRMED",
    proposer: "",
    description: "",
    leaveType: "REGULAR",
    leaveDays: "",
    leaveId: "",
    rewardLeaveId: "",
  };
}

function getEventTypeLabel(type: EventType): string {
  return eventTypeOptions.find((option) => option.value === type)?.label ??
    (type === "PROPOSAL" ? "일정 제안" : "일정");
}

function getEventStatusLabel(status: EventStatus): string {
  return eventStatusOptions.find((option) => option.value === status)?.label ?? status;
}

function getEventStatusColor(status: EventStatus): string {
  switch (status) {
    case "CONFIRMED":
      return "bg-green-100 text-green-800";
    case "COMPLETED":
      return "bg-fuchsia-100 text-fuchsia-800";
    case "PROPOSED":
      return "bg-gray-100 text-gray-700";
    case "REJECTED":
      return "bg-red-100 text-red-800";
  }
}

function getLeaveConnectionLabel(event: Event, data: ReturnType<typeof useAppData>["data"]): string | undefined {
  const leaveType = event.leaveType ?? (event.rewardLeaveId ? "REWARD" : event.leaveId ? "OTHER" : undefined);
  if (leaveType === "REGULAR") return "정기휴가";
  if (leaveType === "REWARD") {
    const reward = data.rewardLeaves.find((leave) => leave.id === event.rewardLeaveId);
    return reward ? `포상휴가 · ${reward.name}` : "포상휴가";
  }
  if (leaveType === "OTHER") {
    const leave = data.leaves.find((item) => item.id === event.leaveId);
    return leave ? `기타휴가 · ${leave.name}` : "기타휴가";
  }
  return undefined;
}

function formatEventDate(dateString: string): string {
  return isValidDateString(dateString)
    ? format(parseISO(dateString), "yyyy.MM.dd")
    : dateString;
}

function formatEventDateRange(startDate: string, endDate: string): string {
  const formattedStartDate = formatEventDate(startDate);
  if (startDate === endDate) return formattedStartDate;

  if (isValidDateString(startDate) && isValidDateString(endDate)) {
    const parsedStartDate = parseISO(startDate);
    const parsedEndDate = parseISO(endDate);
    const formattedEndDate =
      format(parsedStartDate, "yyyy") === format(parsedEndDate, "yyyy")
        ? format(parsedEndDate, "MM.dd")
        : formatEventDate(endDate);
    return `${formattedStartDate} ~ ${formattedEndDate}`;
  }

  return `${formattedStartDate} ~ ${formatEventDate(endDate)}`;
}

function draftFromEvent(event: Event): EventDraft {
  return {
    title: event.title,
    type: event.type,
    startDate: event.startDate,
    endDate: event.endDate,
    startTime: event.startTime ?? "",
    status: event.status,
    proposer: event.proposer ?? "",
    description: event.description ?? "",
    leaveType: event.leaveType ?? (event.rewardLeaveId ? "REWARD" : event.leaveId ? "OTHER" : "REGULAR"),
    leaveDays: event.leaveDays === undefined ? "" : String(event.leaveDays),
    leaveId: event.leaveId ?? "",
    rewardLeaveId: event.rewardLeaveId ?? "",
  };
}

export default function EventsPage() {
  const { data, setData, isReady } = useAppData();
  const [draft, setDraft] = useState<EventDraft>(createEmptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [eventFilter, setEventFilter] = useState<EventFilter>("all");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const editDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!isFormOpen || !editingId) return;

    const dialog = editDialogRef.current;
    if (!dialog || dialog.open) return;

    const originalBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      if (dialog.open) dialog.close();
    };
  }, [editingId, isFormOpen]);

  useEffect(() => {
    if (!isReady) return;

    const today = localDateString();
    const updatedAt = new Date().toISOString();
    setData((currentData) => {
      const events = markPastConfirmedEventsCompleted(currentData.events, today, updatedAt);
      return events === currentData.events ? currentData : { ...currentData, events };
    });
  }, [data.events, isReady, setData]);

  useEffect(() => {
    if (!isReady) return;

    let timeoutId: number;
    const checkAtNextMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timeoutId = window.setTimeout(() => {
        const today = localDateString();
        const updatedAt = new Date().toISOString();
        setData((currentData) => {
          const events = markPastConfirmedEventsCompleted(currentData.events, today, updatedAt);
          return events === currentData.events ? currentData : { ...currentData, events };
        });
        checkAtNextMidnight();
      }, nextMidnight.getTime() - now.getTime());
    };

    checkAtNextMidnight();
    return () => window.clearTimeout(timeoutId);
  }, [isReady, setData]);

  const nextPerformanceDate = calculateNextPerformanceOvernight(
    data.settings.performanceOvernightBaseDate ?? "",
    data.settings.performanceOvernightCycleWeeks,
    data.settings.dischargeDate,
  );
  const editingEvent = editingId
    ? data.events.find((event) => event.id === editingId)
    : undefined;
  const availableOtherLeaves = data.leaves.filter((leave) => leave.category === "OTHER");
  const sortedEvents = [...data.events].sort((first, second) =>
    second.startDate.localeCompare(first.startDate) ||
    (second.startTime ?? "").localeCompare(first.startTime ?? ""),
  );
  const hasInvalidDateRange =
    Boolean(filterStartDate && filterEndDate) && filterStartDate > filterEndDate;
  const filteredEvents = sortedEvents.filter((event) => {
    const matchesCategory =
      eventFilter === "all" || getEventCategory(event) === eventFilter;
    const hasDateRange = Boolean(filterStartDate || filterEndDate);
    const matchesDateRange =
      !hasDateRange ||
      (
        isValidDateString(event.startDate) &&
        isValidDateString(event.endDate) &&
        (!filterStartDate || event.endDate >= filterStartDate) &&
        (!filterEndDate || event.startDate <= filterEndDate)
      );

    return matchesCategory && !hasInvalidDateRange && matchesDateRange;
  });

  function closeForm() {
    if (editDialogRef.current?.open) editDialogRef.current.close();
    setDraft(createEmptyDraft());
    setEditingId(null);
    setFormError("");
    setIsFormOpen(false);
  }

  function openNewForm() {
    closeForm();
    setIsFormOpen(true);
  }

  function openEditForm(event: Event) {
    setDraft(draftFromEvent(event));
    setEditingId(event.id);
    setFormError("");
    setIsFormOpen(true);
  }

  function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const currentEvent = editingEvent;
    const eventId = editingId ?? crypto.randomUUID();
    const now = new Date().toISOString();
    const hasLeaveUsage = draft.type === "LEAVE" && draft.status !== "PROPOSED";
    const event: Event = {
      id: eventId,
      title: draft.title.trim(),
      type: draft.type,
      status: draft.status,
      startDate: draft.startDate,
      endDate: draft.endDate,
      startTime: draft.startTime || undefined,
      leaveType: hasLeaveUsage ? draft.leaveType : undefined,
      leaveDays: hasLeaveUsage ? Number(draft.leaveDays) : undefined,
      leaveId: hasLeaveUsage && draft.leaveType === "OTHER" ? draft.leaveId : undefined,
      rewardLeaveId: hasLeaveUsage && draft.leaveType === "REWARD"
        ? draft.rewardLeaveId
        : undefined,
      overnightId: draft.type === "OVERNIGHT" ? currentEvent?.overnightId : undefined,
      proposer: draft.proposer,
      description: draft.description,
      createdAt: currentEvent?.createdAt ?? now,
      updatedAt: now,
    };

    const result = saveEvent(data, event);
    if (!result.data) {
      setFormError(result.error);
      return;
    }
    setData(result.data);
    closeForm();
  }

  function confirmDelete() {
    if (!deleteId) return;
    const result = deleteEvent(data, deleteId);
    if (!result.data) {
      setDeleteError(result.error);
      return;
    }
    setData(result.data);
    setDeleteId(null);
    setDeleteError("");
  }

  const eventForm = (
    <form
      onSubmit={handleSubmit}
      className={`hud-panel w-full min-w-0 space-y-4 p-4 sm:p-5 ${
        editingId
          ? "max-h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain sm:max-h-[calc(100dvh-10.5rem-env(safe-area-inset-bottom))]"
          : ""
      }`}
    >
      <h2 id={editingId ? "event-form-title" : undefined} className="text-lg font-black">
        {editingId ? "일정 수정" : "일정 추가"}
      </h2>
      <div className="flex items-start gap-3 rounded-md bg-accent px-4 py-3 text-accent-foreground">
        <BedDouble aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <div className="text-sm">
          <p className="font-medium">성과제외박 주기</p>
          {nextPerformanceDate ? (
            <p className="mt-1">
              다음 가능일 {formatEventDate(nextPerformanceDate)}
              {" · "}
              {data.settings.performanceOvernightNights}박 {data.settings.performanceOvernightDays}일
              {" · "}
              {data.settings.performanceOvernightCycleWeeks}주 주기
            </p>
          ) : (
            <p className="mt-1">
              {isValidDateString(data.settings.dischargeDate)
                ? "전역일 이후에는 성과제외박 주기가 적용되지 않습니다."
                : "기준일이 없습니다. 설정 탭에서 기준일을 입력하면 다음 가능일을 확인할 수 있습니다."}
            </p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <label className="col-span-2 min-w-0 space-y-3 text-sm font-medium">
          제목
          <input
            required
            maxLength={100}
            value={draft.title}
            disabled={!isReady}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            className={inputClassName}
          />
        </label>
        <label className="min-w-0 space-y-3 text-sm font-medium">
          종류
          <select
            value={draft.type}
            disabled={!isReady}
            onChange={(event) => {
              const type = event.target.value as EventType;
              setDraft({
                ...draft,
                type,
                status: type === "PROPOSAL" && draft.status === "CONFIRMED" ? "PROPOSED" : draft.status,
              });
            }}
            className={inputClassName}
          >
            {draft.type === "PROPOSAL" && <option value="PROPOSAL">일정 제안</option>}
            {eventTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className="min-w-0 space-y-3 text-sm font-medium">
          상태
          <select
            value={draft.status}
            disabled={!isReady}
            onChange={(event) => setDraft({ ...draft, status: event.target.value as EventStatus })}
            className={inputClassName}
          >
            {eventStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className="min-w-0 space-y-3 text-sm font-medium">
          시작일
          <input
            required
            type="date"
            value={draft.startDate}
            disabled={!isReady}
            onChange={(event) => setDraft({ ...draft, startDate: event.target.value })}
            className={dateInputClassName}
          />
        </label>
        <label className="min-w-0 space-y-3 text-sm font-medium">
          종료일
          <input
            required
            type="date"
            min={draft.startDate}
            value={draft.endDate}
            disabled={!isReady}
            onChange={(event) => setDraft({ ...draft, endDate: event.target.value })}
            className={dateInputClassName}
          />
        </label>
        <label className="min-w-0 space-y-3 text-sm font-medium">
          시작시간 <span className="font-normal text-muted-foreground">(선택)</span>
          <input
            type="time"
            value={draft.startTime}
            disabled={!isReady}
            onChange={(event) => setDraft({ ...draft, startTime: event.target.value })}
            className={timeInputClassName}
          />
        </label>
        <label className="min-w-0 space-y-3 text-sm font-medium">
          제안자 <span className="font-normal text-muted-foreground">(선택)</span>
          <input
            maxLength={60}
            value={draft.proposer}
            disabled={!isReady}
            onChange={(event) => setDraft({ ...draft, proposer: event.target.value })}
            className={compactInputClassName}
          />
        </label>
      </div>

      {draft.type === "LEAVE" && draft.status !== "PROPOSED" && (
        <fieldset className="space-y-4 rounded-md bg-muted/50 p-4">
          <legend className="px-1.0 text-base font-semibold">휴가 사용</legend>
          <div className="grid grid-cols-2 gap-4">
            <label className="min-w-0 space-y-3 text-sm font-medium">
              휴가 종류
              <select
                value={draft.leaveType}
                disabled={!isReady}
                onChange={(event) => setDraft({
                  ...draft,
                  leaveType: event.target.value as LeaveEventType,
                  leaveId: "",
                  rewardLeaveId: "",
                })}
                className={inputClassName}
              >
                <option value="REGULAR">정기휴가</option>
                <option value="REWARD">포상휴가</option>
                <option value="OTHER">기타휴가</option>
              </select>
            </label>
            {draft.leaveType === "REWARD" && (
              <label className="min-w-0 space-y-3 text-sm font-medium">
                연결할 포상휴가
                <select
                  required
                  value={draft.rewardLeaveId}
                  disabled={!isReady}
                  onChange={(event) => setDraft({ ...draft, rewardLeaveId: event.target.value })}
                  className={inputClassName}
                >
                  <option value="">포상 선택</option>
                  {data.rewardLeaves.map((leave) => (
                    <option key={leave.id} value={leave.id}>
                      {leave.name} · {leave.grantedDays - leave.usedDays}일 남음
                    </option>
                  ))}
                </select>
              </label>
            )}
            {draft.leaveType === "OTHER" && (
              <label className="min-w-0 space-y-3 text-sm font-medium">
                연결할 기타휴가
                <select
                  required
                  value={draft.leaveId}
                  disabled={!isReady}
                  onChange={(event) => setDraft({ ...draft, leaveId: event.target.value })}
                  className={inputClassName}
                >
                  <option value="">휴가 선택</option>
                  {availableOtherLeaves.map((leave) => (
                    <option key={leave.id} value={leave.id}>
                      {leave.name} · {leave.grantedDays - leave.usedDays}일 남음
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="min-w-0 space-y-3 text-sm font-medium">
              사용일수
              <input
                required
                type="number"
                min="1"
                step="1"
                value={draft.leaveDays}
                disabled={!isReady}
                onChange={(event) => setDraft({ ...draft, leaveDays: event.target.value })}
                className={inputClassName}
              />
            </label>
          </div>
        </fieldset>
      )}

      <label className="block space-y-3 text-sm font-medium">
        설명 <span className="font-normal text-muted-foreground">(선택)</span>
        <textarea
          rows={3}
          maxLength={1000}
          value={draft.description}
          disabled={!isReady}
          onChange={(event) => setDraft({ ...draft, description: event.target.value })}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        />
      </label>

      {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!isReady}
          className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {editingId ? "수정 저장" : "일정 저장"}
        </button>
        <button
          type="button"
          onClick={closeForm}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted"
        >
          <X aria-hidden="true" className="size-4" /> 취소
        </button>
      </div>
    </form>
  );

  return (
    <section aria-labelledby="events-title" className="space-y-6">
      <header className="flex items-center justify-between gap-3 border-b-2 border-[#1e2d30] pb-4">
        <div className="flex items-center gap-4">
          <span className="hud-panel grid size-10 shrink-0 place-items-center text-[#142326] sm:size-12">
            <PixelIcon name="events" className="size-5 sm:size-6" />
          </span>
          <div>
            <h1 id="events-title" className="sky-title sky-title--events text-2xl font-black sm:text-3xl">일정</h1>
          </div>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          disabled={!isReady}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border-2 border-foreground bg-primary px-3 text-sm font-bold text-primary-foreground shadow-[2px_2px_0_var(--foreground)] hover:bg-primary/90 disabled:opacity-60"
        >
          <Plus aria-hidden="true" className="size-4" /> 추가
        </button>
      </header>

          {isFormOpen && !editingId && eventForm}
          {isFormOpen && editingId && (
            <dialog
              ref={editDialogRef}
              aria-labelledby="event-form-title"
              aria-modal="true"
              tabIndex={-1}
              onCancel={(event) => {
                event.preventDefault();
                closeForm();
              }}
              onClick={(event) => {
                if (event.target === event.currentTarget) closeForm();
              }}
              className="m-auto top-16 bottom-[calc(5rem+env(safe-area-inset-bottom))] w-[calc(100%-1rem)] max-w-2xl border-0 bg-transparent p-0 text-foreground sm:top-[5.5rem]"
            >
              {eventForm}
            </dialog>
          )}

      <section aria-labelledby="event-list-title" className="hud-panel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1e2d30] pb-2">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-primary">Event Log</p>
            <h2 id="event-list-title" className="mt-1 text-lg font-black">
              등록된 일정 <span className="text-sm font-semibold text-muted-foreground">({filteredEvents.length})</span>
            </h2>
          </div>
        </div>
        <div>
          <div className="space-y-3 border-b-2 border-border py-3" role="group" aria-label="날짜 범위 필터">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">날짜로 필터링</p>
              {(filterStartDate || filterEndDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterStartDate("");
                    setFilterEndDate("");
                  }}
                  className="min-h-8 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  날짜 초기화
                </button>
              )}
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-3">
              <label htmlFor="event-filter-start-date" className="min-w-0 space-y-2 text-xs font-medium">
                시작일
                <input
                  id="event-filter-start-date"
                  type="date"
                  value={filterStartDate}
                  max={filterEndDate || undefined}
                  aria-invalid={hasInvalidDateRange}
                  aria-describedby={hasInvalidDateRange ? "event-filter-date-error" : undefined}
                  onChange={(event) => setFilterStartDate(event.target.value)}
                  className={dateFilterInputClassName}
                />
              </label>
              <label htmlFor="event-filter-end-date" className="min-w-0 space-y-2 text-xs font-medium">
                종료일
                <input
                  id="event-filter-end-date"
                  type="date"
                  value={filterEndDate}
                  min={filterStartDate || undefined}
                  aria-invalid={hasInvalidDateRange}
                  aria-describedby={hasInvalidDateRange ? "event-filter-date-error" : undefined}
                  onChange={(event) => setFilterEndDate(event.target.value)}
                  className={dateFilterInputClassName}
                />
              </label>
            </div>
            {hasInvalidDateRange && (
              <p id="event-filter-date-error" role="alert" className="text-xs text-destructive">
                시작일은 종료일보다 늦을 수 없습니다.
              </p>
            )}
          </div>
          <div aria-label="일정 카테고리 필터" className="flex flex-wrap gap-2 py-4" role="group">
            {eventFilters.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={eventFilter === value}
                onClick={() => setEventFilter(value)}
                className={`min-h-9 rounded-md border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                  eventFilter === value
                    ? "border-[#1e2d30] bg-[#1e2d30] text-white"
                    : "border-border bg-[#f8fcfd] hover:bg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {!isReady ? (
            <p className="py-8 text-center text-sm text-muted-foreground">일정을 불러오는 중입니다.</p>
          ) : sortedEvents.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">등록된 일정이 없습니다.</p>
          ) : filteredEvents.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">선택한 날짜와 카테고리에 해당하는 일정이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-border">
              {filteredEvents.map((event) => {
                const connection = getLeaveConnectionLabel(event, data);
                return (
                  <li key={event.id} className="flex items-start justify-between gap-1 py-4 sm:gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="break-words font-medium">{event.title}</h2>
                        <span className="rounded-sm bg-muted px-2 py-0.5 font-sans text-xs text-muted-foreground">{getEventTypeLabel(event.type)}</span>
                        <span className={`rounded-sm px-2 py-0.5 font-sans text-xs ${getEventStatusColor(event.status)}`}>
                          {getEventStatusLabel(event.status)}
                        </span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                        <span className="text-xs sm:text-sm">{formatEventDateRange(event.startDate, event.endDate)}</span>
                        {event.startTime && <span className="inline-flex items-center gap-1"><Clock3 aria-hidden="true" className="size-3" />{event.startTime}</span>}
                      </p>
                      {connection && <p className="mt-1 text-[11px] text-primary sm:text-sm">{connection}{event.leaveDays ? ` · ${event.leaveDays}일` : ""}</p>}
                      {event.proposer && <p className="mt-1 text-sm text-muted-foreground">제안자 · {event.proposer}</p>}
                      {event.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{event.description}</p>}
                    </div>
                    <div className="flex shrink-0 gap-0.5 sm:gap-1">
                      <button
                        type="button"
                        aria-label={`${event.title} 수정`}
                        title="수정"
                        onClick={() => openEditForm(event)}
                        className="grid size-9 place-items-center rounded-md hover:bg-muted"
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`${event.title} 삭제`}
                        title="삭제"
                        onClick={() => {
                          setDeleteId(event.id);
                          setDeleteError("");
                        }}
                        className="grid size-9 place-items-center rounded-md text-destructive hover:bg-muted"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {deleteId && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-5">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-event-title" className="hud-panel w-full max-w-sm p-5">
            <h2 id="delete-event-title" className="font-semibold">이 일정을 삭제하시겠습니까?</h2>
            <p className="mt-2 text-sm text-muted-foreground">휴가 사용량도 함께 복구됩니다.</p>
            {deleteError && <p role="alert" className="mt-3 text-sm text-destructive">{deleteError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="min-h-10 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
              >취소</button>
              <button
                type="button"
                onClick={confirmDelete}
                className="min-h-10 rounded-md bg-destructive px-3 text-sm font-medium text-white hover:bg-destructive/90"
              >삭제</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}