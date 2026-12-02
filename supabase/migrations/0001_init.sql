-- Gift Detective — initial schema
-- Run with: supabase db push   (or paste into the SQL editor)
-- Every table has row-level security. Customers can only see their own rows;
-- admins (profiles.role = 'admin') can see everything. Sensitive writes go
-- through SECURITY DEFINER functions so prices and tokens are decided server-side.

create extension if not exists pgcrypto;

-- ───────────────────────── Profiles & roles ─────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Create a profile row whenever someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Customers may edit their name/phone but never their role.
create or replace function public.protect_profile_role()
returns trigger language plpgsql as $$
begin
  -- auth.uid() is null for the service role and the SQL editor, which may set roles.
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end $$;

create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- ───────────────────────── Catalogue ─────────────────────────

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  tagline text not null default '',
  description text not null default '',
  price_cents integer not null check (price_cents > 0),
  category text not null,
  tags text[] not null default '{}',
  occasions text[] not null default '{}',
  main_gift jsonb not null,         -- { title, description, details[] }
  papercraft jsonb not null,        -- { figure, pieces, assemblyMinutes, difficulty, description, includes[] }
  special text not null default '',
  personalization jsonb not null default '[]',
  art text not null default 'cat',  -- illustration key; replace with image URLs later
  images text[] not null default '{}', -- future: photography URLs (Supabase Storage)
  featured boolean not null default false,
  active boolean not null default true,
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;
create policy "public reads active products" on public.products for select using (active or public.is_admin());
create policy "admins write products" on public.products for all using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Gift Calendar ─────────────────────────

create table public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  relationship text not null default '',
  interests text[] not null default '{}',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.important_dates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  person_id uuid references public.people (id) on delete set null,
  title text not null,
  type text not null check (type in ('birthday', 'anniversary', 'other')),
  date date not null,
  recurring boolean not null default true,
  remind_days_before integer not null default 14 check (remind_days_before between 0 and 90),
  notes text not null default '',
  -- future: external calendar sync
  external_source text,             -- e.g. 'google'
  external_id text,
  created_at timestamptz not null default now()
);

create table public.gift_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  person_id uuid references public.people (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  description text not null,
  occasion text not null default '',
  given_on date not null default current_date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.people enable row level security;
alter table public.important_dates enable row level security;
alter table public.gift_history enable row level security;
alter table public.favorites enable row level security;

create policy "own people" on public.people for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own dates" on public.important_dates for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own gifts" on public.gift_history for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own favorites" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Reminder log (used by a future scheduled reminder function)
create table public.reminder_log (
  id uuid primary key default gen_random_uuid(),
  date_id uuid not null references public.important_dates (id) on delete cascade,
  occurrence date not null,
  channel text not null default 'email',
  sent_at timestamptz not null default now(),
  unique (date_id, occurrence, channel)
);
alter table public.reminder_log enable row level security;
create policy "admins read reminder log" on public.reminder_log for select using (public.is_admin());

-- ───────────────────────── Orders ─────────────────────────

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'pending_payment'
    check (status in ('demo', 'pending_payment', 'paid', 'preparing', 'shipped', 'delivered', 'cancelled')),
  subtotal_cents integer not null,
  shipping_cents integer not null,
  total_cents integer not null,
  delivery jsonb not null,
  has_secret_message boolean not null default false,
  is_demo boolean not null default false,
  payment_provider text,            -- future: 'stripe'
  payment_reference text,
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_price_cents integer not null,
  quantity integer not null check (quantity between 1 and 10),
  personalization jsonb not null default '{}'
);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
create policy "own orders read" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "admins update orders" on public.orders for update using (public.is_admin());
create policy "own order items read" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));
-- No insert policies: orders are created only through place_order().

-- ───────────────────────── Secret Messages ─────────────────────────

create table public.secret_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  token_hash text not null unique,  -- sha256 of the QR token; the token itself is never stored
  kind text not null default 'text' check (kind in ('text', 'audio', 'video', 'photo')),
  sender_name text not null,
  recipient_name text not null default '',
  body text not null check (char_length(body) <= 600),
  theme text not null default 'lavender' check (theme in ('lavender', 'terracotta', 'linen')),
  media_url text,                   -- future: Storage path for audio/video/photo
  view_count integer not null default 0,
  first_viewed_at timestamptz,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.secret_messages enable row level security;
-- Deliberately NO select policy for customers or anon: messages can only be read
-- through reveal_secret_message() with the exact token. Admins can manage them.
create policy "admins manage messages" on public.secret_messages for all using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Functions ─────────────────────────

create or replace function public.place_order(p_items jsonb, p_delivery jsonb, p_message jsonb default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_order_id uuid;
  v_number text;
  v_subtotal integer := 0;
  v_shipping integer;
  v_token text;
  v_item jsonb;
  v_product public.products;
  v_qty integer;
begin
  if jsonb_array_length(coalesce(p_items, '[]'::jsonb)) = 0 then
    raise exception 'Cart is empty';
  end if;
  if coalesce(p_delivery ->> 'fullName', '') = '' or coalesce(p_delivery ->> 'address1', '') = '' then
    raise exception 'Delivery details are incomplete';
  end if;

  v_number := 'GD-' || upper(substr(translate(encode(gen_random_bytes(9), 'base64'), '+/=0O1I', 'XYZ'), 1, 6));
  insert into public.orders (order_number, user_id, subtotal_cents, shipping_cents, total_cents, delivery, status)
  values (v_number, auth.uid(), 0, 0, 0, p_delivery, 'pending_payment')
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_product from public.products where id = (v_item ->> 'product_id')::uuid and active;
    if not found then raise exception 'A product in the cart is no longer available'; end if;
    v_qty := greatest(1, least(10, coalesce((v_item ->> 'quantity')::int, 1)));
    insert into public.order_items (order_id, product_id, product_name, unit_price_cents, quantity, personalization)
    values (v_order_id, v_product.id, v_product.name, v_product.price_cents, v_qty, coalesce(v_item -> 'personalization', '{}'));
    v_subtotal := v_subtotal + v_product.price_cents * v_qty;
  end loop;

  v_shipping := case when v_subtotal >= 7500 then 0 else 600 end;
  update public.orders set subtotal_cents = v_subtotal, shipping_cents = v_shipping, total_cents = v_subtotal + v_shipping
  where id = v_order_id;

  if p_message is not null and coalesce(trim(p_message ->> 'body'), '') <> '' then
    -- 24 random bytes → 32 URL-safe characters (192 bits). Only the hash is stored.
    v_token := translate(encode(gen_random_bytes(24), 'base64'), '+/', '-_');
    insert into public.secret_messages (order_id, token_hash, kind, sender_name, recipient_name, body, theme)
    values (v_order_id, encode(digest(v_token, 'sha256'), 'hex'), 'text',
            left(coalesce(p_message ->> 'sender_name', ''), 40), left(coalesce(p_message ->> 'recipient_name', ''), 40),
            left(p_message ->> 'body', 600), coalesce(p_message ->> 'theme', 'lavender'));
    update public.orders set has_secret_message = true where id = v_order_id;
  end if;

  return jsonb_build_object('order_id', v_order_id, 'order_number', v_number, 'token', v_token);
end $$;

grant execute on function public.place_order(jsonb, jsonb, jsonb) to anon, authenticated;

create or replace function public.reveal_secret_message(p_token text)
returns table (kind text, sender_name text, recipient_name text, body text, theme text, media_url text, created_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
declare v_hash text := encode(digest(p_token, 'sha256'), 'hex');
begin
  if p_token is null or length(p_token) < 24 then return; end if;
  update public.secret_messages m
     set view_count = m.view_count + 1, first_viewed_at = coalesce(m.first_viewed_at, now())
   where m.token_hash = v_hash and not m.revoked;
  return query
    select m.kind, m.sender_name, m.recipient_name, m.body, m.theme, m.media_url, m.created_at
      from public.secret_messages m where m.token_hash = v_hash and not m.revoked;
end $$;

grant execute on function public.reveal_secret_message(text) to anon, authenticated;

create or replace function public.admin_list_customers()
returns table (id uuid, email text, full_name text, orders bigint, total_spent_cents bigint, created_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
    select p.id, p.email, p.full_name, count(o.id), coalesce(sum(o.total_cents), 0), p.created_at
      from public.profiles p left join public.orders o on o.user_id = p.id and o.status <> 'cancelled'
     where p.role = 'customer'
     group by p.id order by p.created_at desc;
end $$;

create or replace function public.admin_list_secret_messages()
returns table (id uuid, order_number text, kind text, sender_name text, recipient_name text, body_preview text,
               view_count int, first_viewed_at timestamptz, revoked boolean, created_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
    select m.id, o.order_number, m.kind, m.sender_name, m.recipient_name, left(m.body, 80),
           m.view_count, m.first_viewed_at, m.revoked, m.created_at
      from public.secret_messages m join public.orders o on o.id = m.order_id
     order by m.created_at desc;
end $$;

create or replace function public.admin_sales_stats()
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  with valid as (select * from public.orders where status <> 'cancelled')
  select jsonb_build_object(
    'revenue_cents', coalesce((select sum(total_cents) from valid), 0),
    'orders', (select count(*) from valid),
    'average_order_cents', coalesce((select round(avg(total_cents)) from valid), 0),
    'secret_messages', (select count(*) from public.secret_messages),
    'customers', (select count(*) from public.profiles where role = 'customer'),
    'revenue_by_day', (
      select jsonb_agg(jsonb_build_object('date', d::date, 'cents', coalesce(s.cents, 0)) order by d)
        from generate_series(current_date - 13, current_date, interval '1 day') d
        left join (select created_at::date as order_day, sum(total_cents) as cents from valid group by 1) s on s.order_day = d::date),
    'top_products', (
      select coalesce(jsonb_agg(t), '[]') from (
        select oi.product_id, oi.product_name as name, sum(oi.quantity) as units
          from public.order_items oi join valid v on v.id = oi.order_id
         group by 1, 2 order by 3 desc limit 5) t)
  ) into r;
  return r;
end $$;

grant execute on function public.admin_list_customers() to authenticated;
grant execute on function public.admin_list_secret_messages() to authenticated;
grant execute on function public.admin_sales_stats() to authenticated;

create index on public.important_dates (user_id);
create index on public.people (user_id);
create index on public.orders (user_id, created_at desc);
create index on public.order_items (order_id);
