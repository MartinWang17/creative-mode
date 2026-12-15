-- Buyer Instagram tracker (Dec 10 2026). Paste into Supabase > SQL Editor > New query, then Run. Safe to run again.
alter table public.members add column if not exists instagram text;
alter table public.members add column if not exists instagram_added_at timestamptz;

-- One row per daily check of a buyer's Instagram.
create table if not exists public.ig_checks (
  id uuid primary key default gen_random_uuid(),
  handle text not null,
  checked_at timestamptz not null default now(),
  followers integer,
  best_views integer,
  best_url text,
  best_caption text,
  best_posted_at timestamptz,
  usual_views integer,
  ratio numeric,
  popping boolean not null default false,
  error text
);
create index if not exists ig_checks_handle_time on public.ig_checks (handle, checked_at desc);
alter table public.ig_checks enable row level security;
