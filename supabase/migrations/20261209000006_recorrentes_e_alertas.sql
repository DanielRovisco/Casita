-- Histórico de compras: o que se compra e de quanto em quanto tempo.
create table public.purchase_history (
  household_id uuid not null references public.households(id) on delete cascade,
  name_norm text not null,
  name text not null,
  times int not null default 1,
  first_bought timestamptz not null default now(),
  last_bought timestamptz not null default now(),
  gap_sum_days numeric not null default 0,
  primary key (household_id, name_norm)
);
alter table public.purchase_history enable row level security;

-- Preço-alvo de um item: avisa quando o mais barato desce até lá.
alter table public.shopping_items add column target_price numeric check (target_price is null or target_price > 0);

drop function public.lista_atualizar(text, uuid, text, numeric);
create function public.lista_atualizar(
  p_codigo text, p_id uuid, p_estado text default null, p_qtd numeric default null,
  p_alvo numeric default null, p_limpar_alvo boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo);
  v_antes text;
  v_nome text;
begin
  select status, name into v_antes, v_nome from public.shopping_items where id = p_id and household_id = v_casa;
  if v_nome is null then return; end if;

  update public.shopping_items
     set status = coalesce(p_estado, status),
         qty = coalesce(p_qtd, qty),
         target_price = case when p_limpar_alvo then null else coalesce(p_alvo, target_price) end,
         updated_at = now()
   where id = p_id and household_id = v_casa;

  -- passar a "comprado" conta para o histórico (marcar e desmarcar no mesmo dia não conta duas vezes)
  if p_estado = 'comprado' and v_antes <> 'comprado' then
    insert into public.purchase_history (household_id, name_norm, name)
    values (v_casa, public.norm(v_nome), v_nome)
    on conflict (household_id, name_norm) do update
      set times = case when public.purchase_history.last_bought < now() - interval '6 hours'
                       then public.purchase_history.times + 1 else public.purchase_history.times end,
          gap_sum_days = case when public.purchase_history.last_bought < now() - interval '6 hours'
                              then public.purchase_history.gap_sum_days + extract(epoch from now() - public.purchase_history.last_bought) / 86400
                              else public.purchase_history.gap_sum_days end,
          last_bought = now();
  end if;
end;
$$;
revoke all on function public.lista_atualizar(text, uuid, text, numeric, numeric, boolean) from public;
grant execute on function public.lista_atualizar(text, uuid, text, numeric, numeric, boolean) to anon, authenticated;

-- Itens que costumam repetir-se e já estão na hora, e que não estão já na lista.
create function public.lista_sugestoes(p_codigo text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo, true);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('nome', x.name, 'vezes', x.times, 'intervalo_dias', x.intervalo, 'dias_desde', x.dias) order by x.atraso desc)
    from (
      select h.name, h.times,
             round(h.gap_sum_days / (h.times - 1), 1) as intervalo,
             round(extract(epoch from now() - h.last_bought) / 86400, 1) as dias,
             (extract(epoch from now() - h.last_bought) / 86400) / nullif(h.gap_sum_days / (h.times - 1), 0) as atraso
      from public.purchase_history h
      where h.household_id = v_casa and h.times >= 2
        and not exists (select 1 from public.shopping_items i
                        where i.household_id = v_casa and i.status = 'pendente' and public.norm(i.name) = h.name_norm)
    ) x
    where x.atraso >= 0.8
    limit 8
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.lista_sugestoes(text) from public;
grant execute on function public.lista_sugestoes(text) to anon, authenticated;

-- lista_comparar passa a devolver também o preço-alvo.
create or replace function public.lista_comparar(p_codigo text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo, true);
begin
  return coalesce((
    select jsonb_agg(item order by ordem) from (
      select i.created_at as ordem, jsonb_build_object(
        'id', i.id, 'nome', i.name, 'qtd', i.qty, 'estado', i.status, 'alvo', i.target_price,
        'opcoes', coalesce((
          select jsonb_agg(jsonb_build_object(
            'loja', m.store_id, 'produto', m.name, 'marca', m.brand, 'url', m.url, 'ean', m.ean,
            'preco', m.last_price, 'preco_unidade', m.last_unit_price, 'unidade', m.size_unit,
            'tamanho', m.size_value,
            'promocao', m.last_promo_price, 'promocao_ate', m.last_promo_ends,
            'referencia', m.last_list_price, 'visto', m.last_seen,
            'desatualizado', m.last_seen < now() - interval '3 days' or m.fetch_failures > 0
          ) order by m.last_unit_price nulls last, m.last_price)
          from (
            select distinct on (c.store_id) c.*
            from public.produtos_procurar(i.name, 30) c
            where c.last_price is not null
            order by c.store_id, c.last_unit_price nulls last, c.last_price
          ) m
        ), '[]'::jsonb)
      ) as item
      from public.shopping_items i
      where i.household_id = v_casa
    ) x
  ), '[]'::jsonb);
end;
$$;
