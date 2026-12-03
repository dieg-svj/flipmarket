-- FLIPMARKET · 0004
-- Corrige: al CREAR una campaña, un administrador se saltaba el cálculo de precio
-- (quedaba a 0 €) y podía crearla ya activa. Ahora el precio y el estado inicial se
-- fijan siempre en la base de datos; solo el servidor (webhook) se lo salta.
-- Los administradores siguen pudiendo moderar (cambiar estado) en actualizaciones.

create or replace function public.guard_campaign() returns trigger
language plpgsql security definer set search_path = public as $$
declare p plan_id;
begin
  if public.is_service() then return new; end if;
  if tg_op = 'INSERT' then
    select plan into p from public.profiles where id = new.owner_id;
    new.cost_cents := public.campaign_price(new.type, new.days, p);
    new.status := 'pending_payment'; new.impressions := 0; new.clicks := 0; new.product_visits := 0;
    new.starts_at := null; new.ends_at := null; new.paid_demo := false; new.stripe_session_id := null;
  else
    if public.is_admin() then return new; end if;
    -- El dueño solo puede cancelar
    if new.status is distinct from old.status and new.status <> 'cancelled' then raise exception 'Cambio de estado no permitido'; end if;
    new.cost_cents := old.cost_cents; new.impressions := old.impressions; new.clicks := old.clicks;
    new.product_visits := old.product_visits; new.starts_at := old.starts_at; new.ends_at := old.ends_at;
    new.type := old.type; new.days := old.days; new.product_id := old.product_id; new.stripe_session_id := old.stripe_session_id;
  end if;
  return new;
end $$;
