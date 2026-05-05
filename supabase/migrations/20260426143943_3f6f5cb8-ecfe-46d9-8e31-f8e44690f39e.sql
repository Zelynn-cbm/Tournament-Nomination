-- ENUMS
do $$ begin create type public.app_role as enum ('admin','user'); exception when duplicate_object then null; end $$;
do $$ begin create type public.friend_status as enum ('pending','accepted','blocked'); exception when duplicate_object then null; end $$;
do $$ begin create type public.tournament_status as enum ('draft','open','ongoing','completed','cancelled'); exception when duplicate_object then null; end $$;
do $$ begin create type public.team_status as enum ('forming','ready','disbanded'); exception when duplicate_object then null; end $$;
do $$ begin create type public.match_status as enum ('scheduled','ongoing','completed','disputed'); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_status as enum ('pending','approved','rejected'); exception when duplicate_object then null; end $$;
do $$ begin create type public.registration_status as enum ('pending','confirmed','rejected'); exception when duplicate_object then null; end $$;
do $$ begin create type public.invite_status as enum ('pending','accepted','rejected'); exception when duplicate_object then null; end $$;

-- USERS / PROFILES
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  avatar_url text,
  bio text,
  last_seen timestamptz default now(),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.users enable row level security;
drop policy if exists "users_select_all" on public.users;
create policy "users_select_all" on public.users for select using (true);
drop policy if exists "users_update_own" on public.users;
create policy "users_update_own" on public.users for update using (auth.uid() = id);
drop policy if exists "users_insert_own" on public.users;
create policy "users_insert_own" on public.users for insert with check (auth.uid() = id);

-- USER ROLES
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz default now(),
  unique(user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_admin(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(_user_id, 'admin')
$$;

drop policy if exists "roles_select_own" on public.user_roles;
create policy "roles_select_own" on public.user_roles for select using (auth.uid() = user_id or public.is_admin(auth.uid()));
drop policy if exists "roles_admin_manage" on public.user_roles;
create policy "roles_admin_manage" on public.user_roles for all using (public.is_admin(auth.uid()));

-- FRIENDS
create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status friend_status not null default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
alter table public.friends enable row level security;
drop policy if exists "friends_select" on public.friends;
create policy "friends_select" on public.friends for select using (auth.uid() in (requester_id, addressee_id));
drop policy if exists "friends_insert" on public.friends;
create policy "friends_insert" on public.friends for insert with check (auth.uid() = requester_id);
drop policy if exists "friends_update" on public.friends;
create policy "friends_update" on public.friends for update using (auth.uid() in (requester_id, addressee_id));
drop policy if exists "friends_delete" on public.friends;
create policy "friends_delete" on public.friends for delete using (auth.uid() in (requester_id, addressee_id));

-- TOURNAMENTS
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  game text not null,
  banner_url text,
  format text not null default 'single_elimination',
  team_size int not null default 1,
  max_teams int not null default 16,
  entry_fee numeric not null default 0,
  prize_pool numeric not null default 0,
  status tournament_status not null default 'draft',
  start_date timestamptz,
  registration_deadline timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.tournaments enable row level security;
drop policy if exists "tour_select_all" on public.tournaments;
create policy "tour_select_all" on public.tournaments for select using (true);
drop policy if exists "tour_admin_manage" on public.tournaments;
create policy "tour_admin_manage" on public.tournaments for all using (public.is_admin(auth.uid()));

-- TOURNAMENT PRIZES
create table if not exists public.tournament_prizes (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  rank int not null,
  amount numeric not null default 0,
  description text,
  created_at timestamptz default now(),
  unique(tournament_id, rank)
);
alter table public.tournament_prizes enable row level security;
drop policy if exists "prizes_select" on public.tournament_prizes;
create policy "prizes_select" on public.tournament_prizes for select using (true);
drop policy if exists "prizes_admin" on public.tournament_prizes;
create policy "prizes_admin" on public.tournament_prizes for all using (public.is_admin(auth.uid()));

-- TEAMS
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null,
  tag text,
  captain_id uuid not null references auth.users(id) on delete cascade,
  status team_status not null default 'forming',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.teams enable row level security;
drop policy if exists "teams_select" on public.teams;
create policy "teams_select" on public.teams for select using (true);
drop policy if exists "teams_insert" on public.teams;
create policy "teams_insert" on public.teams for insert with check (auth.uid() = captain_id);
drop policy if exists "teams_update_captain" on public.teams;
create policy "teams_update_captain" on public.teams for update using (auth.uid() = captain_id or public.is_admin(auth.uid()));
drop policy if exists "teams_delete_captain" on public.teams;
create policy "teams_delete_captain" on public.teams for delete using (auth.uid() = captain_id or public.is_admin(auth.uid()));

-- TEAM MEMBERS
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'player',
  joined_at timestamptz default now(),
  unique(team_id, user_id)
);
alter table public.team_members enable row level security;
drop policy if exists "tm_select" on public.team_members;
create policy "tm_select" on public.team_members for select using (true);
drop policy if exists "tm_insert" on public.team_members;
create policy "tm_insert" on public.team_members for insert with check (
  auth.uid() = user_id or exists (select 1 from public.teams t where t.id = team_id and t.captain_id = auth.uid())
);
drop policy if exists "tm_delete" on public.team_members;
create policy "tm_delete" on public.team_members for delete using (
  auth.uid() = user_id or exists (select 1 from public.teams t where t.id = team_id and t.captain_id = auth.uid())
);

-- INVITATIONS
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  invitee_id uuid not null references auth.users(id) on delete cascade,
  status invite_status not null default 'pending',
  created_at timestamptz default now(),
  unique(team_id, invitee_id)
);
alter table public.invitations enable row level security;
drop policy if exists "inv_select" on public.invitations;
create policy "inv_select" on public.invitations for select using (auth.uid() in (inviter_id, invitee_id));
drop policy if exists "inv_insert" on public.invitations;
create policy "inv_insert" on public.invitations for insert with check (auth.uid() = inviter_id);
drop policy if exists "inv_update" on public.invitations;
create policy "inv_update" on public.invitations for update using (auth.uid() = invitee_id);

-- REGISTRATIONS
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  status registration_status not null default 'pending',
  created_at timestamptz default now(),
  unique(tournament_id, team_id)
);
alter table public.registrations enable row level security;
drop policy if exists "reg_select" on public.registrations;
create policy "reg_select" on public.registrations for select using (true);
drop policy if exists "reg_insert" on public.registrations;
create policy "reg_insert" on public.registrations for insert with check (
  exists (select 1 from public.teams t where t.id = team_id and t.captain_id = auth.uid())
);
drop policy if exists "reg_admin" on public.registrations;
create policy "reg_admin" on public.registrations for update using (public.is_admin(auth.uid()));

-- PAYMENTS
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric not null,
  proof_url text,
  status payment_status not null default 'pending',
  notes text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz default now()
);
alter table public.payments enable row level security;
drop policy if exists "pay_select" on public.payments;
create policy "pay_select" on public.payments for select using (auth.uid() = user_id or public.is_admin(auth.uid()));
drop policy if exists "pay_insert" on public.payments;
create policy "pay_insert" on public.payments for insert with check (auth.uid() = user_id);
drop policy if exists "pay_admin_update" on public.payments;
create policy "pay_admin_update" on public.payments for update using (public.is_admin(auth.uid()));

-- MATCHES
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  round int not null default 1,
  match_number int not null default 1,
  team_a_id uuid references public.teams(id) on delete set null,
  team_b_id uuid references public.teams(id) on delete set null,
  scheduled_at timestamptz,
  status match_status not null default 'scheduled',
  winner_team_id uuid references public.teams(id) on delete set null,
  score_a int,
  score_b int,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.matches enable row level security;
drop policy if exists "match_select" on public.matches;
create policy "match_select" on public.matches for select using (true);
drop policy if exists "match_admin" on public.matches;
create policy "match_admin" on public.matches for all using (public.is_admin(auth.uid()));

-- MATCH RESULTS (proof submissions per team)
create table if not exists public.match_results (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  submitted_by uuid not null references auth.users(id) on delete cascade,
  claimed_score_a int,
  claimed_score_b int,
  proof_url text,
  notes text,
  created_at timestamptz default now(),
  unique(match_id, team_id)
);
alter table public.match_results enable row level security;
drop policy if exists "mr_select" on public.match_results;
create policy "mr_select" on public.match_results for select using (true);
drop policy if exists "mr_insert" on public.match_results;
create policy "mr_insert" on public.match_results for insert with check (
  auth.uid() = submitted_by and exists (
    select 1 from public.team_members tm where tm.team_id = match_results.team_id and tm.user_id = auth.uid()
  )
);

-- REPORTS (disputes)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references public.matches(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null,
  evidence_url text,
  status text not null default 'open',
  created_at timestamptz default now()
);
alter table public.reports enable row level security;
drop policy if exists "rep_select" on public.reports;
create policy "rep_select" on public.reports for select using (auth.uid() = reporter_id or public.is_admin(auth.uid()));
drop policy if exists "rep_insert" on public.reports;
create policy "rep_insert" on public.reports for insert with check (auth.uid() = reporter_id);
drop policy if exists "rep_admin" on public.reports;
create policy "rep_admin" on public.reports for update using (public.is_admin(auth.uid()));

-- LEADERBOARD
create table if not exists public.leaderboard (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tournament_id uuid references public.tournaments(id) on delete cascade,
  wins int not null default 0,
  losses int not null default 0,
  points int not null default 0,
  rank int,
  updated_at timestamptz default now(),
  unique(user_id, tournament_id)
);
alter table public.leaderboard enable row level security;
drop policy if exists "lb_select" on public.leaderboard;
create policy "lb_select" on public.leaderboard for select using (true);
drop policy if exists "lb_admin" on public.leaderboard;
create policy "lb_admin" on public.leaderboard for all using (public.is_admin(auth.uid()));

-- TRIGGER: handle_new_user
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  uname text;
  dname text;
begin
  uname := coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1));
  dname := coalesce(new.raw_user_meta_data->>'display_name', uname);
  insert into public.users (id, username, display_name)
  values (new.id, uname || '_' || substr(new.id::text,1,4), dname)
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if lower(new.email) = 'nomination2305@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- STORAGE buckets
insert into storage.buckets (id, name, public) values ('payment-proofs','payment-proofs', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('match-proofs','match-proofs', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('avatars','avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('tournament-banners','tournament-banners', true) on conflict (id) do nothing;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists "avatars_user_write" on storage.objects;
create policy "avatars_user_write" on storage.objects for insert with check (bucket_id = 'avatars' and auth.uid() is not null);
drop policy if exists "banners_public_read" on storage.objects;
create policy "banners_public_read" on storage.objects for select using (bucket_id = 'tournament-banners');
drop policy if exists "banners_admin_write" on storage.objects;
create policy "banners_admin_write" on storage.objects for insert with check (bucket_id = 'tournament-banners' and public.is_admin(auth.uid()));
drop policy if exists "payment_proofs_owner" on storage.objects;
create policy "payment_proofs_owner" on storage.objects for select using (bucket_id = 'payment-proofs' and (auth.uid()::text = (storage.foldername(name))[1] or public.is_admin(auth.uid())));
drop policy if exists "payment_proofs_insert" on storage.objects;
create policy "payment_proofs_insert" on storage.objects for insert with check (bucket_id = 'payment-proofs' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "match_proofs_read" on storage.objects;
create policy "match_proofs_read" on storage.objects for select using (bucket_id = 'match-proofs' and auth.uid() is not null);
drop policy if exists "match_proofs_insert" on storage.objects;
create policy "match_proofs_insert" on storage.objects for insert with check (bucket_id = 'match-proofs' and auth.uid() is not null);