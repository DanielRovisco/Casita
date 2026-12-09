-- Vigia os melhores candidatos de cada loja (não só os de uma).
create or replace function public._vigiar(p_item uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text;
  v_novos int;
begin
  select name into v_nome from public.shopping_items where id = p_item;
  if v_nome is null then return; end if;

  update public.store_products set watched = true
   where id in (
     select id from (
       select c.id, row_number() over (partition by c.store_id order by (c.last_price is null), c.name) as n
       from public.produtos_procurar(v_nome, 30) c
     ) x where n <= 4
   );

  select count(*) into v_novos from public.store_products where watched and last_seen is null;
  if v_novos > 0 then perform public.chamar_recolha('precos'); end if;
end;
$$;
revoke all on function public._vigiar(uuid) from public, anon, authenticated;

-- Por item pendente: a melhor opção de cada loja (por preço por unidade), da mais barata para a mais cara.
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
        'id', i.id, 'nome', i.name, 'qtd', i.qty, 'estado', i.status,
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
