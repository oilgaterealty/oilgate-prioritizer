-- Optional owner-run setup. No credentials are stored in this application.
create table if not exists public.prioritizer_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.prioritizer_states enable row level security;
create policy "Users read own planner" on public.prioritizer_states for select to authenticated using (auth.uid() = user_id);
create policy "Users insert own planner" on public.prioritizer_states for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update own planner" on public.prioritizer_states for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
