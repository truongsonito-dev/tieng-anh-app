-- Chạy 1 lần trong Supabase → SQL Editor.
create table if not exists public.english_progress (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Bật RLS và không tạo policy nào: chỉ server (service_role key) đọc ghi được.
alter table public.english_progress enable row level security;
