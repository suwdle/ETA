alter table public.user_settings
  drop column if exists reward_leave_limit;

create or replace function public.enforce_reward_leave_total_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  other_granted_days numeric;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.user_id::text, 0)
  );

  select coalesce(sum(granted_days), 0)
    into other_granted_days
    from public.reward_leaves
   where user_id = new.user_id
     and id <> new.id;

  if tg_op = 'INSERT' and other_granted_days + new.granted_days > 18 then
    raise exception '포상휴가 총 획득일수는 18일을 초과할 수 없습니다.'
      using errcode = '23514';
  end if;

  if tg_op = 'UPDATE'
     and other_granted_days + new.granted_days > 18
     and (
       new.user_id is distinct from old.user_id
       or new.granted_days > old.granted_days
     ) then
    raise exception '포상휴가 총 획득일수는 18일을 초과할 수 없습니다.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger reward_leaves_total_limit
  before insert or update of granted_days, user_id on public.reward_leaves
  for each row execute function public.enforce_reward_leave_total_limit();

revoke all on function public.enforce_reward_leave_total_limit() from public, anon, authenticated;
