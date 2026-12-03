-- ════════════════════════════════════════════════════════════════════
-- FLIPMARKET · Permisos de tabla para los roles de la API
-- Los proyectos nuevos de Supabase no conceden permisos por defecto a
-- anon/authenticated. RLS sigue decidiendo QUÉ filas ve cada usuario;
-- estos GRANT solo permiten que la API pueda consultar las tablas.
-- Es seguro ejecutarlo varias veces.
-- ════════════════════════════════════════════════════════════════════

grant usage on schema public to anon, authenticated, service_role;

-- Visitantes sin sesión: solo lectura de lo público + reportar
grant select on public.stores, public.products, public.campaigns, public.public_profiles to anon;
grant insert on public.reports to anon;

-- Usuarios con sesión (RLS filtra fila a fila)
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.stores to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.product_private to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select on public.product_views to authenticated;
grant select, insert, update on public.campaigns to authenticated;
grant select, insert, update on public.requests to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select on public.payments to authenticated;
grant select on public.public_profiles to authenticated;

-- Servidor (webhooks de Stripe)
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Funciones públicas
grant execute on function public.record_view(uuid) to anon, authenticated;
grant execute on function public.record_ad_event(uuid, text) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
