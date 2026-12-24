-- admin_list_users quedo con dos sobrecargas: la de 4 parametros
-- (20260917120000) y la de 5 con p_suspended (20260917130000), ambas con
-- defaults. Una llamada con argumentos con nombre puede coincidir con las dos y
-- PostgREST la rechaza por ambigua (PGRST203). Se elimina la version vieja; la
-- de 5 parametros cubre el mismo uso y ademas devuelve is_suspended.
-- Idempotente: no falla si la version vieja ya no existe.
drop function if exists public.admin_list_users(public.app_role, text, int, int);
