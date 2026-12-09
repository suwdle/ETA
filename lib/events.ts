import { differenceInCalendarDays, parseISO } from "date-fns";
import { isValidDateString } from "@/lib/discharge";
import type {
  AppData,
  Event,
  Leave,
  LeaveEventType,
  RewardLeave,
} from "@/types";

type Usage =
  | { type: "REGULAR"; days: number }
  | { type: "REWARD"; id: string; days: number }
  | { type: "OTHER"; id: string; days: number };

export type EventMutationResult =
  | { data: AppData; error?: never }
  | { data?: never; error: string };

function failure(error: string): EventMutationResult {
  return { error };
}

function getLeaveType(event: Event, data: AppData): LeaveEventType | undefined {
  if (event.leaveType) return event.leaveType;
  if (event.rewardLeaveId) return "REWARD";
  if (event.leaveId) {
    return data.leaves.find((leave) => leave.id === event.leaveId)?.category === "REGULAR"
      ? "REGULAR"
      : "OTHER";
  }
  return undefined;
}

function getUsage(event: Event | undefined, data: AppData): Usage | undefined {
  if (
    !event ||
    event.type !== "LEAVE" ||
    event.status === "PROPOSED" ||
    event.status === "REJECTED" ||
    !event.leaveDays ||
    event.leaveDays <= 0
  ) {
    return undefined;
  }

  const type = getLeaveType(event, data);
  if (type === "REGULAR") return { type, days: event.leaveDays };
  if (type === "REWARD" && event.rewardLeaveId) {
    return { type, id: event.rewardLeaveId, days: event.leaveDays };
  }
  if (type === "OTHER" && event.leaveId) {
    return { type, id: event.leaveId, days: event.leaveDays };
  }
  return undefined;
}

function validateEvent(event: Event, data: AppData): string | undefined {
  if (!event.title.trim()) return "일정을 입력해 주세요.";
  if (!isValidDateString(event.startDate) || !isValidDateString(event.endDate)) {
    return "시작일과 종료일을 올바르게 입력해 주세요.";
  }
  if (event.endDate < event.startDate) return "종료일은 시작일보다 빠를 수 없습니다.";
  if (event.startTime && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(event.startTime)) {
    return "시작시간을 올바르게 입력해 주세요.";
  }

  const durationDays =
    differenceInCalendarDays(parseISO(event.endDate), parseISO(event.startDate)) + 1;
  if (event.type === "OVERNIGHT" && durationDays > 3) {
    return "외박 일정은 최대 2박 3일까지 등록할 수 있습니다.";
  }

  if (event.type !== "LEAVE" || event.status === "PROPOSED") return undefined;
  const leaveType = getLeaveType(event, data);
  if (!leaveType || !Number.isFinite(event.leaveDays) || (event.leaveDays ?? 0) <= 0) {
    return "휴가 종류와 0보다 큰 사용일수를 입력해 주세요.";
  }
  if (!Number.isInteger(event.leaveDays)) {
    return "휴가 사용일수는 정수로 입력해 주세요.";
  }
  if ((event.leaveDays ?? 0) > durationDays) {
    return `휴가 사용일수는 일정 기간인 ${durationDays}일을 초과할 수 없습니다.`;
  }
  if (leaveType === "REWARD" && !data.rewardLeaves.some((leave) => leave.id === event.rewardLeaveId)) {
    return "연결할 포상휴가를 선택해 주세요.";
  }
  if (
    leaveType === "OTHER" &&
    !data.leaves.some((leave) => leave.id === event.leaveId && leave.category === "OTHER")
  ) {
    return "연결할 기타휴가를 선택해 주세요.";
  }
  if (leaveType === "REGULAR" && (event.leaveId || event.rewardLeaveId)) {
    return "정기휴가에는 별도의 휴가 기록을 연결할 수 없습니다.";
  }
  if (leaveType === "REWARD" && event.leaveId) return "포상휴가 연결 정보가 올바르지 않습니다.";
  if (leaveType === "OTHER" && event.rewardLeaveId) return "기타휴가 연결 정보가 올바르지 않습니다.";
  return undefined;
}

function applyEventChange(
  data: AppData,
  previousEvent: Event | undefined,
  nextEvent: Event | undefined,
): EventMutationResult {
  const validationError = nextEvent ? validateEvent(nextEvent, data) : undefined;
  if (validationError) return failure(validationError);

  const previousUsage = getUsage(previousEvent, data);
  const nextUsage = getUsage(nextEvent, data);
  const regularLeaveUsedDays =
    data.regularLeaveUsedDays -
    (previousUsage?.type === "REGULAR" ? previousUsage.days : 0) +
    (nextUsage?.type === "REGULAR" ? nextUsage.days : 0);
  if (
    regularLeaveUsedDays < 0 ||
    regularLeaveUsedDays > data.settings.regularLeaveDays
  ) {
    return failure("정기휴가 사용일수가 잔여량을 초과합니다.");
  }

  const adjustedRewardLeaves: RewardLeave[] = data.rewardLeaves.map((leave) => {
    let usedDays = leave.usedDays;
    if (previousUsage?.type === "REWARD" && previousUsage.id === leave.id) {
      usedDays -= previousUsage.days;
    }
    if (nextUsage?.type === "REWARD" && nextUsage.id === leave.id) {
      usedDays += nextUsage.days;
    }
    return { ...leave, usedDays };
  });
  if (
    adjustedRewardLeaves.some(
      (leave) => leave.usedDays < 0 || leave.usedDays > leave.grantedDays,
    )
  ) {
    return failure("포상휴가 사용일수가 부여량을 초과합니다.");
  }

  const adjustedLeaves: Leave[] = data.leaves.map((leave) => {
    let usedDays = leave.usedDays;
    if (previousUsage?.type === "OTHER" && previousUsage.id === leave.id) {
      usedDays -= previousUsage.days;
    }
    if (nextUsage?.type === "OTHER" && nextUsage.id === leave.id) {
      usedDays += nextUsage.days;
    }
    return { ...leave, usedDays };
  });
  if (adjustedLeaves.some((leave) => leave.usedDays < 0 || leave.usedDays > leave.grantedDays)) {
    return failure("기타휴가 사용일수가 부여량을 초과합니다.");
  }

  const nextData: AppData = {
    ...data,
    regularLeaveUsedDays,
    rewardLeaves: adjustedRewardLeaves,
    leaves: adjustedLeaves,
  };

  const events = nextEvent
    ? previousEvent
      ? nextData.events.map((event) => (event.id === nextEvent.id ? nextEvent : event))
      : [...nextData.events, nextEvent]
    : nextData.events.filter((event) => event.id !== previousEvent?.id);

  return { data: { ...nextData, events } };
}

export function saveEvent(
  data: AppData,
  event: Event,
): EventMutationResult {
  const previousEvent = data.events.find((current) => current.id === event.id);
  const now = new Date().toISOString();
  const savedEvent = {
    ...event,
    title: event.title.trim(),
    proposer: event.proposer?.trim() || undefined,
    description: event.description?.trim() || undefined,
    updatedAt: now,
    createdAt: previousEvent?.createdAt ?? event.createdAt ?? now,
  };
  return applyEventChange(data, previousEvent, savedEvent);
}

export function deleteEvent(data: AppData, eventId: string): EventMutationResult {
  const event = data.events.find((current) => current.id === eventId);
  if (!event) return failure("삭제할 일정을 찾을 수 없습니다.");
  return applyEventChange(data, event, undefined);
}