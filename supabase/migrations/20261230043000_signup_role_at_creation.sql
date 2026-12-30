-- El rol elegido al registrarse se asigna una sola vez, al crear la cuenta.
-- Después solo cambia por un super_admin (public.profiles es la única fuente).
-- Aplicar ANTES de desplegar el código que la acompaña: sin ella, las cuentas
-- nuevas quedan como viewer.

-- 1) Alta: perfil con el rol elegido, limitado a los que ofrece el registro.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested text := new.raw_user_meta_data ->> 'role_preference';
begin
  insert into public.profiles (
    id,
    full_name,
    display_name,
    avatar_url,
    global_role
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    case
      when requested in ('league_admin', 'team_admin', 'referee') then requested::public.app_role
      else 'viewer'::public.app_role
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 2) Columnas del perfil que solo cambia un super_admin.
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

drop trigger if exists on_profiles_protect_role on public.profiles;
create trigger on_profiles_protect_role
before insert or update on public.profiles
for each row execute function public.ensure_profile_role_protection();

-- 3) Cuentas creadas antes de esta migración que nunca han iniciado sesión:
--    todavía no tienen aplicado el rol que eligieron al registrarse.
update public.profiles p
set global_role = (u.raw_user_meta_data ->> 'role_preference')::public.app_role
from auth.users u
where u.id = p.id
  and p.global_role = 'viewer'
  and u.last_sign_in_at is null
  and u.raw_user_meta_data ->> 'role_preference' in ('league_admin', 'team_admin', 'referee')
  and not exists (
    select 1
    from public.audit_logs a
    where a.action = 'user.global_role_updated'
      and a.entity_id = p.id
  );
