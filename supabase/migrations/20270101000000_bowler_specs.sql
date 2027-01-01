-- One set of drilling specs per bowler. Column names match balls.
create table if not exists bowler_specs (
  user_id uuid references profiles(id) on delete cascade primary key,
  hand text default 'right' not null check (hand in ('right', 'left')),
  no_thumb boolean default false not null,
  pap_over numeric(7,4),
  pap_up numeric(7,4),
  span numeric(7,4),
  finger_size text,
  finger_size_2 text,
  finger_pitch_forward numeric(7,4),
  finger_pitch_lateral numeric(7,4),
  finger_pitch_forward_2 numeric(7,4),
  finger_pitch_lateral_2 numeric(7,4),
  thumb_size text,
  thumb_pitch_forward numeric(7,4),
  thumb_pitch_lateral numeric(7,4),
  updated_at timestamptz default now() not null
);

alter table bowler_specs enable row level security;

create policy "Users can read own specs"
  on bowler_specs for select using (auth.uid() = user_id);
create policy "Users can insert own specs"
  on bowler_specs for insert with check (auth.uid() = user_id);
create policy "Users can update own specs"
  on bowler_specs for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
