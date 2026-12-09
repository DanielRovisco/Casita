create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Texto sem acentos nem maiúsculas, para procurar sem se preocupar com isso.
create function public.norm(t text)
returns text
language sql
immutable
set search_path = ''
as $$ select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, ''))) $$;

alter table public.store_products add column name_norm text generated always as (public.norm(name)) stored;
create index store_products_name_trgm on public.store_products using gin (name_norm extensions.gin_trgm_ops);

-- Candidatos de um texto livre: todas as palavras têm de aparecer no nome.
create function public.produtos_procurar(p_consulta text, p_limite int default 8)
returns setof public.store_products
language sql
stable
set search_path = ''
as $$
  with t as (
    select array_agg('%' || w || '%') as padroes
    from unnest(regexp_split_to_array(public.norm(btrim(p_consulta)), '\s+')) w
    where length(w) > 1
  )
  select sp.*
  from public.store_products sp, t
  where t.padroes is not null and sp.name_norm like all (t.padroes)
  order by (sp.last_price is null), extensions.similarity(sp.name_norm, public.norm(p_consulta)) desc, length(sp.name)
  limit least(greatest(p_limite, 1), 30);
$$;

-- Vigia os melhores candidatos de um item: são os que passam a ter preço atualizado.
create function public._vigiar(p_item uuid)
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
   where id in (select id from public.produtos_procurar(v_nome, 6));

  select count(*) into v_novos from public.store_products where watched and last_seen is null;
  if v_novos > 0 then perform public.chamar_recolha('precos'); end if;
end;
$$;
revoke all on function public._vigiar(uuid) from public, anon, authenticated;

-- A linha já normalizada pelo cliente (nome, quantidade, unidade).
drop function public.lista_juntar(text, text, numeric);
create function public.lista_juntar(p_codigo text, p_texto text, p_qtd numeric default 1, p_nome text default null, p_unidade text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo, true);
  v_lista uuid;
  v_id uuid;
  v_nome text := btrim(coalesce(nullif(btrim(p_nome), ''), p_texto));
begin
  if p_texto is null or length(btrim(p_texto)) = 0 or length(p_texto) > 200 or length(v_nome) > 200 then
    raise exception 'texto_invalido';
  end if;
  select id into v_lista from public.shopping_lists where household_id = v_casa order by created_at limit 1;
  insert into public.shopping_items (list_id, household_id, raw_text, name, qty, unit)
  values (v_lista, v_casa, btrim(p_texto), v_nome, greatest(coalesce(p_qtd, 1), 0.001), nullif(btrim(p_unidade), ''))
  returning id into v_id;
  perform public._vigiar(v_id);
  return v_id;
end;
$$;
revoke all on function public.lista_juntar(text, text, numeric, text, text) from public;
grant execute on function public.lista_juntar(text, text, numeric, text, text) to anon, authenticated;

-- Por item pendente: o mais barato por unidade, a alternativa seguinte e se o preço está desatualizado.
create function public.lista_comparar(p_codigo text)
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
            'loja', c.store_id, 'produto', c.name, 'marca', c.brand, 'url', c.url,
            'preco', c.last_price, 'preco_unidade', c.last_unit_price, 'unidade', c.size_unit,
            'promocao', c.last_promo_price, 'promocao_ate', c.last_promo_ends,
            'referencia', c.last_list_price, 'visto', c.last_seen,
            'desatualizado', c.last_seen < now() - interval '3 days' or c.fetch_failures > 0
          ) order by c.last_unit_price nulls last, c.last_price nulls last)
          from (select * from public.produtos_procurar(i.name, 6) where last_price is not null limit 3) c
        ), '[]'::jsonb)
      ) as item
      from public.shopping_items i
      where i.household_id = v_casa
    ) x
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.lista_comparar(text) from public;
grant execute on function public.lista_comparar(text) to anon, authenticated;
