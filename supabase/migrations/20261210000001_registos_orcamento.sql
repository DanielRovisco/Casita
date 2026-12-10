-- Registos campo a campo de uma app (o mesmo formato {chave: {v, t}} que a sincronização
-- já usa), agora legíveis pelo servidor: é o que permite à IA calcular a partir dos dados.
create table public.registos (
  household_id uuid not null references public.households(id) on delete cascade,
  dominio text not null check (dominio in ('orcamento')),
  chave text not null check (length(chave) between 1 and 200),
  valor jsonb,
  t bigint not null,
  primary key (household_id, dominio, chave)
);
alter table public.registos enable row level security; -- sem políticas: só as funções lhe tocam

create function public.registos_obter(p_codigo text, p_dominio text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo, true);
begin
  return coalesce((
    select jsonb_object_agg(r.chave, jsonb_build_object('v', r.valor, 't', r.t))
    from public.registos r where r.household_id = v_casa and r.dominio = p_dominio
  ), '{}'::jsonb);
end;
$$;

-- Junta por campo: só ganha quem for mais recente. Devolve quantos campos mudaram.
create function public.registos_enviar(p_codigo text, p_dominio text, p_registos jsonb)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_casa uuid := public._casa_id(p_codigo, true);
  v_n int;
begin
  if p_dominio <> 'orcamento' then raise exception 'dominio_invalido'; end if;
  if jsonb_typeof(p_registos) <> 'object' then raise exception 'registos_invalidos'; end if;
  if (select count(*) from jsonb_object_keys(p_registos)) > 5000 then raise exception 'registos_a_mais'; end if;

  with entrada as (
    select e.key as chave, e.value -> 'v' as valor, (e.value ->> 't')::bigint as t
    from jsonb_each(p_registos) e
    where length(e.key) between 1 and 200 and (e.value ->> 't') ~ '^\d{1,15}$'
  ), feito as (
    insert into public.registos as r (household_id, dominio, chave, valor, t)
    select v_casa, p_dominio, chave, valor, t from entrada
    on conflict (household_id, dominio, chave) do update
      set valor = excluded.valor, t = excluded.t
      where excluded.t > r.t
    returning 1
  )
  select count(*) into v_n from feito;
  return v_n;
end;
$$;

revoke all on function public.registos_obter(text, text) from public;
revoke all on function public.registos_enviar(text, text, jsonb) from public;
grant execute on function public.registos_obter(text, text) to anon, authenticated;
grant execute on function public.registos_enviar(text, text, jsonb) to anon, authenticated;
