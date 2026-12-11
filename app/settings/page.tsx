"use client";

import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { PixelIcon } from "@/components/pixel-icon";
import { useAppData } from "@/hooks/use-app-data";
import { isValidDateString } from "@/lib/discharge";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const { data, setData, isReady } = useAppData();
  const [serviceStartDateError, setServiceStartDateError] = useState("");
  const [dateError, setDateError] = useState("");
  const [leaveError, setLeaveError] = useState("");
  const [overnightError, setOvernightError] = useState("");
  const [regularLeaveDays, setRegularLeaveDays] = useState<string | null>(null);
  const [overnightCycleWeeks, setOvernightCycleWeeks] = useState<string | null>(null);
  const [overnightNights, setOvernightNights] = useState<string | null>(null);
  const [overnightDays, setOvernightDays] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const { serviceStartDate = "", dischargeDate } = data.settings;
  const regularLeaveDaysValue = regularLeaveDays ?? String(data.settings.regularLeaveDays);
  const overnightCycleWeeksValue =
    overnightCycleWeeks ?? String(data.settings.performanceOvernightCycleWeeks);
  const overnightNightsValue =
    overnightNights ?? String(data.settings.performanceOvernightNights);
  const overnightDaysValue =
    overnightDays ?? String(data.settings.performanceOvernightDays);

  function updateDate(
    field: "serviceStartDate" | "dischargeDate" | "performanceOvernightBaseDate",
    value: string,
  ) {
    if (value && !isValidDateString(value)) {
      const error = "올바른 날짜를 입력해 주세요.";
      if (field === "serviceStartDate") setServiceStartDateError(error);
      else if (field === "dischargeDate") setDateError(error);
      else setOvernightError(error);
      return;
    }

    if (field === "serviceStartDate") {
      setServiceStartDateError("");
      setDateError("");
    }
    else if (field === "dischargeDate") setDateError("");
    else setOvernightError("");
    setIsSaved(false);
    setData((current) => ({
      ...current,
      settings: { ...current.settings, [field]: value },
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidDateString(serviceStartDate)) {
      setServiceStartDateError("입대일을 입력해 주세요.");
      return;
    }

    if (!isValidDateString(dischargeDate)) {
      setDateError("전역일을 올바르게 입력해 주세요.");
      return;
    }
    if (dischargeDate <= serviceStartDate) {
      setDateError("전역일은 입대일보다 뒤 날짜로 입력해 주세요.");
      return;
    }

    const regularDays = Number(regularLeaveDaysValue);
    if (
      !regularLeaveDaysValue.trim() ||
      !Number.isFinite(regularDays) ||
      regularDays < data.regularLeaveUsedDays ||
      regularDays < 0
    ) {
      setLeaveError(
        regularDays < data.regularLeaveUsedDays
          ? "정기휴가 총일수는 이미 사용한 일수보다 작을 수 없습니다."
          : "정기휴가 일수는 0 이상의 숫자로 입력해 주세요.",
      );
      return;
    }

    const cycleWeeks = Number(overnightCycleWeeksValue);
    const durationNights = Number(overnightNightsValue);
    const durationDays = Number(overnightDaysValue);
    if (
      !overnightCycleWeeksValue.trim() ||
      !overnightNightsValue.trim() ||
      !overnightDaysValue.trim() ||
      !Number.isInteger(cycleWeeks) ||
      !Number.isInteger(durationNights) ||
      !Number.isInteger(durationDays) ||
      cycleWeeks < 1 ||
      durationNights < 1 ||
      durationDays < 1
    ) {
      setOvernightError("주기, 숙박, 기간은 1 이상의 정수로 입력해 주세요.");
      return;
    }

    setIsSaved(true);
    setServiceStartDateError("");
    setDateError("");
    setLeaveError("");
    setOvernightError("");
    setData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        regularLeaveDays: regularDays,
        performanceOvernightCycleWeeks: cycleWeeks,
        performanceOvernightNights: durationNights,
        performanceOvernightDays: durationDays,
      },
    }));
    setRegularLeaveDays(null);
    setOvernightCycleWeeks(null);
    setOvernightNights(null);
    setOvernightDays(null);
  }

  async function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");

    if (newPassword.length < 8) {
      setPasswordError("새 비밀번호는 8자 이상으로 입력해 주세요.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("새 비밀번호가 서로 일치하지 않습니다.");
      return;
    }

    setIsChangingPassword(true);
    try {
      const client = createClient();
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError) throw userError;
      if (!userData.user?.email) {
        throw new Error("계정 이메일을 확인할 수 없습니다.");
      }

      const { error: reauthError } = await client.auth.signInWithPassword({
        email: userData.user.email,
        password: currentPassword,
      });
      if (reauthError) {
        setPasswordError("현재 비밀번호가 올바르지 않습니다.");
        return;
      }

      const { error: updateError } = await client.auth.updateUser({
        password: newPassword,
      });
      if (updateError) {
        setPasswordError(updateError.message);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("비밀번호를 변경했습니다.");
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : "비밀번호를 변경하지 못했습니다.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  }

  return (
    <section aria-labelledby="settings-title" className="space-y-8">
      <header className="flex items-center gap-4 border-b-2 border-[#1e2d30] pb-4">
        <span className="hud-panel grid size-10 shrink-0 place-items-center text-[#142326] sm:size-12">
          <PixelIcon name="settings" className="size-5 sm:size-6" />
        </span>
        <div>
          <h1 id="settings-title" className="sky-title sky-title--settings text-2xl font-black sm:text-3xl">
            설정
          </h1>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="hud-panel w-full min-w-0 max-w-lg space-y-6 p-4 sm:p-5">
        <div className="space-y-3">
          <label htmlFor="serviceStartDate" className="text-sm font-medium">
            입대일 <span aria-hidden="true" className="text-destructive">*</span>
          </label>
          <input
            id="serviceStartDate"
            name="serviceStartDate"
            type="date"
            required
            value={serviceStartDate}
            disabled={!isReady}
            aria-invalid={Boolean(serviceStartDateError)}
            aria-describedby={serviceStartDateError ? "serviceStartDate-error" : undefined}
            onInvalid={() => setServiceStartDateError("입대일을 입력해 주세요.")}
            onChange={(event) => updateDate("serviceStartDate", event.target.value)}
            className="h-12 w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
          {serviceStartDateError && (
            <p id="serviceStartDate-error" role="alert" className="text-sm text-destructive">
              {serviceStartDateError}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <label htmlFor="dischargeDate" className="text-sm font-medium">
            전역일 <span aria-hidden="true" className="text-destructive">*</span>
          </label>
          <input
            id="dischargeDate"
            name="dischargeDate"
            type="date"
            required
            value={dischargeDate}
            disabled={!isReady}
            aria-invalid={Boolean(dateError)}
            aria-describedby={dateError ? "dischargeDate-error" : undefined}
            onInvalid={() => setDateError("전역일을 입력해 주세요.")}
            onChange={(event) => updateDate("dischargeDate", event.target.value)}
            className="h-12 w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 aria-[invalid=true]:border-destructive"
          />
          {dateError && (
            <p id="dischargeDate-error" role="alert" className="text-sm text-destructive">
              {dateError}
            </p>
          )}
        </div>

        <fieldset className="space-y-5 border-t-2 border-[#1e2d30] pt-5">
          <legend className="text-base font-semibold">정기휴가 </legend>
          <div className="space-y-3">
            <label htmlFor="regularLeaveDays" className="text-sm font-medium">
              정기휴가 총일수
            </label>
            <div className="flex items-center gap-3">
              <input
                id="regularLeaveDays"
                name="regularLeaveDays"
                type="number"
                min={data.regularLeaveUsedDays}
                step="0.5"
                value={regularLeaveDaysValue}
                disabled={!isReady}
                onChange={(event) => {
                  setRegularLeaveDays(event.target.value);
                  setIsSaved(false);
                }}
                className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              />
              <span className="text-sm text-muted-foreground">일</span>
            </div>
          </div>
          {leaveError && (
            <p role="alert" className="text-sm text-destructive">
              {leaveError}
            </p>
          )}
        </fieldset>

        <fieldset className="space-y-5 border-t-2 border-[#1e2d30] pt-5">
          <legend className="text-base font-semibold">성과제외박</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <label htmlFor="performanceOvernightCycleWeeks" className="space-y-3 text-sm font-medium">
              주기 (주)
              <input
                id="performanceOvernightCycleWeeks"
                type="number"
                min="1"
                step="1"
                value={overnightCycleWeeksValue}
                disabled={!isReady}
                onChange={(event) => {
                  setOvernightCycleWeeks(event.target.value);
                  setIsSaved(false);
                }}
                className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              />
            </label>
            <label htmlFor="performanceOvernightNights" className="space-y-3 text-sm font-medium">
              숙박 (박)
              <input
                id="performanceOvernightNights"
                type="number"
                min="1"
                step="1"
                value={overnightNightsValue}
                disabled={!isReady}
                onChange={(event) => {
                  setOvernightNights(event.target.value);
                  setIsSaved(false);
                }}
                className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              />
            </label>
            <label htmlFor="performanceOvernightDays" className="space-y-3 text-sm font-medium">
              기간 (일)
              <input
                id="performanceOvernightDays"
                type="number"
                min="1"
                step="1"
                value={overnightDaysValue}
                disabled={!isReady}
                onChange={(event) => {
                  setOvernightDays(event.target.value);
                  setIsSaved(false);
                }}
                className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              />
            </label>
          </div>
          <div className="space-y-3">
            <label htmlFor="performanceOvernightBaseDate" className="text-sm font-medium">
              성과제외박 기준일
            </label>
            <input
              id="performanceOvernightBaseDate"
              type="date"
              value={data.settings.performanceOvernightBaseDate ?? ""}
              disabled={!isReady}
              onChange={(event) => updateDate("performanceOvernightBaseDate", event.target.value)}
              className="h-12 w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            />
          </div>
          {overnightError && (
            <p role="alert" className="text-sm text-destructive">{overnightError}</p>
          )}
        </fieldset>

        <div className="flex min-h-11 items-center gap-3">
          <button
            type="submit"
            disabled={!isReady}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-foreground bg-primary px-4 text-sm font-bold text-primary-foreground shadow-[2px_2px_0_var(--foreground)] transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          >
            <Save aria-hidden="true" className="size-4" />
            저장
          </button>
          {isSaved && <p role="status" className="text-sm text-muted-foreground">저장했습니다.</p>}
        </div>
      </form>

      <form
        onSubmit={handlePasswordChange}
        className="hud-panel w-full min-w-0 max-w-lg space-y-5 p-4 sm:p-5"
      >
        <div>
          <h2 className="text-base font-semibold">비밀번호 변경</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            현재 비밀번호를 확인한 뒤 새 비밀번호로 변경합니다.
          </p>
        </div>
        <div className="space-y-3">
          <label htmlFor="current-password" className="text-sm font-medium">
            현재 비밀번호
          </label>
          <input
            id="current-password"
            autoComplete="current-password"
            type="password"
            minLength={1}
            required
            value={currentPassword}
            disabled={!isReady || isChangingPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value);
              setPasswordError("");
              setPasswordMessage("");
            }}
            className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
        </div>
        <div className="space-y-3">
          <label htmlFor="new-password" className="text-sm font-medium">
            새 비밀번호
          </label>
          <input
            id="new-password"
            autoComplete="new-password"
            type="password"
            minLength={8}
            required
            value={newPassword}
            disabled={!isReady || isChangingPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setPasswordError("");
              setPasswordMessage("");
            }}
            className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
        </div>
        <div className="space-y-3">
          <label htmlFor="confirm-new-password" className="text-sm font-medium">
            새 비밀번호 확인
          </label>
          <input
            id="confirm-new-password"
            autoComplete="new-password"
            type="password"
            minLength={8}
            required
            value={confirmPassword}
            disabled={!isReady || isChangingPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setPasswordError("");
              setPasswordMessage("");
            }}
            className="h-12 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
        </div>
        {passwordError && (
          <p role="alert" className="text-sm text-destructive">
            {passwordError}
          </p>
        )}
        {passwordMessage && (
          <p role="status" className="text-sm text-muted-foreground">
            {passwordMessage}
          </p>
        )}
        <button
          type="submit"
          disabled={!isReady || isChangingPassword}
          className="min-h-11 rounded-md border-2 border-foreground bg-primary px-4 text-sm font-bold text-primary-foreground shadow-[2px_2px_0_var(--foreground)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isChangingPassword ? "변경 중..." : "비밀번호 변경"}
        </button>
      </form>

    </section>
  );
}