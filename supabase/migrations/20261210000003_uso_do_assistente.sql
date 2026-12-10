-- Contagem diária de perguntas por pessoa, para o limite de custo.
create table public.assistente_uso (
  household_id uuid not null references public.households(id) on delete cascade,
  quem text not null check (quem in ('daniel', 'camila')),
  dia date not null,
  n int not null default 0,
  primary key (household_id, quem, dia)
);
alter table public.assistente_uso enable row level security;

create function public.assistente_contar(p_codigo text, p_quem text, p_limite int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_casa uuid := public._casa_id(p_codigo);
  v_dia date := (now() at time zone 'Europe/Lisbon')::date;
  v_n int;
begin
  if p_quem not in ('daniel', 'camila') then raise exception 'pessoa_invalida'; end if;
  insert into public.assistente_uso (household_id, quem, dia, n) values (v_casa, p_quem, v_dia, 1)
  on conflict (household_id, quem, dia) do update set n = public.assistente_uso.n + 1
  returning n into v_n;
  return jsonb_build_object('n', v_n, 'limite', p_limite, 'permitido', v_n <= p_limite);
end $$;
revoke all on function public.assistente_contar(text, text, int) from public;
grant execute on function public.assistente_contar(text, text, int) to service_role;
