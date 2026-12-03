-- ════════════════════════════════════════════════════════════════════
-- FLIPMARKET · Esquema inicial
-- Ejecutar en Supabase (SQL Editor o `supabase db push`).
-- Seguridad: Row Level Security en todas las tablas. Los campos sensibles
-- (rol, plan, suspensión, estado de campañas) solo los cambia un admin o
-- el servidor con la service role (webhooks de Stripe).
-- ════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── Tipos
do $$ begin
  create type user_role as enum ('buyer','seller','admin');
  create type plan_id as enum ('free','pro','business');
  create type product_status as enum ('active','paused','sold','pending_review','removed');
  create type campaign_type as enum ('home_featured','category_priority','promoted_badge','visibility_boost');
  create type campaign_status as enum ('pending_payment','active','ended','cancelled','rejected');
exception when duplicate_object then null; end $$;

-- ── Perfiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  role user_role not null default 'buyer',
  plan plan_id not null default 'free',
  plan_status text not null default 'none',
  cancel_at_period_end boolean not null default false,
  current_period_end timestamptz,
  suspended boolean not null default false,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not suspended);
$$;

create or replace function public.is_service() returns boolean
language sql stable as $$
  -- service role (webhooks) o funciones internas / SQL editor ejecutadas como postgres
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role' or current_user in ('postgres', 'supabase_admin');
$$;

-- Crea el perfil al registrarse. Nunca permite rol admin desde el registro.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r user_role;
begin
  r := case when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'::user_role else 'buyer'::user_role end;
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''), r);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Impide que un usuario se suba de plan, se haga admin o se quite una suspensión.
create or replace function public.guard_profile() returns trigger
language plpgsql as $$
begin
  if public.is_service() or public.is_admin() then return new; end if;
  if new.plan is distinct from old.plan or new.plan_status is distinct from old.plan_status
     or new.suspended is distinct from old.suspended or new.stripe_customer_id is distinct from old.stripe_customer_id
     or new.stripe_subscription_id is distinct from old.stripe_subscription_id
     or new.current_period_end is distinct from old.current_period_end
     or new.cancel_at_period_end is distinct from old.cancel_at_period_end
     or new.email is distinct from old.email
     or (new.role is distinct from old.role and (new.role = 'admin' or old.role = 'admin')) then
    raise exception 'No tienes permiso para modificar estos campos';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile();

alter table public.profiles enable row level security;
create policy "perfil propio o admin" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "editar perfil propio" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- Vista pública mínima de vendedores (sin email ni datos de facturación)
create or replace view public.public_profiles with (security_invoker = false) as
  select id, full_name, avatar_url, created_at from public.profiles where not suspended;

-- ── Tiendas
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,48}$'),
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 600),
  avatar_url text,
  location text not null default '',
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.stores enable row level security;
create policy "tiendas públicas" on public.stores for select using (true);
create policy "crear mi tienda" on public.stores for insert with check (owner_id = auth.uid() and verified = false);
create policy "editar mi tienda" on public.stores for update using (owner_id = auth.uid() or public.is_admin());

create or replace function public.guard_store() returns trigger language plpgsql as $$
begin
  if new.verified is distinct from old.verified and not public.is_admin() and not public.is_service() then
    raise exception 'Solo un administrador puede verificar tiendas';
  end if;
  return new;
end $$;
create trigger stores_guard before update on public.stores for each row execute function public.guard_store();

-- Al crear tienda, el comprador pasa a vendedor
create or replace function public.promote_to_seller() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set role = 'seller' where id = new.owner_id and role = 'buyer';
  return new;
end $$;
create trigger stores_promote after insert on public.stores for each row execute function public.promote_to_seller();

-- ── Productos
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 4000),
  price numeric(10,2) not null check (price >= 0 and price <= 1000000),
  category text not null check (category in ('tecnologia','moda','zapatillas','videojuegos','coleccionismo','hogar','accesorios','otros')),
  condition text not null check (condition in ('nuevo','como_nuevo','buen_estado','usado','para_piezas')),
  images text[] not null default '{}',
  status product_status not null default 'active',
  stock int not null default 1 check (stock >= 0),
  location text not null default '',
  shipping_available boolean not null default true,
  ref_resale_price numeric(10,2) check (ref_resale_price is null or ref_resale_price >= 0),
  ref_source text,
  views_count int not null default 0,
  favorites_count int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ref_requires_source check (ref_resale_price is null or coalesce(ref_source,'') <> '')
);
create index if not exists products_status_cat on public.products (status, category, created_at desc);
create index if not exists products_owner on public.products (owner_id);
create index if not exists products_search on public.products using gin (to_tsvector('spanish', title || ' ' || description));

alter table public.products enable row level security;
create policy "ver productos" on public.products for select
  using (status in ('active','sold') or owner_id = auth.uid() or public.is_admin());
create policy "publicar productos" on public.products for insert
  with check (owner_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create policy "editar mis productos" on public.products for update using (owner_id = auth.uid() or public.is_admin());
create policy "borrar mis productos" on public.products for delete using (owner_id = auth.uid() or public.is_admin());

-- Límite de anuncios por plan + contadores protegidos + moderación
create or replace function public.guard_product() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim int; cnt int; p plan_id; susp boolean;
begin
  if public.is_service() or public.is_admin() then new.updated_at := now(); return new; end if;
  select plan, suspended into p, susp from public.profiles where id = new.owner_id;
  if susp then raise exception 'Cuenta suspendida'; end if;
  if tg_op = 'UPDATE' then
    new.views_count := old.views_count; new.favorites_count := old.favorites_count; new.is_demo := old.is_demo;
    if old.status = 'removed' then raise exception 'Anuncio retirado por moderación'; end if;
    if new.status = 'removed' or (new.status = 'active' and old.status = 'pending_review') then
      raise exception 'Estado reservado a moderación';
    end if;
  else
    new.views_count := 0; new.favorites_count := 0; new.is_demo := false;
    if new.status not in ('active','paused') then new.status := 'active'; end if;
  end if;
  if new.status = 'active' and (tg_op = 'INSERT' or old.status <> 'active') then
    lim := case p when 'business' then 200 when 'pro' then 30 else 3 end;
    select count(*) into cnt from public.products where owner_id = new.owner_id and status in ('active','pending_review') and id <> new.id;
    if cnt >= lim then raise exception 'Has alcanzado el límite de % anuncios activos de tu plan', lim; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger products_guard before insert or update on public.products for each row execute function public.guard_product();

-- Datos privados del vendedor (coste de compra, notas)
create table if not exists public.product_private (
  product_id uuid primary key references public.products(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  purchase_cost numeric(10,2),
  notes text not null default ''
);
alter table public.product_private enable row level security;
create policy "solo el dueño" on public.product_private for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- ── Favoritos
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.favorites enable row level security;
create policy "mis favoritos" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.sync_fav_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then update public.products set favorites_count = favorites_count + 1 where id = new.product_id;
  else update public.products set favorites_count = greatest(favorites_count - 1, 0) where id = old.product_id; end if;
  return null;
end $$;
create trigger favorites_count after insert or delete on public.favorites for each row execute function public.sync_fav_count();

-- ── Visitas (solo vía RPC)
create table if not exists public.product_views (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products(id) on delete cascade,
  viewer_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists views_product_time on public.product_views (product_id, created_at);
alter table public.product_views enable row level security;
create policy "el vendedor ve sus visitas" on public.product_views for select
  using (exists (select 1 from public.products p where p.id = product_id and p.owner_id = auth.uid()) or public.is_admin());

create or replace function public.record_view(pid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.products where id = pid and status = 'active' and owner_id is distinct from auth.uid()) then
    insert into public.product_views (product_id, viewer_id) values (pid, auth.uid());
    update public.products set views_count = views_count + 1 where id = pid;
  end if;
end $$;

-- ── Campañas FLIP ADS
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  type campaign_type not null,
  days int not null check (days in (3,7,14,30)),
  starts_at timestamptz,
  ends_at timestamptz,
  cost_cents int not null default 0,
  status campaign_status not null default 'pending_payment',
  impressions int not null default 0,
  clicks int not null default 0,
  product_visits int not null default 0,
  paid_demo boolean not null default false,
  stripe_session_id text,
  created_at timestamptz not null default now()
);
create index if not exists campaigns_active on public.campaigns (status, type, ends_at);
alter table public.campaigns enable row level security;
-- Las campañas activas son públicas (son publicidad visible); el resto solo dueño/admin.
create policy "ver campañas" on public.campaigns for select using (status = 'active' or owner_id = auth.uid() or public.is_admin());
create policy "crear campaña" on public.campaigns for insert with check (
  owner_id = auth.uid() and exists (select 1 from public.products p where p.id = product_id and p.owner_id = auth.uid() and p.status = 'active'));
create policy "gestionar campaña" on public.campaigns for update using (owner_id = auth.uid() or public.is_admin());

-- El coste lo calcula la base de datos (nunca el cliente). Precios en céntimos/día.
create or replace function public.campaign_price(t campaign_type, d int, p plan_id) returns int
language sql immutable as $$
  select round((case t when 'home_featured' then 499 when 'category_priority' then 249 when 'promoted_badge' then 99 else 699 end) * d
         * (case p when 'business' then 0.65 when 'pro' then 0.8 else 1 end))::int;
$$;

create or replace function public.guard_campaign() returns trigger
language plpgsql security definer set search_path = public as $$
declare p plan_id;
begin
  if public.is_service() or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    select plan into p from public.profiles where id = new.owner_id;
    new.cost_cents := public.campaign_price(new.type, new.days, p);
    new.status := 'pending_payment'; new.impressions := 0; new.clicks := 0; new.product_visits := 0;
    new.starts_at := null; new.ends_at := null; new.paid_demo := false; new.stripe_session_id := null;
  else
    -- El dueño solo puede cancelar
    if new.status is distinct from old.status and new.status <> 'cancelled' then raise exception 'Cambio de estado no permitido'; end if;
    new.cost_cents := old.cost_cents; new.impressions := old.impressions; new.clicks := old.clicks;
    new.product_visits := old.product_visits; new.starts_at := old.starts_at; new.ends_at := old.ends_at;
    new.type := old.type; new.days := old.days; new.product_id := old.product_id; new.stripe_session_id := old.stripe_session_id;
  end if;
  return new;
end $$;
create trigger campaigns_guard before insert or update on public.campaigns for each row execute function public.guard_campaign();

create or replace function public.record_ad_event(cid uuid, kind text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.campaigns set
    impressions = impressions + (kind = 'impression')::int,
    clicks = clicks + (kind = 'click')::int,
    product_visits = product_visits + (kind = 'visit')::int
  where id = cid and status = 'active' and (ends_at is null or ends_at > now());
end $$;

-- Cierra campañas vencidas (programar con pg_cron cada hora, opcional)
create or replace function public.expire_campaigns() returns void
language sql security definer set search_path = public as $$
  update public.campaigns set status = 'ended' where status = 'active' and ends_at < now();
$$;

-- ── Solicitudes (consultas y compras)
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('question','purchase')),
  product_id uuid not null references public.products(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  buyer_name text not null default '',
  message text not null default '' check (char_length(message) <= 1000),
  offer_price numeric(10,2),
  status text not null default 'open' check (status in ('open','accepted','rejected','completed')),
  created_at timestamptz not null default now()
);
alter table public.requests enable row level security;
create policy "partes de la solicitud" on public.requests for select using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());
create policy "enviar solicitud" on public.requests for insert with check (
  buyer_id = auth.uid() and status = 'open'
  and exists (select 1 from public.products p where p.id = product_id and p.owner_id = seller_id and p.status = 'active' and p.owner_id <> auth.uid()));
create policy "vendedor responde" on public.requests for update using (seller_id = auth.uid());

create or replace function public.on_request_completed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'completed' and old.status <> 'completed' then
    update public.products set stock = greatest(stock - 1, 0),
      status = case when stock - 1 <= 0 then 'sold'::product_status else status end
    where id = new.product_id;
  end if;
  return new;
end $$;
create trigger requests_completed after update on public.requests for each row execute function public.on_request_completed();

-- ── Reportes
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null,
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "reportar" on public.reports for insert with check (reporter_id is null or reporter_id = auth.uid());
create policy "admin reportes" on public.reports for select using (public.is_admin());
create policy "admin gestiona reportes" on public.reports for update using (public.is_admin());

-- ── Pagos (solo los escribe el webhook de Stripe con service role)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('subscription','promotion')),
  amount_cents int not null,
  currency text not null default 'eur',
  status text not null check (status in ('paid','failed','refunded','demo')),
  description text not null default '',
  stripe_id text unique,
  created_at timestamptz not null default now()
);
alter table public.payments enable row level security;
create policy "mis pagos" on public.payments for select using (user_id = auth.uid() or public.is_admin());

-- ── Almacenamiento de imágenes
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do nothing;
create policy "imágenes públicas" on storage.objects for select using (bucket_id = 'product-images');
create policy "subir a mi carpeta" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "borrar mis imágenes" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- ── Primer administrador: tras registrarte, ejecuta manualmente:
-- update public.profiles set role = 'admin' where email = 'tu@email.com';
