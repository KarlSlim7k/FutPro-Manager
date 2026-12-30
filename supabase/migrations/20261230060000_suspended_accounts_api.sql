-- Una cuenta suspendida (profiles.is_suspended) no lee datos privados ni escribe
-- por la API, aunque su sesión siga vigente. Las visitas sin sesión y las cuentas
-- activas conservan su acceso.
--
-- Reactivar una cuenta: un super_admin desde Usuarios o, en el SQL Editor:
--   update public.profiles set is_suspended = false where id = '<uuid>';
--
-- Reversión: supabase/rollback/20261230060000_suspended_accounts_api.sql

-- 1) La única condición. `security definer` lee profiles sin pasar por RLS, así
--    que las políticas que la usan no entran en recursión.
create or replace function public.account_is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_suspended
  );
$$;

-- 2) Tablas y archivos: una política restrictiva por tabla con RLS. Se combina
--    con AND con las existentes, así que no amplía el acceso de nadie.
--    Una migración que cree una tabla con RLS termina con:
--      select public.guard_suspended_accounts();
create or replace function public.guard_suspended_accounts()
returns void
language plpgsql
set search_path = ''
as $$
declare
  target record;
  active constant text := '(select public.account_is_active())';
begin
  for target in
    select n.nspname as schema_name, c.relname as table_name
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p')
      and c.relrowsecurity
      and ((n.nspname = 'public' and c.relname <> 'profiles')
        or (n.nspname = 'storage' and c.relname = 'objects'))
  loop
    execute format('drop policy if exists suspended_account_guard on %I.%I', target.schema_name, target.table_name);
    execute format(
      'create policy suspended_account_guard on %I.%I as restrictive for all to authenticated using (%s) with check (%s)',
      target.schema_name, target.table_name, active, active
    );
  end loop;

  -- En profiles la persona sigue leyendo su propia fila: así la app detecta la
  -- suspensión y cierra su sesión.
  drop policy if exists suspended_account_guard_select on public.profiles;
  create policy suspended_account_guard_select on public.profiles
    as restrictive for select to authenticated
    using (id = (select auth.uid()) or (select public.account_is_active()));

  drop policy if exists suspended_account_guard_insert on public.profiles;
  create policy suspended_account_guard_insert on public.profiles
    as restrictive for insert to authenticated
    with check ((select public.account_is_active()));

  drop policy if exists suspended_account_guard_update on public.profiles;
  create policy suspended_account_guard_update on public.profiles
    as restrictive for update to authenticated
    using ((select public.account_is_active()))
    with check ((select public.account_is_active()));

  drop policy if exists suspended_account_guard_delete on public.profiles;
  create policy suspended_account_guard_delete on public.profiles
    as restrictive for delete to authenticated
    using ((select public.account_is_active()));
end;
$$;

revoke all on function public.guard_suspended_accounts() from public, anon, authenticated, service_role;

select public.guard_suspended_accounts();

-- 3) Las funciones `security definer` no pasan por RLS. PostgREST llama a esta
--    antes de cada petición. A una cuenta suspendida solo le deja leer `/profiles`
--    (RLS limita a su fila). Se compara la ruta exacta, sin decodificar: cualquier
--    otra forma de escribirla se rechaza.
create or replace function public.reject_suspended_requests()
returns void
language plpgsql
set search_path = ''
as $$
begin
  if public.account_is_active() then
    return;
  end if;

  if current_setting('request.method', true) in ('GET', 'HEAD')
    and current_setting('request.path', true) = '/profiles' then
    return;
  end if;

  raise exception 'Cuenta suspendida' using errcode = '42501';
end;
$$;

grant execute on function public.reject_suspended_requests() to anon, authenticated, service_role;

alter role authenticator set pgrst.db_pre_request = 'public.reject_suspended_requests';
notify pgrst, 'reload config';

-- 4) Que siempre quede una salida: por la API nadie se suspende a sí mismo ni deja
--    la plataforma sin un super_admin activo.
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

  if tg_op = 'UPDATE' and auth.uid() is not null and new.is_suspended and not old.is_suspended then
    if new.id = auth.uid() then
      raise exception 'No puedes suspender tu propia cuenta';
    end if;

    if old.global_role = 'super_admin' then
      -- Serializa dos suspensiones cruzadas entre super_admins.
      perform pg_advisory_xact_lock(hashtext('super_admin_suspension'));
      if not exists (
        select 1 from public.profiles p
        where p.global_role = 'super_admin' and not p.is_suspended and p.id <> new.id
      ) then
        raise exception 'No puedes suspender al único super_admin activo';
      end if;
    end if;
  end if;

  return new;
end;
$$;
