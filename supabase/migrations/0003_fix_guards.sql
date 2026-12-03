-- ════════════════════════════════════════════════════════════════════
-- FLIPMARKET · Corrección de seguridad en los controles (guards)
-- Antes, is_service() devolvía true dentro de cualquier función SECURITY
-- DEFINER (current_user = postgres), así que los límites de plan y el
-- bloqueo de campañas sin pagar se saltaban. Ahora:
--   · service role (webhooks) o SQL Editor (session_user postgres) → permitido
--   · funciones internas marcan la transacción con flipmarket.internal = '1'
-- Es seguro ejecutarlo varias veces.
-- ════════════════════════════════════════════════════════════════════

create or replace function public.is_service() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or session_user in ('postgres', 'supabase_admin')
      or coalesce(current_setting('flipmarket.internal', true), '') = '1';
$$;

create or replace function public.internal_on() returns void language sql as $$
  select set_config('flipmarket.internal', '1', true);
$$;
create or replace function public.internal_off() returns void language sql as $$
  select set_config('flipmarket.internal', '', true);
$$;
revoke execute on function public.internal_on() from public, anon, authenticated;
revoke execute on function public.internal_off() from public, anon, authenticated;

create or replace function public.promote_to_seller() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.internal_on();
  update public.profiles set role = 'seller' where id = new.owner_id and role = 'buyer';
  perform public.internal_off();
  return new;
end $$;

create or replace function public.sync_fav_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.internal_on();
  if tg_op = 'INSERT' then update public.products set favorites_count = favorites_count + 1 where id = new.product_id;
  else update public.products set favorites_count = greatest(favorites_count - 1, 0) where id = old.product_id; end if;
  perform public.internal_off();
  return null;
end $$;

create or replace function public.record_view(pid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.products where id = pid and status = 'active' and owner_id is distinct from auth.uid()) then
    insert into public.product_views (product_id, viewer_id) values (pid, auth.uid());
    perform public.internal_on();
    update public.products set views_count = views_count + 1 where id = pid;
    perform public.internal_off();
  end if;
end $$;

create or replace function public.record_ad_event(cid uuid, kind text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if kind not in ('impression', 'click', 'visit') then return; end if;
  perform public.internal_on();
  update public.campaigns set
    impressions = impressions + (kind = 'impression')::int,
    clicks = clicks + (kind = 'click')::int,
    product_visits = product_visits + (kind = 'visit')::int
  where id = cid and status = 'active' and (ends_at is null or ends_at > now());
  perform public.internal_off();
end $$;

create or replace function public.expire_campaigns() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.internal_on();
  update public.campaigns set status = 'ended' where status = 'active' and ends_at < now();
  perform public.internal_off();
end $$;

create or replace function public.on_request_completed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'completed' and old.status <> 'completed' then
    perform public.internal_on();
    update public.products set stock = greatest(stock - 1, 0),
      status = case when stock - 1 <= 0 then 'sold'::product_status else status end
    where id = new.product_id;
    perform public.internal_off();
  end if;
  return new;
end $$;
