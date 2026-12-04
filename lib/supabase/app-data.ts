import type { SupabaseClient } from "@supabase/supabase-js";
import { createDefaultAppData } from "@/data/defaults";
import type { AppData, Event, LeaveEventType } from "@/types";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUuid(value: string): void {
  if (!uuidPattern.test(value)) {
    throw new Error("서버 데이터의 ID 형식이 올바르지 않습니다.");
  }
}

function getEventLeaveType(event: Event, data: AppData): LeaveEventType {
  if (event.leaveType) return event.leaveType;
  if (event.rewardLeaveId) return "REWARD";
  if (event.leaveId) {
    return data.leaves.find((leave) => leave.id === event.leaveId)?.category === "REGULAR"
      ? "REGULAR"
      : "OTHER";
  }
  return "REGULAR";
}

function assertAppDataIds(data: AppData): void {
  const ids = [
    ...data.leaves.map((item) => item.id),
    ...data.rewardLeaves.map((item) => item.id),
    ...data.performanceOvernights.map((item) => item.id),
    ...data.events.map((item) => item.id),
    ...data.events.flatMap((item) =>
      [item.leaveId, item.rewardLeaveId, item.overnightId].filter(
        (id): id is string => Boolean(id),
      ),
    ),
  ];

  ids.forEach(assertUuid);
}

async function requireUserId(client: SupabaseClient): Promise<string> {
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("로그인한 사용자를 확인할 수 없습니다.");
  return data.user.id;
}

export async function loadAppDataFromSupabase(
  client: SupabaseClient,
): Promise<AppData> {
  const userId = await requireUserId(client);
  const [settingsResult, leavesResult, rewardsResult, overnightsResult, eventsResult] =
    await Promise.all([
      client.from("user_settings").select("*").eq("id", userId).maybeSingle(),
      client.from("leaves").select("*").eq("user_id", userId),
      client.from("reward_leaves").select("*").eq("user_id", userId),
      client.from("performance_overnights").select("*").eq("user_id", userId),
      client.from("events").select("*").eq("user_id", userId),
    ]);

  for (const result of [
    settingsResult,
    leavesResult,
    rewardsResult,
    overnightsResult,
    eventsResult,
  ]) {
    if (result.error) throw result.error;
  }

  const settings = settingsResult.data;
  const leaves = leavesResult.data ?? [];
  const rewardLeaves = rewardsResult.data ?? [];
  const performanceOvernights = overnightsResult.data ?? [];
  const events: Event[] = (eventsResult.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    type: row.type,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    startTime: row.start_time?.slice(0, 5) ?? undefined,
    leaveType: row.leave_type ?? undefined,
    leaveDays: row.leave_days === null ? undefined : Number(row.leave_days),
    leaveId: row.leave_id ?? undefined,
    rewardLeaveId: row.reward_leave_id ?? undefined,
    overnightId: row.overnight_id ?? undefined,
    proposer: row.proposer ?? undefined,
    description: row.description ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
  const eventByOvernightId = new Map(
    events
      .filter((event) => event.overnightId)
      .map((event) => [event.overnightId as string, event.id]),
  );
  const usedOvernightDates = new Set(
    performanceOvernights
      .filter((overnight) => eventByOvernightId.has(overnight.id))
      .map((overnight) => overnight.available_from),
  );
  // A cycle date represents one overnight; discard stale unused duplicates from older saves.
  const normalizedOvernights = performanceOvernights.filter(
    (overnight) =>
      eventByOvernightId.has(overnight.id) ||
      !usedOvernightDates.has(overnight.available_from),
  );
  const data: AppData = {
    settings: settings
      ? {
          serviceStartDate: settings.service_start_date ?? "",
          dischargeDate: settings.discharge_date ?? "",
          regularLeaveDays: Number(settings.regular_leave_days),
          performanceOvernightCycleWeeks: settings.performance_overnight_cycle_weeks,
          performanceOvernightNights: settings.performance_overnight_nights,
          performanceOvernightDays: settings.performance_overnight_days,
          performanceOvernightBaseDate: settings.performance_overnight_base_date ?? "",
        }
      : createDefaultAppData().settings,
    regularLeaveUsedDays: settings
      ? Number(settings.regular_leave_manual_used_days)
      : 0,
    leaves: leaves.map((row) => ({
      id: row.id,
      category: row.category,
      name: row.name,
      grantedDays: Number(row.granted_days),
      usedDays: Number(row.manual_used_days),
      grantedAt: row.granted_at,
      memo: row.memo ?? undefined,
    })),
    rewardLeaves: rewardLeaves.map((row) => ({
      id: row.id,
      name: row.name,
      grantedDays: Number(row.granted_days),
      usedDays: Number(row.manual_used_days),
      grantedAt: row.granted_at,
      memo: row.memo ?? undefined,
    })),
    performanceOvernights: normalizedOvernights.map((row) => {
      const eventId = eventByOvernightId.get(row.id);
      return {
        id: row.id,
        availableFrom: row.available_from,
        cycleWeeks: row.cycle_weeks,
        durationNights: row.duration_nights,
        durationDays: row.duration_days,
        used: Boolean(eventId),
        eventId,
        memo: row.memo ?? undefined,
      };
    }),
    events,
  };

  return data;
}

async function deleteRowsMissingFromSnapshot(
  client: SupabaseClient,
  table: "events" | "leaves" | "reward_leaves" | "performance_overnights",
  userId: string,
  ids: string[],
): Promise<void> {
  let query = client.from(table).delete().eq("user_id", userId);
  if (ids.length > 0) {
    query = query.not("id", "in", `(${ids.join(",")})`);
  }
  const { error } = await query;
  if (error) throw error;
}

export async function saveAppDataToSupabase(
  client: SupabaseClient,
  data: AppData,
  expectedUserId: string,
): Promise<void> {
  assertAppDataIds(data);
  const userId = await requireUserId(client);
  if (userId !== expectedUserId) {
    throw new Error("로그인 계정이 변경되어 저장을 중단했습니다. 데이터를 다시 불러와 주세요.");
  }

  const { error: settingsError } = await client.from("user_settings").upsert(
    {
      id: userId,
      service_start_date: data.settings.serviceStartDate || null,
      discharge_date: data.settings.dischargeDate || null,
      regular_leave_days: data.settings.regularLeaveDays,
      regular_leave_manual_used_days: data.regularLeaveUsedDays,
      performance_overnight_cycle_weeks: data.settings.performanceOvernightCycleWeeks,
      performance_overnight_nights: data.settings.performanceOvernightNights,
      performance_overnight_days: data.settings.performanceOvernightDays,
      performance_overnight_base_date: data.settings.performanceOvernightBaseDate || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (settingsError) throw settingsError;

  const leaves = data.leaves.map((item) => ({
    id: item.id,
    user_id: userId,
    category: item.category,
    name: item.name,
    granted_days: item.grantedDays,
    manual_used_days: item.usedDays,
    granted_at: item.grantedAt,
    memo: item.memo || null,
  }));
  const rewards = data.rewardLeaves.map((item) => ({
    id: item.id,
    user_id: userId,
    name: item.name,
    granted_days: item.grantedDays,
    manual_used_days: item.usedDays,
    granted_at: item.grantedAt,
    memo: item.memo || null,
  }));
  const overnights = data.performanceOvernights.map((item) => ({
    id: item.id,
    user_id: userId,
    available_from: item.availableFrom,
    cycle_weeks: item.cycleWeeks,
    duration_nights: item.durationNights,
    duration_days: item.durationDays,
    memo: item.memo || null,
  }));
  const events = data.events.map((item) => {
    const leaveType = item.type === "LEAVE" ? getEventLeaveType(item, data) : null;
    return {
      id: item.id,
      user_id: userId,
      title: item.title,
      type: item.type,
      status: item.status,
      start_date: item.startDate,
      end_date: item.endDate,
      start_time: item.startTime || null,
      leave_type: leaveType,
      leave_days: item.type === "LEAVE" ? item.leaveDays ?? null : null,
      leave_id: leaveType === "OTHER" ? item.leaveId ?? null : null,
      reward_leave_id: leaveType === "REWARD" ? item.rewardLeaveId ?? null : null,
      overnight_id: item.type === "OVERNIGHT" ? item.overnightId ?? null : null,
      proposer: item.proposer || null,
      description: item.description || null,
      created_at: item.createdAt,
      updated_at: item.updatedAt,
    };
  });

  if (leaves.length > 0) {
    const { error } = await client.from("leaves").upsert(leaves, { onConflict: "id" });
    if (error) throw error;
  }
  if (rewards.length > 0) {
    const { error } = await client.from("reward_leaves").upsert(rewards, { onConflict: "id" });
    if (error) throw error;
  }
  if (overnights.length > 0) {
    const { error } = await client
      .from("performance_overnights")
      .upsert(overnights, { onConflict: "id" });
    if (error) throw error;
  }

  await deleteRowsMissingFromSnapshot(
    client,
    "events",
    userId,
    events.map((item) => item.id),
  );
  if (events.length > 0) {
    const { error } = await client.from("events").upsert(events, { onConflict: "id" });
    if (error) throw error;
  }

  await deleteRowsMissingFromSnapshot(
    client,
    "leaves",
    userId,
    leaves.map((item) => item.id),
  );
  await deleteRowsMissingFromSnapshot(
    client,
    "reward_leaves",
    userId,
    rewards.map((item) => item.id),
  );
  await deleteRowsMissingFromSnapshot(
    client,
    "performance_overnights",
    userId,
    overnights.map((item) => item.id),
  );
}
