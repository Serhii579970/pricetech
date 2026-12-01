-- PriceTech: таблиця для списків покупок авторизованих користувачів.
-- Запусти цей SQL у Supabase Dashboard → SQL Editor → New query.

create table if not exists public.shopping_items (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    name text not null check (char_length(name) between 1 and 45),
    quantity text not null default '1 шт.' check (char_length(quantity) <= 15),
    emoji text not null default '🛍️',
    created_at timestamptz not null default now()
);

alter table public.shopping_items enable row level security;

-- Видаляємо лише однойменні політики, щоб скрипт можна було безпечно запускати повторно.
drop policy if exists "Users can view own shopping items" on public.shopping_items;
drop policy if exists "Users can insert own shopping items" on public.shopping_items;
drop policy if exists "Users can delete own shopping items" on public.shopping_items;

create policy "Users can view own shopping items"
on public.shopping_items
for select
using (auth.uid() = user_id);

create policy "Users can insert own shopping items"
on public.shopping_items
for insert
with check (auth.uid() = user_id);

create policy "Users can delete own shopping items"
on public.shopping_items
for delete
using (auth.uid() = user_id);

create index if not exists shopping_items_user_id_created_at_idx
on public.shopping_items (user_id, created_at);

grant select, insert, delete on table public.shopping_items to authenticated;
