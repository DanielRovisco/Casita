create extension if not exists pgcrypto with schema extensions;

-- Catálogo (dados públicos de preços)
create table public.stores (
  id text primary key,
  name text not null,
  active boolean not null default true
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  ean text unique,
  name text not null,
  brand text,
  size_value numeric,
  size_unit text,
  created_at timestamptz not null default now()
);

create table public.store_products (
  id uuid primary key default gen_random_uuid(),
  store_id text not null references public.stores(id),
  sku text not null,
  url text not null,
  name text not null,
  brand text,
  ean text,
  size_value numeric,
  size_unit text,
  product_id uuid references public.products(id),
  watched boolean not null default false,
  last_price numeric,
  last_unit_price numeric,
  last_promo_price numeric,
  last_promo_ends date,
  last_seen timestamptz,
  fetch_failures int not null default 0,
  created_at timestamptz not null default now(),
  unique (store_id, sku)
);
create index store_products_ean_idx on public.store_products (ean) where ean is not null;
create index store_products_watched_idx on public.store_products (store_id) where watched;

create table public.price_history (
  id bigint generated always as identity primary key,
  store_product_id uuid not null references public.store_products(id) on delete cascade,
  price numeric not null check (price >= 0),
  unit_price numeric,
  promo_price numeric,
  promo_ends date,
  source text not null default 'scraper',
  captured_at timestamptz not null default now()
);
create index price_history_sp_time_idx on public.price_history (store_product_id, captured_at desc);

-- Dados do casal (só acessíveis pelas funções, com o código)
create table public.households (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null default 'Compras',
  created_at timestamptz not null default now()
);

create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.shopping_lists(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  raw_text text not null,
  name text not null,
  qty numeric not null default 1 check (qty > 0),
  unit text,
  brand_matters boolean not null default false,
  status text not null default 'pendente' check (status in ('pendente', 'comprado')),
  store_product_id uuid references public.store_products(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shopping_items_list_idx on public.shopping_items (list_id, status);

insert into public.stores (id, name) values
  ('auchan', 'Auchan'), ('pingodoce', 'Pingo Doce'), ('continente', 'Continente'),
  ('lidl', 'Lidl'), ('intermarche', 'Intermarché'), ('minipreco', 'Minipreço');

-- RLS em tudo. O catálogo é de leitura pública; os dados do casal não têm políticas
-- (ninguém lhes toca diretamente: só as funções abaixo, que exigem o código).
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.store_products enable row level security;
alter table public.price_history enable row level security;
alter table public.households enable row level security;
alter table public.shopping_lists enable row level security;
alter table public.shopping_items enable row level security;

create policy catalogo_stores on public.stores for select to anon, authenticated using (true);
create policy catalogo_products on public.products for select to anon, authenticated using (true);
create policy catalogo_store_products on public.store_products for select to anon, authenticated using (true);
create policy catalogo_price_history on public.price_history for select to anon, authenticated using (true);

-- Funções do casal
create function public._casa_id(p_codigo text, p_criar boolean default false)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
  v_id uuid;
begin
  if p_codigo is null or length(p_codigo) < 8 then
    raise exception 'codigo_invalido';
  end if;
  v_hash := encode(extensions.digest('ninho:compras:' || p_codigo, 'sha256'), 'hex');
  select id into v_id from public.households where code_hash = v_hash;
  if v_id is null and p_criar then
    insert into public.households (code_hash) values (v_hash) returning id into v_id;
    insert into public.shopping_lists (household_id) values (v_id);
  end if;
  if v_id is null then
    raise exception 'casa_desconhecida';
  end if;
  return v_id;
end;
$$;
revoke all on function public._casa_id(text, boolean) from public, anon, authenticated;

create function public.lista_obter(p_codigo text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo, true);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', i.id, 'texto', i.raw_text, 'nome', i.name, 'qtd', i.qty, 'unidade', i.unit,
      'estado', i.status, 'produto_loja', i.store_product_id, 'atualizado', i.updated_at
    ) order by i.created_at)
    from public.shopping_items i where i.household_id = v_casa
  ), '[]'::jsonb);
end;
$$;

create function public.lista_juntar(p_codigo text, p_texto text, p_qtd numeric default 1)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo, true);
  v_lista uuid;
  v_id uuid;
begin
  if p_texto is null or length(btrim(p_texto)) = 0 or length(p_texto) > 200 then
    raise exception 'texto_invalido';
  end if;
  select id into v_lista from public.shopping_lists where household_id = v_casa order by created_at limit 1;
  insert into public.shopping_items (list_id, household_id, raw_text, name, qty)
  values (v_lista, v_casa, btrim(p_texto), btrim(p_texto), greatest(coalesce(p_qtd, 1), 0.001))
  returning id into v_id;
  return v_id;
end;
$$;

create function public.lista_atualizar(p_codigo text, p_id uuid, p_estado text default null, p_qtd numeric default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo);
begin
  update public.shopping_items
     set status = coalesce(p_estado, status),
         qty = coalesce(p_qtd, qty),
         updated_at = now()
   where id = p_id and household_id = v_casa;
end;
$$;

create function public.lista_remover(p_codigo text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo);
begin
  delete from public.shopping_items where id = p_id and household_id = v_casa;
end;
$$;

revoke all on function public.lista_obter(text) from public;
revoke all on function public.lista_juntar(text, text, numeric) from public;
revoke all on function public.lista_atualizar(text, uuid, text, numeric) from public;
revoke all on function public.lista_remover(text, uuid) from public;
grant execute on function public.lista_obter(text) to anon, authenticated;
grant execute on function public.lista_juntar(text, text, numeric) to anon, authenticated;
grant execute on function public.lista_atualizar(text, uuid, text, numeric) to anon, authenticated;
grant execute on function public.lista_remover(text, uuid) to anon, authenticated;
