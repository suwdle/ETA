alter table public.events
  drop constraint events_check1;

alter table public.events
  add constraint events_leave_fields_check
  check (
    (
      type = 'LEAVE'
      and (
        (
          status = 'PROPOSED'
          and leave_type is null
          and leave_days is null
          and leave_id is null
          and reward_leave_id is null
        )
        or (
          leave_type is not null
          and leave_days is not null
          and (
            (leave_type = 'REGULAR' and leave_id is null and reward_leave_id is null)
            or (leave_type = 'OTHER' and leave_id is not null and reward_leave_id is null)
            or (leave_type = 'REWARD' and leave_id is null and reward_leave_id is not null)
          )
        )
      )
    )
    or (
      type <> 'LEAVE'
      and leave_type is null
      and leave_days is null
      and leave_id is null
      and reward_leave_id is null
    )
  );
