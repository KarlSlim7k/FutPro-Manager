-- Revierte 20261230060000_suspended_accounts_api.sql. Se ejecuta a mano (SQL Editor
-- o psql); esta carpeta no la aplica la CLI. Después:
--   npx supabase migration repair --status reverted 20261230060000 --linked

begin;

-- Primero se deja sin efecto la comprobación previa: PostgREST tarda un momento en
-- releer su configuración y mientras tanto sigue llamando a la función.
create or replace function public.reject_suspended_requests()
returns void
language plpgsql
set search_path = ''
as $$
begin
  return;
end;
$$;

alter role authenticator reset pgrst.db_pre_request;
notify pgrst, 'reload config';

do $$
declare
  target record;
begin
  for target in
    select schemaname, tablename, policyname from pg_policies
    where policyname like 'suspended\_account\_guard%'
  loop
    execute format('drop policy %I on %I.%I', target.policyname, target.schemaname, target.tablename);
  end loop;
end;
$$;

drop function if exists public.guard_suspended_accounts();
drop function if exists public.account_is_active();

-- La versión de 20261230043000.
create or replace function public.ensure_profile_role_protection()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_super_admin() then
    if tg_op = 'INSERT' then
      if new.global_role <> 'viewer' or new.is_suspended then
        raise exception 'No puedes asignar tu global_role';
      end if;
    else
      if new.id <> old.id then
        raise exception 'No puedes cambiar el id del perfil';
      end if;

      if new.global_role <> old.global_role then
        raise exception 'No puedes cambiar tu global_role';
      end if;

      if new.is_suspended is distinct from old.is_suspended then
        raise exception 'No puedes cambiar el estado de tu cuenta';
      end if;
    end if;
  end if;

  return new;
end;
$$;

commit;

-- `reject_suspended_requests` queda como función vacía. Cuando la API haya recargado su
-- configuración se puede borrar: drop function public.reject_suspended_requests();
