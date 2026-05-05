-- ============================================================
-- ANONROOMS — Supabase Schema
-- Run this entire file in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- ============================================================
-- USERS
-- ============================================================
create table public.users (
  id uuid primary key default gen_random_uuid(),
  user_hash text unique not null,       -- SHA-256(token)
  username text not null,
  is_admin boolean not null default false,
  is_banned boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- BOARDS
-- ============================================================
create table public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_by uuid references public.users(id) on delete set null,
  ttl_seconds integer,                  -- null = permanent
  rate_limit_seconds integer not null default 5,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now()
);

-- Global board (seed)
insert into public.boards (id, name, description, ttl_seconds, rate_limit_seconds)
values (
  '00000000-0000-0000-0000-000000000001',
  'global',
  'The default public room. Everyone is here.',
  null,
  3
);

-- ============================================================
-- MESSAGES
-- ============================================================
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  username text not null,
  content text not null check (char_length(content) between 1 and 500),
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz                -- null = permanent
);

-- Index for realtime queries
create index messages_board_created on public.messages(board_id, created_at desc);
create index messages_expires on public.messages(expires_at) where expires_at is not null;

-- ============================================================
-- REPORTS
-- ============================================================
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  reported_by uuid references public.users(id) on delete set null,
  reason text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- BANNED USERS
-- ============================================================
create table public.bans (
  id uuid primary key default gen_random_uuid(),
  user_hash text not null unique,
  reason text,
  banned_at timestamptz not null default now(),
  banned_by uuid references public.users(id) on delete set null
);

-- ============================================================
-- PROFANITY FILTER (configurable word list)
-- ============================================================
create table public.blocked_words (
  id uuid primary key default gen_random_uuid(),
  word text not null unique,
  added_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Seed a few example blocked words (admin can add/remove via panel)
insert into public.blocked_words (word) values
  ('spam'),
  ('scam');

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.users enable row level security;
alter table public.boards enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.bans enable row level security;
alter table public.blocked_words enable row level security;

-- Allow anon + authenticated to read public data
create policy "public read users" on public.users for select using (true);
create policy "public read boards" on public.boards for select using (not is_deleted);
create policy "public read messages" on public.messages for select using (not is_deleted);
create policy "public read blocked_words" on public.blocked_words for select using (true);

-- Service role bypasses RLS (used by API routes with service key)
-- All writes go through server-side API routes using the service role key

-- ============================================================
-- REALTIME
-- Enable realtime on messages and boards
-- ============================================================
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.boards;

-- ============================================================
-- MESSAGE EXPIRY CLEANUP (cron job)
-- Uses pg_cron — enable it in Supabase Dashboard > Database > Extensions
-- Then run:
-- ============================================================
-- select cron.schedule(
--   'delete-expired-messages',
--   '*/5 * * * *',
--   $$ delete from public.messages where expires_at < now() $$
-- );
-- ============================================================

-- ============================================================
-- HELPER FUNCTION: rate limit check
-- Returns true if user is within rate limit for a board
-- ============================================================
create or replace function public.check_rate_limit(
  p_user_id uuid,
  p_board_id uuid
) returns boolean
language plpgsql security definer
as $$
declare
  v_rate_limit integer;
  v_last_message timestamptz;
begin
  select rate_limit_seconds into v_rate_limit
  from public.boards where id = p_board_id;

  if v_rate_limit is null then
    return true;
  end if;

  select max(created_at) into v_last_message
  from public.messages
  where user_id = p_user_id and board_id = p_board_id;

  if v_last_message is null then
    return true;
  end if;

  return extract(epoch from (now() - v_last_message)) >= v_rate_limit;
end;
$$;
