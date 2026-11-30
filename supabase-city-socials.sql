-- Город и соцсети магазина
-- Выполнить один раз в SQL Editor Supabase (до загрузки нового кода на сайт)

alter table public.shops add column if not exists city text;
alter table public.shops add column if not exists telegram text;
alter table public.shops add column if not exists vk text;
alter table public.shops add column if not exists instagram text;
alter table public.shops add column if not exists website text;

create index if not exists shops_city_idx on public.shops (city);
