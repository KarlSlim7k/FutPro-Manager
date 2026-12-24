-- admin_list_users fallaba siempre con 42804 ("structure of query does not match
-- function result type"): declara email como text, pero auth.users.email es
-- varchar(255) y RETURN QUERY exige el tipo exacto. Unico cambio respecto a
-- 20260917130000: u.email::text. Misma firma, permisos y filtros.
create or replace function public.admin_list_users(
  p_role public.app_role default null,
  p_search text default null,
  p_limit int default 200,
  p_offset int default 0,
  p_suspended boolean default null
)
returns table (
  id uuid,
  email text,
  full_name text,
  display_name text,
  avatar_url text,
  phone text,
  global_role public.app_role,
  is_suspended boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  league_memberships int
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_is_super boolean;
begin
  select public.is_super_admin() into v_is_super;
  if not v_is_super then
    raise exception 'Solo super_admin puede listar usuarios' using errcode = '42501';
  end if;

  return query
  with memberships as (
    select lm.profile_id, count(*)::int as total
    from public.league_members lm
    group by lm.profile_id
  )
  select
    p.id,
    u.email::text,
    p.full_name,
    p.display_name,
    p.avatar_url,
    p.phone,
    p.global_role,
    p.is_suspended,
    p.created_at,
    u.last_sign_in_at,
    coalesce(m.total, 0)
  from public.profiles p
  join auth.users u on u.id = p.id
  left join memberships m on m.profile_id = p.id
  where (p_role is null or p.global_role = p_role)
    and (p_suspended is null or p.is_suspended = p_suspended)
    and (
      p_search is null
      or p_search = ''
      or coalesce(p.full_name, '') ilike '%' || p_search || '%'
      or coalesce(p.display_name, '') ilike '%' || p_search || '%'
      or coalesce(u.email, '') ilike '%' || p_search || '%'
      or coalesce(p.phone, '') ilike '%' || p_search || '%'
    )
  order by p.created_at desc
  limit least(coalesce(p_limit, 200), 500)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

revoke all on function public.admin_list_users(public.app_role, text, int, int, boolean) from public, anon;
grant execute on function public.admin_list_users(public.app_role, text, int, int, boolean) to authenticated;
