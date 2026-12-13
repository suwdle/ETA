"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { format, parseISO } from "date-fns";
import { ChevronDown, Pencil, Trash2, X } from "lucide-react";
import Link from "next/link";
import { REWARD_LEAVE_MAX_DAYS } from "@/data/defaults";
import { PixelIcon } from "@/components/pixel-icon";
import { useAppData } from "@/hooks/use-app-data";
import {
  calculateNextPerformanceOvernight,
  calculateRemainingLeave,
  calculateRewardLeaveRemaining,
} from "@/lib/leave";
import { isValidDateString } from "@/lib/discharge";
import type { Leave, RewardLeave } from "@/types";

type LeaveDraft = {
  name: string;
  grantedDays: string;
  usedDays: string;
  grantedAt: string;
  memo: string;
};

type LeaveSection = "reward" | "other";

const inputClassName =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

function BunnyIcon({ className }: { className: string }) {
  return (
    <Image
      alt=""
      className={`shrink-0 object-contain ${className}`}
      height={378}
      src="/bunny.svg"
      width={407}
    />
  );
}

function todayString(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

function emptyDraft(): LeaveDraft {
  return { name: "", grantedDays: "", usedDays: "0", grantedAt: todayString(), memo: "" };
}

function draftFromLeave(leave: Leave | RewardLeave): LeaveDraft {
  return {
    name: leave.name,
    grantedDays: String(leave.grantedDays),
    usedDays: String(leave.usedDays),
    grantedAt: leave.grantedAt,
    memo: leave.memo ?? "",
  };
}

function parseDays(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const days = Number(value);
  return Number.isInteger(days) && days >= 0 ? days : undefined;
}

function formatDays(days: number): string {
  return `${days.toLocaleString("ko-KR", { maximumFractionDigits: 2 })}일`;
}

function isLeaveFullyUsed(leave: Pick<Leave, "grantedDays" | "usedDays">): boolean {
  return leave.usedDays > 0 && calculateRemainingLeave(leave.grantedDays, leave.usedDays) === 0;
}

function formatDisplayDate(dateString: string): string {
  return isValidDateString(dateString)
    ? format(parseISO(dateString), "yyyy.MM.dd")
    : dateString;
}

export default function LeavePage() {
  const { data, setData, isReady } = useAppData();
  const [regularUsageInput, setRegularUsageInput] = useState<string | null>(null);
  const [regularError, setRegularError] = useState("");
  const [rewardDraft, setRewardDraft] = useState<LeaveDraft>(emptyDraft);
  const [rewardError, setRewardError] = useState("");
  const [editingRewardId, setEditingRewardId] = useState<string | null>(null);
  const [isAddingReward, setIsAddingReward] = useState(false);
  const [otherDraft, setOtherDraft] = useState<LeaveDraft>(emptyDraft);
  const [otherError, setOtherError] = useState("");
  const [editingOtherId, setEditingOtherId] = useState<string | null>(null);
  const [isAddingOther, setIsAddingOther] = useState(false);
  const [hideUsedRewardLeaves, setHideUsedRewardLeaves] = useState(false);
  const [hideUsedOtherLeaves, setHideUsedOtherLeaves] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<LeaveSection, boolean>>({
    reward: true,
    other: true,
  });
  const editDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!editingRewardId && !editingOtherId) return;

    const dialog = editDialogRef.current;
    if (!dialog || dialog.open) return;

    const originalBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      if (dialog.open) dialog.close();
    };
  }, [editingOtherId, editingRewardId]);

  const regularUsageValue = regularUsageInput ?? String(data.regularLeaveUsedDays);
  const nextOvernightDate = calculateNextPerformanceOvernight(
    data.settings.performanceOvernightBaseDate ?? "",
    data.settings.performanceOvernightCycleWeeks,
    data.settings.dischargeDate,
  );
  const regularRemaining = calculateRemainingLeave(
    data.settings.regularLeaveDays,
    data.regularLeaveUsedDays,
  );
  const rewardRemaining = calculateRewardLeaveRemaining(data.rewardLeaves);
  const rewardGrantedTotal = data.rewardLeaves.reduce(
    (total, leave) => total + leave.grantedDays,
    0,
  );
  const otherRewardGrantedTotal = data.rewardLeaves
    .filter((leave) => leave.id !== editingRewardId)
    .reduce((total, leave) => total + leave.grantedDays, 0);
  const rewardGrantCapacity = Math.max(
    0,
    REWARD_LEAVE_MAX_DAYS - otherRewardGrantedTotal,
  );
  const otherLeaves = data.leaves.filter((leave) => leave.category === "OTHER");
  const sortedRewardLeaves = [...data.rewardLeaves].sort((first, second) =>
    first.grantedAt.localeCompare(second.grantedAt),
  );
  const sortedOtherLeaves = [...otherLeaves].sort((first, second) =>
    first.grantedAt.localeCompare(second.grantedAt),
  );
  const visibleRewardLeaves = sortedRewardLeaves.filter(
    (leave) => !hideUsedRewardLeaves || !isLeaveFullyUsed(leave),
  );
  const visibleOtherLeaves = sortedOtherLeaves.filter(
    (leave) => !hideUsedOtherLeaves || !isLeaveFullyUsed(leave),
  );
  const otherRemaining = otherLeaves.reduce(
    (total, leave) =>
      total + calculateRemainingLeave(leave.grantedDays, leave.usedDays),
    0,
  );
  const regularEventUsage = data.events
    .filter(
      (event) =>
        event.type === "LEAVE" &&
        event.status !== "REJECTED" &&
        (event.leaveType === "REGULAR" ||
          (!event.leaveType &&
            event.leaveId &&
            data.leaves.some((leave) => leave.id === event.leaveId && leave.category === "REGULAR"))),
    )
    .reduce((total, event) => total + (event.leaveDays ?? 0), 0);

  function toggleSection(section: LeaveSection) {
    setExpandedSections((current) => ({
      ...current,
      [section]: !current[section],
    }));
  }

  function expandSection(section: LeaveSection) {
    setExpandedSections((current) => ({ ...current, [section]: true }));
  }

  function saveRegularUsage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const usedDays = parseDays(regularUsageValue);
    if (usedDays === undefined || usedDays < regularEventUsage || usedDays > data.settings.regularLeaveDays) {
      setRegularError("사용일수는 정수로 입력하고, 연결된 일정의 사용량 이상이며 정기휴가 총일수를 넘을 수 없습니다.");
      return;
    }
    setData((current) => ({ ...current, regularLeaveUsedDays: usedDays }));
    setRegularUsageInput(null);
    setRegularError("");
  }

  function saveReward(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const grantedDays = parseDays(rewardDraft.grantedDays);
    const usedDays = parseDays(rewardDraft.usedDays);
    const linkedUsage = editingRewardId
      ? data.events
          .filter((event) => event.type === "LEAVE" && event.status !== "REJECTED" && event.rewardLeaveId === editingRewardId)
          .reduce((total, event) => total + (event.leaveDays ?? 0), 0)
      : 0;
    const totalGrantedAfterSave =
      otherRewardGrantedTotal + (grantedDays ?? 0);
    const increasesBeyondLimit =
      totalGrantedAfterSave > REWARD_LEAVE_MAX_DAYS &&
      totalGrantedAfterSave > rewardGrantedTotal;
    if (
      !rewardDraft.name.trim() ||
      grantedDays === undefined ||
      usedDays === undefined ||
      usedDays > grantedDays ||
      usedDays < linkedUsage ||
      grantedDays < linkedUsage ||
      !rewardDraft.grantedAt ||
      increasesBeyondLimit
    ) {
      setRewardError(
        increasesBeyondLimit
          ? `포상휴가의 총 획득일수는 ${REWARD_LEAVE_MAX_DAYS}일을 넘을 수 없습니다.`
          : "포상명과 획득일수 및 사용일수는 정수로 입력하고, 사용일수는 획득일수를 넘지 않게 해 주세요.",
      );
      return;
    }

    const savedReward: RewardLeave = {
      id: editingRewardId ?? crypto.randomUUID(),
      name: rewardDraft.name.trim(),
      grantedDays,
      usedDays,
      grantedAt: rewardDraft.grantedAt,
      memo: rewardDraft.memo.trim() || undefined,
    };
    setData((current) => ({
      ...current,
      rewardLeaves: editingRewardId
        ? current.rewardLeaves.map((leave) =>
            leave.id === editingRewardId ? savedReward : leave,
          )
        : [...current.rewardLeaves, savedReward],
    }));
    cancelRewardEdit();
  }

  function cancelRewardEdit() {
    setRewardDraft(emptyDraft());
    setRewardError("");
    setEditingRewardId(null);
    setIsAddingReward(false);
  }

  function saveOther(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const grantedDays = parseDays(otherDraft.grantedDays);
    const usedDays = parseDays(otherDraft.usedDays);
    const linkedUsage = editingOtherId
      ? data.events
          .filter((event) => event.type === "LEAVE" && event.status !== "REJECTED" && event.leaveId === editingOtherId)
          .reduce((total, event) => total + (event.leaveDays ?? 0), 0)
      : 0;
    if (
      !otherDraft.name.trim() ||
      grantedDays === undefined ||
      usedDays === undefined ||
      usedDays > grantedDays ||
      usedDays < linkedUsage ||
      grantedDays < linkedUsage ||
      !otherDraft.grantedAt
    ) {
      setOtherError("휴가명과 획득일수 및 사용일수는 정수로 입력하고, 사용일수는 획득일수를 넘지 않게 해 주세요.");
      return;
    }

    const savedLeave: Leave = {
      id: editingOtherId ?? crypto.randomUUID(),
      category: "OTHER",
      name: otherDraft.name.trim(),
      grantedDays,
      usedDays,
      grantedAt: otherDraft.grantedAt,
      memo: otherDraft.memo.trim() || undefined,
    };
    setData((current) => ({
      ...current,
      leaves: editingOtherId
        ? current.leaves.map((leave) =>
            leave.id === editingOtherId ? savedLeave : leave,
          )
        : [...current.leaves, savedLeave],
    }));
    cancelOtherEdit();
  }

  function cancelOtherEdit() {
    setOtherDraft(emptyDraft());
    setOtherError("");
    setEditingOtherId(null);
    setIsAddingOther(false);
  }

  function editReward(leave: RewardLeave) {
    cancelOtherEdit();
    expandSection("reward");
    setRewardDraft(draftFromLeave(leave));
    setEditingRewardId(leave.id);
    setIsAddingReward(true);
    setRewardError("");
  }

  function editOther(leave: Leave) {
    cancelRewardEdit();
    expandSection("other");
    setOtherDraft(draftFromLeave(leave));
    setEditingOtherId(leave.id);
    setIsAddingOther(true);
    setOtherError("");
  }

  function removeReward(id: string) {
    if (!window.confirm("이 포상휴가를 삭제할까요?")) return;
    if (data.events.some((event) => event.rewardLeaveId === id)) {
      window.alert("일정에 연결된 포상휴가는 먼저 해당 일정을 수정하거나 삭제해 주세요.");
      return;
    }
    setData((current) => ({
      ...current,
      rewardLeaves: current.rewardLeaves.filter((leave) => leave.id !== id),
    }));
  }

  function removeOther(id: string) {
    if (!window.confirm("이 기타휴가를 삭제할까요?")) return;
    if (data.events.some((event) => event.leaveId === id)) {
      window.alert("일정에 연결된 기타휴가는 먼저 해당 일정을 수정하거나 삭제해 주세요.");
      return;
    }
    setData((current) => ({
      ...current,
      leaves: current.leaves.filter((leave) => leave.id !== id),
    }));
  }

  function renderLeaveForm(
    draft: LeaveDraft,
    setDraft: (draft: LeaveDraft) => void,
    error: string,
    onSubmit: (event: FormEvent<HTMLFormElement>) => void,
    onCancel: () => void,
    submitLabel: string,
    maxGrantedDays?: number,
    formTitle?: string,
  ) {
    return (
      <form
        onSubmit={onSubmit}
        className={`hud-panel ${
          formTitle
            ? "max-h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain"
            : "mt-4"
        } space-y-4 p-4 sm:p-5`}
      >
        {formTitle && (
          <h2 id="leave-edit-form-title" className="text-lg font-black">
            {formTitle}
          </h2>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-3 text-sm font-medium">
            이름
            <input
              required
              value={draft.name}
              disabled={!isReady}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className={inputClassName}
            />
          </label>
          <div className="grid grid-cols-2 gap-4 sm:contents">
            <label className="min-w-0 space-y-3 text-sm font-medium">
              획득일수
              <input
                required
                type="number"
                min="0"
                max={maxGrantedDays}
                step="1"
                value={draft.grantedDays}
                disabled={!isReady}
                onChange={(event) => setDraft({ ...draft, grantedDays: event.target.value })}
                className={inputClassName}
              />
              {maxGrantedDays !== undefined && (
                <span className="text-xs font-normal text-muted-foreground">
                  <span className="sm:hidden">추가 가능: </span>
                  <span className="hidden sm:inline">추가 가능: </span>
                  {formatDays(maxGrantedDays)}
                </span>
              )}
            </label>
            <label className="min-w-0 space-y-3 text-sm font-medium">
              사용일수
              <input
                required
                type="number"
                min="0"
                step="1"
                value={draft.usedDays}
                disabled={!isReady}
                onChange={(event) => setDraft({ ...draft, usedDays: event.target.value })}
                className={inputClassName}
              />
            </label>
          </div>
          <label className="space-y-3 text-sm font-medium">
            획득일
            <input
              required
              type="date"
              value={draft.grantedAt}
              disabled={!isReady}
              onChange={(event) => setDraft({ ...draft, grantedAt: event.target.value })}
              className={inputClassName}
            />
          </label>
        </div>
        <label className="block space-y-3 text-sm font-medium">
          메모
          <textarea
            rows={2}
            value={draft.memo}
            disabled={!isReady}
            onChange={(event) => setDraft({ ...draft, memo: event.target.value })}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!isReady}
            className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {submitLabel}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
          >
            <X aria-hidden="true" className="size-4" />
            취소
          </button>
        </div>
      </form>
    );
  }

  return (
    <section aria-labelledby="leave-title" className="space-y-8">
      <header className="flex items-center gap-4 border-b-2 border-[#1e2d30] pb-4">
        <span className="hud-panel grid size-10 shrink-0 place-items-center text-[#142326] sm:size-12">
          <PixelIcon name="leave" className="size-5 sm:size-6" />
        </span>
        <div>
          <h1 id="leave-title" className="sky-title sky-title--leave text-2xl font-black sm:text-3xl">휴가</h1>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <article className="hud-panel p-4">
          <p className="text-sm font-bold">정기휴가</p>
          <p className="mt-3 text-2xl font-black tabular-nums">{formatDays(regularRemaining)} 남음</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatDays(data.regularLeaveUsedDays)} 사용 / {formatDays(data.settings.regularLeaveDays)} 부여
          </p>
        </article>
        <article className="hud-panel p-4">
          <p className="text-sm font-bold">포상휴가</p>
          <p className="mt-3 text-2xl font-black tabular-nums">{formatDays(rewardRemaining)} 남음</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {data.rewardLeaves.length}개 포상 기록
          </p>
        </article>
        <article className="hud-panel p-4">
          <p className="text-sm font-bold">기타휴가</p>
          <p className="mt-3 text-2xl font-black tabular-nums">{formatDays(otherRemaining)} 남음</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {otherLeaves.length}개 휴가 기록
          </p>
        </article>
      </div>

      <div className="space-y-6">
        <section aria-labelledby="overnight-title" className="hud-panel p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <BunnyIcon className="mt-1 h-5 w-auto" />
              <div>
                <h2 id="overnight-title" className="font-semibold">성과제외박</h2>
                {nextOvernightDate ? (
                  <>
                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                      다음 주기 {formatDisplayDate(nextOvernightDate)}
                    </p>
                    <p className="text-xs text-muted-foreground sm:text-sm">
                      {data.settings.performanceOvernightNights}박 {data.settings.performanceOvernightDays}일 · {data.settings.performanceOvernightCycleWeeks}주 주기
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                    {isValidDateString(data.settings.dischargeDate)
                      ? "전역일 이후에는 성과제외박 주기가 적용되지 않습니다."
                      : "기준일과 주기 설정 후 다음 가능일이 표시됩니다."}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div>
            <div className="mt-4 flex justify-end">
              <Link
                href="/events"
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <BunnyIcon className="h-4 w-auto" />
                외박 일정 추가
              </Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="regular-title" className="hud-panel p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <BunnyIcon className="mt-1 h-5 w-auto" />
              <div>
                <h2 id="regular-title" className="font-semibold">정기휴가</h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  총 {formatDays(data.settings.regularLeaveDays)}, 사용 {formatDays(data.regularLeaveUsedDays)}, 잔여 {formatDays(regularRemaining)}
                </p>
              </div>
            </div>
          </div>
          <div>
            <form onSubmit={saveRegularUsage} className="mt-4 flex flex-wrap items-end gap-3">
              <label htmlFor="regularUsage" className="min-w-40 flex-1 space-y-3 text-sm font-medium">
                사용일수
                <input
                  id="regularUsage"
                  type="number"
                  min="0"
                  max={data.settings.regularLeaveDays}
                  step="1"
                  value={regularUsageValue}
                  disabled={!isReady}
                  onChange={(event) => setRegularUsageInput(event.target.value)}
                  className={inputClassName}
                />
              </label>
              <button
                type="submit"
                disabled={!isReady}
                className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                사용량 저장
              </button>
            </form>
            {regularError && <p role="alert" className="mt-2 text-sm text-destructive">{regularError}</p>}
          </div>
        </section>

        <section aria-labelledby="reward-title" className="hud-panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <BunnyIcon className="mt-1 h-5 w-auto" />
              <div>
                <h2 id="reward-title" className="font-semibold">포상휴가 상세</h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  획득 {formatDays(rewardGrantedTotal)} / {formatDays(REWARD_LEAVE_MAX_DAYS)}
                  {" · "}잔여 {formatDays(rewardRemaining)}
                </p>
                {rewardGrantedTotal > REWARD_LEAVE_MAX_DAYS && (
                  <p className="text-xs text-destructive" role="alert">
                    기록된 획득량이 18일 상한을 초과합니다. 기존 포상 기록을 확인해 주세요.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                cancelRewardEdit();
                expandSection("reward");
                setIsAddingReward(true);
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
            >
              <BunnyIcon className="h-4 w-auto" /> 포상 추가
            </button>
            <button
              type="button"
              aria-expanded={expandedSections.reward}
              aria-controls="reward-content"
              onClick={() => toggleSection("reward")}
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-medium text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ChevronDown
                aria-hidden="true"
                className={`size-4 transition-transform ${expandedSections.reward ? "rotate-180" : ""}`}
              />
              {expandedSections.reward ? "숨기기" : "펼치기"}
            </button>
          </div>
          <div className="mt-2 flex justify-end">
            <label className="inline-flex min-h-8 items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={hideUsedRewardLeaves}
                onChange={(event) => setHideUsedRewardLeaves(event.target.checked)}
                className="size-4 accent-primary"
              />
              사용 완료 숨기기
            </label>
          </div>
          <div id="reward-content" hidden={!expandedSections.reward}>
            {isAddingReward && !editingRewardId && renderLeaveForm(
              rewardDraft,
              setRewardDraft,
              rewardError,
              saveReward,
              cancelRewardEdit,
              "포상 저장",
              rewardGrantCapacity,
            )}
            <ul className="mt-4 divide-y divide-dashed divide-border">
              {visibleRewardLeaves.map((leave) => (
                <li key={leave.id} className="flex items-start justify-between gap-1 py-4 sm:gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{leave.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                      {formatDays(leave.grantedDays)} 부여 · {formatDays(leave.usedDays)} 사용
                      <span className="hidden sm:inline"> · {formatDays(calculateRemainingLeave(leave.grantedDays, leave.usedDays))} 남음</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">획득일 {leave.grantedAt}</p>
                    {leave.memo && <p className="mt-2 whitespace-pre-wrap text-sm">{leave.memo}</p>}
                  </div>
                  <div className="flex shrink-0 gap-0.5 sm:gap-1">
                    <button
                      type="button"
                      aria-label={`${leave.name} 수정`}
                      title="수정"
                      onClick={() => editReward(leave)}
                      className="grid size-9 place-items-center rounded-md hover:bg-muted"
                    ><Pencil aria-hidden="true" className="size-4" /></button>
                    <button
                      type="button"
                      aria-label={`${leave.name} 삭제`}
                      title="삭제"
                      onClick={() => removeReward(leave.id)}
                      className="grid size-9 place-items-center rounded-md text-destructive hover:bg-muted"
                    ><Trash2 aria-hidden="true" className="size-4" /></button>
                  </div>
                </li>
              ))}
              {visibleRewardLeaves.length === 0 && !isAddingReward && (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  {data.rewardLeaves.length === 0 ? "등록된 포상휴가가 없습니다." : "사용 가능한 포상휴가가 없습니다."}
                </li>
              )}
            </ul>
          </div>
        </section>

        <section aria-labelledby="other-title" className="hud-panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <BunnyIcon className="mt-1 h-5 w-auto" />
              <div>
                <h2 id="other-title" className="font-semibold">기타휴가 상세</h2>
                <p className="text-xs text-muted-foreground sm:text-sm">총 잔여 {formatDays(otherRemaining)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                cancelOtherEdit();
                expandSection("other");
                setIsAddingOther(true);
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
            >
              <BunnyIcon className="h-4 w-auto" /> 기타휴가 추가
            </button>
            <button
              type="button"
              aria-expanded={expandedSections.other}
              aria-controls="other-content"
              onClick={() => toggleSection("other")}
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-medium text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ChevronDown
                aria-hidden="true"
                className={`size-4 transition-transform ${expandedSections.other ? "rotate-180" : ""}`}
              />
              {expandedSections.other ? "숨기기" : "펼치기"}
            </button>
          </div>
          <div className="mt-2 flex justify-end">
            <label className="inline-flex min-h-8 items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={hideUsedOtherLeaves}
                onChange={(event) => setHideUsedOtherLeaves(event.target.checked)}
                className="size-4 accent-primary"
              />
              사용 완료 숨기기
            </label>
          </div>
          <div id="other-content" hidden={!expandedSections.other}>
            {isAddingOther && !editingOtherId && renderLeaveForm(
              otherDraft,
              setOtherDraft,
              otherError,
              saveOther,
              cancelOtherEdit,
              "휴가 저장",
            )}
            <ul className="mt-4 divide-y divide-dashed divide-border">
              {visibleOtherLeaves.map((leave) => (
                <li key={leave.id} className="flex items-start justify-between gap-1 py-4 sm:gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{leave.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                      {formatDays(leave.grantedDays)} 부여 · {formatDays(leave.usedDays)} 사용
                      <span className="hidden sm:inline"> · {formatDays(calculateRemainingLeave(leave.grantedDays, leave.usedDays))} 남음</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">획득일 {leave.grantedAt}</p>
                    {leave.memo && <p className="mt-2 whitespace-pre-wrap text-sm">{leave.memo}</p>}
                  </div>
                  <div className="flex shrink-0 gap-0.5 sm:gap-1">
                    <button
                      type="button"
                      aria-label={`${leave.name} 수정`}
                      title="수정"
                      onClick={() => editOther(leave)}
                      className="grid size-9 place-items-center rounded-md hover:bg-muted"
                    ><Pencil aria-hidden="true" className="size-4" /></button>
                    <button
                      type="button"
                      aria-label={`${leave.name} 삭제`}
                      title="삭제"
                      onClick={() => removeOther(leave.id)}
                      className="grid size-9 place-items-center rounded-md text-destructive hover:bg-muted"
                    ><Trash2 aria-hidden="true" className="size-4" /></button>
                  </div>
                </li>
              ))}
              {visibleOtherLeaves.length === 0 && !isAddingOther && (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  {otherLeaves.length === 0 ? "등록된 기타휴가가 없습니다." : "사용 가능한 기타휴가가 없습니다."}
                </li>
              )}
            </ul>
          </div>
        </section>
      </div>

      {(editingRewardId || editingOtherId) && (
        <dialog
          ref={editDialogRef}
          aria-labelledby="leave-edit-form-title"
          aria-modal="true"
          tabIndex={-1}
          onCancel={(event) => {
            event.preventDefault();
            if (editingRewardId) cancelRewardEdit();
            else cancelOtherEdit();
          }}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            if (editingRewardId) cancelRewardEdit();
            else cancelOtherEdit();
          }}
          className="m-auto top-16 bottom-[calc(5rem+env(safe-area-inset-bottom))] w-[calc(100%-1rem)] max-w-2xl border-0 bg-transparent p-0 text-foreground sm:top-[5.5rem]"
        >
          {editingRewardId
            ? renderLeaveForm(
                rewardDraft,
                setRewardDraft,
                rewardError,
                saveReward,
                cancelRewardEdit,
                "수정 저장",
                rewardGrantCapacity,
                "포상휴가 수정",
              )
            : renderLeaveForm(
                otherDraft,
                setOtherDraft,
                otherError,
                saveOther,
                cancelOtherEdit,
                "수정 저장",
                undefined,
                "기타휴가 수정",
              )}
        </dialog>
      )}
    </section>
  );
}