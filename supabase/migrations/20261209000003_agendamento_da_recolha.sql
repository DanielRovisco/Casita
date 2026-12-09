create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Segredo da recolha: nasce aqui, fica no Vault e nunca sai da base de dados.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_precos', 'Autoriza o agendamento a chamar a função atualizar-precos');

create function public.cron_verificar(p_segredo text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'cron_precos' and decrypted_secret = p_segredo
  );
$$;
revoke all on function public.cron_verificar(text) from public, anon, authenticated;
grant execute on function public.cron_verificar(text) to service_role;

create function public.chamar_recolha(p_acao text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_segredo text;
begin
  select decrypted_secret into v_segredo from vault.decrypted_secrets where name = 'cron_precos';
  perform net.http_post(
    url := 'https://qihyssroqgovujctieym.supabase.co/functions/v1/atualizar-precos',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_segredo),
    body := jsonb_build_object('acao', p_acao),
    timeout_milliseconds := 120000
  );
end;
$$;
revoke all on function public.chamar_recolha(text) from public, anon, authenticated;

select cron.schedule('precos-diarios', '0 6 * * *', $$select public.chamar_recolha('precos')$$);
select cron.schedule('catalogo-semanal', '0 3 * * 0', $$select public.chamar_recolha('indexar')$$);
