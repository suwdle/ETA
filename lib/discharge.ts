import {
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  startOfDay,
} from "date-fns";

export function isValidDateString(dateString: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;

  const date = parseISO(dateString);
  return isValid(date) && format(date, "yyyy-MM-dd") === dateString;
}

export function calculateDDay(dischargeDate: string): number {
  if (!isValidDateString(dischargeDate)) {
    throw new Error("전역일은 올바른 YYYY-MM-DD 날짜여야 합니다.");
  }

  return differenceInCalendarDays(parseISO(dischargeDate), new Date());
}

export function calculateServiceProgress(
  serviceStartDate: string,
  dischargeDate: string,
  currentDate = new Date(),
): number | null {
  if (!isValidDateString(serviceStartDate) || !isValidDateString(dischargeDate)) {
    return null;
  }

  const startDate = parseISO(serviceStartDate);
  const totalDays = differenceInCalendarDays(parseISO(dischargeDate), startDate);
  if (totalDays <= 0) return null;

  const elapsedDays = differenceInCalendarDays(startOfDay(currentDate), startDate);
  const percentage = Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));
  return Math.round(percentage * 10) / 10;
}