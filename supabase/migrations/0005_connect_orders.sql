-- ════════════════════════════════════════════════════════════════════
-- FLIPMARKET · 0005 · Stripe Connect: cobros de vendedores y pedidos
-- · seller_accounts: cuenta de Stripe de cada vendedor (privada).
-- · stores.card_payments: indica públicamente si la tienda acepta tarjeta.
--   Solo el servidor (o un admin) puede cambiarlo.
-- · orders: pedidos pagados con tarjeta. Solo el webhook los crea.
-- · record_order(): reserva la unidad y crea el pedido en una sola transacción.
-- Es seguro ejecutarlo varias veces.
-- ════════════════════════════════════════════════════════════════════

-- ── Cuenta de cobro del vendedor (solo la ve su dueño; la escribe el servidor)
create table if not exists public.seller_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  stripe_account_id text not null unique,
  details_submitted boolean not null default false,
  ready boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.seller_accounts enable row level security;
drop policy if exists "mi cuenta de cobro" on public.seller_accounts;
create policy "mi cuenta de cobro" on public.seller_accounts for select using (user_id = auth.uid() or public.is_admin());

-- ── La tienda acepta pago con tarjeta (público, protegido)
alter table public.stores add column if not exists card_payments boolean not null default false;

create or replace function public.guard_store() returns trigger language plpgsql as $$
begin
  if public.is_service() then return new; end if;
  if tg_op = 'INSERT' then
    new.verified := false; new.card_payments := false;
    return new;
  end if;
  if new.verified is distinct from old.verified and not public.is_admin() then
    raise exception 'Solo un administrador puede verificar tiendas';
  end if;
  if new.card_payments is distinct from old.card_payments and not public.is_admin() then
    raise exception 'Este campo lo gestiona el sistema de cobros';
  end if;
  return new;
end $$;
drop trigger if exists stores_guard on public.stores;
create trigger stores_guard before insert or update on public.stores for each row execute function public.guard_store();

-- ── Pedidos
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_title text not null default '',
  buyer_id uuid references public.profiles(id) on delete set null,
  seller_id uuid references public.profiles(id) on delete set null,
  amount_cents int not null check (amount_cents >= 0),
  fee_cents int not null default 0 check (fee_cents >= 0),
  currency text not null default 'eur',
  status text not null check (status in ('paid','shipped','delivered','refund_pending','refunded')),
  buyer_email text not null default '',
  shipping_name text not null default '',
  shipping_address text not null default '',
  tracking text not null default '' check (char_length(tracking) <= 200),
  stripe_session_id text unique,
  stripe_payment_intent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_buyer on public.orders (buyer_id, created_at desc);
create index if not exists orders_seller on public.orders (seller_id, created_at desc);
alter table public.orders enable row level security;
drop policy if exists "partes del pedido" on public.orders;
create policy "partes del pedido" on public.orders for select using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());
drop policy if exists "actualizar pedido" on public.orders;
create policy "actualizar pedido" on public.orders for update using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());

-- Vendedor: pagado → enviado (con seguimiento). Comprador: enviado → entregado.
-- Nada más se puede cambiar desde la web.
create or replace function public.guard_order() returns trigger language plpgsql as $$
begin
  if public.is_service() or public.is_admin() then new.updated_at := now(); return new; end if;
  if new.product_id is distinct from old.product_id or new.product_title is distinct from old.product_title
     or new.buyer_id is distinct from old.buyer_id or new.seller_id is distinct from old.seller_id
     or new.amount_cents is distinct from old.amount_cents or new.fee_cents is distinct from old.fee_cents
     or new.currency is distinct from old.currency or new.buyer_email is distinct from old.buyer_email
     or new.shipping_name is distinct from old.shipping_name or new.shipping_address is distinct from old.shipping_address
     or new.stripe_session_id is distinct from old.stripe_session_id or new.stripe_payment_intent is distinct from old.stripe_payment_intent
     or new.created_at is distinct from old.created_at then
    raise exception 'No puedes modificar estos datos del pedido';
  end if;
  if auth.uid() = old.seller_id then
    if new.status is distinct from old.status and not (old.status = 'paid' and new.status = 'shipped') then
      raise exception 'Cambio de estado no permitido';
    end if;
  elsif auth.uid() = old.buyer_id then
    if new.tracking is distinct from old.tracking then raise exception 'No puedes modificar el seguimiento'; end if;
    if new.status is distinct from old.status and not (old.status = 'shipped' and new.status = 'delivered') then
      raise exception 'Cambio de estado no permitido';
    end if;
  else
    raise exception 'No tienes permiso';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists orders_guard on public.orders;
create trigger orders_guard before update on public.orders for each row execute function public.guard_order();

-- ── Registro atómico del pedido (solo el servidor).
-- En una sola transacción: si ya existe (reintento de Stripe) devuelve su estado;
-- si no, reserva una unidad y crea el pedido como 'paid', o como 'refund_pending'
-- si ya no quedaba stock (el servidor devuelve entonces el dinero).
create or replace function public.record_order(
  p_session text, p_payment_intent text, p_product uuid, p_buyer uuid, p_seller uuid,
  p_amount int, p_fee int, p_currency text, p_email text, p_ship_name text, p_ship_address text
) returns text
language plpgsql security definer set search_path = public as $$
declare st text; n int; t text;
begin
  select status into st from public.orders where stripe_session_id = p_session;
  if found then return st; end if;
  update public.products
     set stock = stock - 1,
         status = case when stock - 1 <= 0 then 'sold'::product_status else status end
   where id = p_product and status = 'active' and stock > 0
  returning title into t;
  get diagnostics n = row_count;
  if t is null then select title into t from public.products where id = p_product; end if;
  st := case when n > 0 then 'paid' else 'refund_pending' end;
  insert into public.orders (product_id, product_title, buyer_id, seller_id, amount_cents, fee_cents, currency, status,
                             buyer_email, shipping_name, shipping_address, stripe_session_id, stripe_payment_intent)
  values (p_product, coalesce(t, ''), p_buyer, p_seller, p_amount, p_fee, coalesce(p_currency, 'eur'), st,
          coalesce(p_email, ''), coalesce(p_ship_name, ''), coalesce(p_ship_address, ''), p_session, p_payment_intent);
  return st;
end $$;
revoke execute on function public.record_order(text, text, uuid, uuid, uuid, int, int, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_order(text, text, uuid, uuid, uuid, int, int, text, text, text, text) to service_role;

-- ── Permisos de tabla (RLS sigue filtrando fila a fila)
grant select on public.seller_accounts to authenticated;
grant select, update on public.orders to authenticated;
grant all on public.seller_accounts, public.orders to service_role;
