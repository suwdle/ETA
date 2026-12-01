create table public.user_settings (
  id uuid primary key references auth.users (id) on delete cascade,
  service_start_date date,
  discharge_date date,
  regular_leave_days numeric(6, 2) not null default 28 check (regular_leave_days >= 0),
  regular_leave_manual_used_days numeric(6, 2) not null default 0
    check (regular_leave_manual_used_days >= 0),
  reward_leave_limit numeric(6, 2) not null default 18 check (reward_leave_limit >= 0),
  performance_overnight_cycle_weeks integer not null default 6
    check (performance_overnight_cycle_weeks >= 1),
  performance_overnight_nights integer not null default 2
    check (performance_overnight_nights >= 1),
  performance_overnight_days integer not null default 3
    check (performance_overnight_days >= 1),
  performance_overnight_base_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.leaves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('REGULAR', 'OTHER')),
  name text not null check (length(trim(name)) > 0),
  granted_days numeric(6, 2) not null check (granted_days >= 0),
  manual_used_days numeric(6, 2) not null default 0 check (manual_used_days >= 0),
  granted_at date not null,
  memo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id, category),
  unique (id, user_id)
);

create table public.reward_leaves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  granted_days numeric(6, 2) not null check (granted_days >= 0),
  manual_used_days numeric(6, 2) not null default 0 check (manual_used_days >= 0),
  granted_at date not null,
  memo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.performance_overnights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  available_from date not null,
  cycle_weeks integer not null check (cycle_weeks >= 1),
  duration_nights integer not null check (duration_nights >= 1),
  duration_days integer not null check (duration_days >= 1),
  memo text,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  type text not null check (type in ('GENERAL', 'LEAVE', 'OUTING', 'OVERNIGHT', 'PROPOSAL')),
  status text not null default 'CONFIRMED'
    check (status in ('PROPOSED', 'REJECTED', 'CONFIRMED', 'COMPLETED')),
  start_date date not null,
  end_date date not null,
  start_time time,
  leave_type text check (leave_type in ('REGULAR', 'REWARD', 'OTHER')),
  leave_days numeric(6, 2) check (leave_days > 0),
  leave_id uuid,
  reward_leave_id uuid,
  overnight_id uuid,
  proposer text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (end_date >= start_date),
  check (
    (type = 'LEAVE'
      and leave_type is not null
      and leave_days is not null
      and (
        (leave_type = 'REGULAR' and leave_id is null and reward_leave_id is null)
        or (leave_type = 'OTHER' and leave_id is not null and reward_leave_id is null)
        or (leave_type = 'REWARD' and leave_id is null and reward_leave_id is not null)
      ))
    or (type <> 'LEAVE'
      and leave_type is null
      and leave_days is null
      and leave_id is null
      and reward_leave_id is null)
  ),
  check ((type = 'OVERNIGHT') or overnight_id is null),
  foreign key (leave_id, user_id, leave_type)
    references public.leaves (id, user_id, category) on delete restrict,
  foreign key (reward_leave_id, user_id)
    references public.reward_leaves (id, user_id) on delete restrict,
  foreign key (overnight_id, user_id)
    references public.performance_overnights (id, user_id) on delete restrict
);

create index leaves_user_id_idx on public.leaves (user_id);
create index reward_leaves_user_id_idx on public.reward_leaves (user_id);
create index performance_overnights_user_id_idx on public.performance_overnights (user_id);
create index events_user_start_date_idx on public.events (user_id, start_date);
create index events_user_end_date_idx on public.events (user_id, end_date);

alter table public.user_settings enable row level security;
alter table public.leaves enable row level security;
alter table public.reward_leaves enable row level security;
alter table public.performance_overnights enable row level security;
alter table public.events enable row level security;

revoke all on public.user_settings, public.leaves, public.reward_leaves,
  public.performance_overnights, public.events from anon;
grant select, insert, update, delete on public.user_settings, public.leaves,
  public.reward_leaves, public.performance_overnights, public.events to authenticated;

create policy "Users manage their own settings"
  on public.user_settings for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users manage their own leaves"
  on public.leaves for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own reward leaves"
  on public.reward_leaves for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own performance overnights"
  on public.performance_overnights for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own events"
  on public.events for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
