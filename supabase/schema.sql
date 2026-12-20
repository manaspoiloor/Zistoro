-- ZISTORO backend schema for Supabase.
-- Run once: Supabase dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
-- Then run seed.sql to load the current products.

-- ---------- admins ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;   -- no policies: nobody can read it directly

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- products ----------
create table if not exists public.products (
  id          text primary key,                 -- short slug, e.g. blue-floral
  code        text,
  name        text not null,
  category    text not null,
  price       integer check (price is null or price >= 0),   -- rupees; null = "Ask for price"
  is_new      boolean not null default false,
  active      boolean not null default true,
  sort        integer not null default 0,
  colour      text,
  description text,
  details     jsonb not null default '[]',
  sizes       jsonb not null default '["S","M","L","XL","XXL"]',
  stock       jsonb not null default '{}',      -- {"S":10,"M":4}; a size that is missing is not tracked
  images      jsonb not null default '[]',
  image_labels jsonb not null default '[]',
  tones       jsonb not null default '["#B8AA96","#F7F3EC"]',
  size_guide  jsonb,
  created_at  timestamptz not null default now()
);
alter table public.products enable row level security;
create policy "products read"   on public.products for select using (active or public.is_admin());
create policy "products insert" on public.products for insert with check (public.is_admin());
create policy "products update" on public.products for update using (public.is_admin()) with check (public.is_admin());
create policy "products delete" on public.products for delete using (public.is_admin());

-- ---------- orders (created only by the server, never directly by the browser) ----------
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  order_no      text not null unique,
  user_id       uuid references auth.users(id) on delete set null,
  method        text not null check (method in ('whatsapp','online')),
  status        text not null default 'new'
                check (status in ('new','awaiting_payment','paid','packed','shipped','delivered','cancelled')),
  items         jsonb not null,                 -- [{id,name,code,size,qty,price}]
  subtotal      integer,
  shipping      integer not null default 0,
  total         integer,
  customer      jsonb not null default '{}',    -- {name,phone,address,email}
  razorpay_order_id   text,
  razorpay_payment_id text,
  tracking      text,
  note          text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders(user_id, created_at desc);
create index if not exists orders_rzp_idx  on public.orders(razorpay_order_id);
alter table public.orders enable row level security;
create policy "orders read own or admin" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "orders admin update"      on public.orders for update using (public.is_admin()) with check (public.is_admin());

-- ---------- saved cart / wishlist / details per customer ----------
create table if not exists public.user_data (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  cart       jsonb not null default '[]',
  wish       jsonb not null default '[]',
  profile    jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
create policy "user_data own" on public.user_data for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- stock + payment helpers ----------
create or replace function public.reduce_stock(p_id text, p_size text, p_qty int) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.products
     set stock = jsonb_set(stock, array[p_size], to_jsonb(greatest((stock->>p_size)::int - p_qty, 0)))
   where id = p_id and jsonb_exists(stock, p_size);
end $$;

-- marks an order paid exactly once and reduces stock; returns false if it was already paid/processed
create or replace function public.mark_order_paid(p_order uuid, p_payment text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare o public.orders; it jsonb;
begin
  update public.orders
     set status = 'paid', razorpay_payment_id = coalesce(p_payment, razorpay_payment_id), updated_at = now()
   where id = p_order and status in ('new','awaiting_payment')
   returning * into o;
  if not found then return false; end if;
  for it in select * from jsonb_array_elements(o.items) loop
    perform public.reduce_stock(it->>'id', it->>'size', (it->>'qty')::int);
  end loop;
  return true;
end $$;

-- button in the admin panel: "Mark paid and reduce stock"
create or replace function public.admin_mark_paid(p_order uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return public.mark_order_paid(p_order, null);
end $$;

revoke all on function public.reduce_stock(text,text,int)     from public, anon, authenticated;
revoke all on function public.mark_order_paid(uuid,text)      from public, anon, authenticated;
revoke all on function public.admin_mark_paid(uuid)           from public, anon;
grant execute on function public.reduce_stock(text,text,int)  to service_role;
grant execute on function public.mark_order_paid(uuid,text)   to service_role;
grant execute on function public.admin_mark_paid(uuid)        to authenticated;

-- ---------- product photo storage ----------
insert into storage.buckets (id, name, public) values ('products', 'products', true) on conflict (id) do nothing;
create policy "product images read"   on storage.objects for select using (bucket_id = 'products');
create policy "product images insert" on storage.objects for insert with check (bucket_id = 'products' and public.is_admin());
create policy "product images update" on storage.objects for update using (bucket_id = 'products' and public.is_admin());
create policy "product images delete" on storage.objects for delete using (bucket_id = 'products' and public.is_admin());

-- ---------- editable website content (hero, homepage texts, FAQ, policies, settings) ----------
create table if not exists public.site_content (
  key        text primary key,          -- settings, hero, home, pages, policy_shipping, policy_returns
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists "content read"   on public.site_content;
create policy "content read"   on public.site_content for select using (true);
create policy "content insert" on public.site_content for insert with check (public.is_admin());
create policy "content update" on public.site_content for update using (public.is_admin()) with check (public.is_admin());
create policy "content delete" on public.site_content for delete using (public.is_admin());
