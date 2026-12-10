-- Vistas internas (fora do esquema público, por isso nunca expostas pela API)
create schema if not exists interno;
revoke all on schema interno from public, anon, authenticated;

create view interno.orc_itens as
select household_id,
       split_part(chave, '.', 1) as titular,
       split_part(chave, '.', 2) as lista,
       split_part(chave, '.', 3) as item_id,
       max(case when split_part(chave, '.', 4) = 'descricao' then valor #>> '{}' end) as descricao,
       max(case when split_part(chave, '.', 4) = 'valor' then (valor #>> '{}')::numeric end) as valor,
       max(case when split_part(chave, '.', 4) = 'categoria' then valor #>> '{}' end) as categoria,
       coalesce(bool_or(split_part(chave, '.', 4) = 'confirmado' and valor = 'true'::jsonb), false) as confirmado,
       coalesce(bool_or(split_part(chave, '.', 4) = '@existe' and valor = 'true'::jsonb), false) as existe
from public.registos
where dominio = 'orcamento' and chave ~ '^(daniel|camila)\.(rendimentos|despesas)\.[^.]+\.'
group by household_id, split_part(chave, '.', 1), split_part(chave, '.', 2), split_part(chave, '.', 3);

create view interno.orc_categorias as
select household_id, split_part(chave, '.', 2) as categoria_id,
       max(case when split_part(chave, '.', 3) = 'nome' then valor #>> '{}' end) as nome,
       coalesce(bool_or(split_part(chave, '.', 3) = '@existe' and valor = 'true'::jsonb), false) as existe
from public.registos
where dominio = 'orcamento' and chave ~ '^categorias\.[^.]+\.'
group by household_id, split_part(chave, '.', 2);

create function interno.nome_categoria(p_casa uuid, p_id text)
returns text language sql stable set search_path = '' as $$
  select coalesce(
    (select c.nome from interno.orc_categorias c where c.household_id = p_casa and c.categoria_id = p_id and c.existe),
    case p_id when 'poupanca' then 'Poupança' when 'essencial' then 'Essencial' when 'lazer' then 'Lazer' when 'outro' then 'Outro' else p_id end
  )
$$;

-- Quem pergunta e de quem se fala. O âmbito "ela" não existe: quem pergunta só vê o seu e o conjunto.
create function interno.titulares(p_quem text, p_ambito text)
returns text[] language sql immutable set search_path = '' as $$
  select case
    when p_ambito = 'eu' and p_quem in ('daniel', 'camila') then array[p_quem]
    when p_ambito = 'conjunto' then array['daniel', 'camila']
    else null end
$$;

create function public.ferramenta_estado_orcamento(p_codigo text, p_quem text, p_ambito text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_casa uuid := public._casa_id(p_codigo);
  v_tit text[] := interno.titulares(p_quem, p_ambito);
  v_ren numeric; v_des numeric; v_ren_c numeric; v_des_c numeric; v_n int;
begin
  if v_tit is null then
    return jsonb_build_object('erro', 'ambito_invalido', 'mensagem', 'Só posso falar dos teus dados ("eu") ou do conjunto.');
  end if;
  select coalesce(sum(valor) filter (where lista = 'rendimentos'), 0), coalesce(sum(valor) filter (where lista = 'despesas'), 0),
         coalesce(sum(valor) filter (where lista = 'rendimentos' and confirmado), 0), coalesce(sum(valor) filter (where lista = 'despesas' and confirmado), 0),
         count(*)
    into v_ren, v_des, v_ren_c, v_des_c, v_n
    from interno.orc_itens where household_id = v_casa and existe and titular = any(v_tit);
  return jsonb_build_object(
    'ambito', p_ambito, 'periodo', 'mês corrente (o Orçamento não guarda histórico por mês)',
    'rendimentos_previstos', v_ren, 'despesas_previstas', v_des, 'sobra_prevista', v_ren - v_des,
    'rendimentos_confirmados', v_ren_c, 'despesas_confirmadas', v_des_c, 'registos', v_n,
    'fonte', format('Orçamento, %s, %s registos', p_ambito, v_n)
  );
end $$;

create function public.ferramenta_gastos(p_codigo text, p_quem text, p_ambito text, p_categoria text default null, p_so_confirmados boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_casa uuid := public._casa_id(p_codigo);
  v_tit text[] := interno.titulares(p_quem, p_ambito);
  v_total numeric; v_n int; v_porcat jsonb;
begin
  if v_tit is null then
    return jsonb_build_object('erro', 'ambito_invalido', 'mensagem', 'Só posso falar dos teus dados ("eu") ou do conjunto.');
  end if;
  select coalesce(sum(i.valor), 0), count(*) into v_total, v_n
    from interno.orc_itens i
   where i.household_id = v_casa and i.existe and i.lista = 'despesas' and i.titular = any(v_tit)
     and (not p_so_confirmados or i.confirmado)
     and (p_categoria is null or public.norm(interno.nome_categoria(v_casa, i.categoria)) = public.norm(p_categoria) or public.norm(i.categoria) = public.norm(p_categoria));
  select coalesce(jsonb_object_agg(nome, soma), '{}'::jsonb) into v_porcat from (
    select interno.nome_categoria(v_casa, i.categoria) as nome, sum(i.valor) as soma
      from interno.orc_itens i
     where i.household_id = v_casa and i.existe and i.lista = 'despesas' and i.titular = any(v_tit) and (not p_so_confirmados or i.confirmado)
     group by 1) x;
  return jsonb_build_object(
    'total', v_total, 'registos', v_n, 'ambito', p_ambito, 'categoria', p_categoria, 'so_confirmados', p_so_confirmados,
    'por_categoria', v_porcat, 'periodo', 'mês corrente (as despesas não têm data: não há histórico anual)',
    'fonte', format('Despesas, %s, categoria: %s, %s registos', p_ambito, coalesce(p_categoria, 'todas'), v_n)
  );
end $$;

-- Melhor preço de um produto, por loja, a partir do catálogo público.
create function public.ferramenta_melhor_preco(p_item text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_res jsonb;
begin
  if p_item is null or length(btrim(p_item)) < 2 or length(p_item) > 100 then
    return jsonb_build_object('erro', 'item_invalido');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'loja', m.store_id, 'produto', m.name, 'preco', m.last_price, 'preco_unidade', m.last_unit_price, 'unidade', m.size_unit,
      'promocao', m.last_promo_price, 'visto', m.last_seen,
      'desatualizado', m.last_seen < now() - interval '3 days' or m.fetch_failures > 0
    ) order by m.last_unit_price nulls last, m.last_price), '[]'::jsonb) into v_res
  from (select distinct on (c.store_id) c.* from public.produtos_procurar(p_item, 30) c
        where c.last_price is not null order by c.store_id, c.last_unit_price nulls last, c.last_price) m;
  return jsonb_build_object('item', p_item, 'opcoes', v_res, 'fonte', format('Catálogo de preços, "%s"', p_item));
end $$;

revoke all on function public.ferramenta_estado_orcamento(text, text, text), public.ferramenta_gastos(text, text, text, text, boolean), public.ferramenta_melhor_preco(text) from public;
grant execute on function public.ferramenta_estado_orcamento(text, text, text), public.ferramenta_gastos(text, text, text, text, boolean), public.ferramenta_melhor_preco(text) to service_role;
