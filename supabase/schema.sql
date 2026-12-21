-- =====================================================
-- কৃষি বাজার — Supabase ডাটাবেস স্কিমা
-- Supabase Dashboard > SQL Editor > New query তে পুরোটা পেস্ট করে Run দিন
-- =====================================================

-- ১) প্রোফাইল (প্রতিটি ইউজারের তথ্য: কৃষক / ক্রেতা / অ্যাডমিন)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role text not null default 'buyer' check (role in ('farmer','buyer','admin')),
  district text,
  upazila text,
  is_verified boolean not null default false,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- সাইন-আপ করলে নিজে নিজে প্রোফাইল তৈরি হবে (অ্যাডমিন হওয়ার সুযোগ নেই)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, role, district)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'ব্যবহারকারী'),
    new.raw_user_meta_data->>'phone',
    case when new.raw_user_meta_data->>'role' = 'farmer' then 'farmer' else 'buyer' end,
    new.raw_user_meta_data->>'district'
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- অ্যাডমিন কি না চেক করার ফাংশন
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- সাধারণ ইউজার নিজের role / verified / blocked বদলাতে পারবে না
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.role := old.role;
    new.is_verified := old.is_verified;
    new.is_blocked := old.is_blocked;
  end if;
  return new;
end $$;

drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ২) ফসলের বিজ্ঞাপন
create table if not exists public.crops (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  farmer_name text,
  name text not null,
  category text not null check (category in ('veg','fruit','rice','fish','meat','dairy','spice')),
  description text,
  quantity numeric not null check (quantity > 0),
  unit text not null default 'kg',
  price numeric not null check (price > 0),
  district text not null,
  upazila text,
  image_url text,
  status text not null default 'active' check (status in ('active','sold','hidden')),
  created_at timestamptz not null default now()
);
create index if not exists crops_district_idx on public.crops(district);
create index if not exists crops_category_idx on public.crops(category);

-- ৩) অর্ডার / ক্রয়ের অনুরোধ
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  crop_id uuid not null references public.crops(id) on delete cascade,
  crop_name text,
  farmer_id uuid,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  buyer_name text,
  quantity numeric not null check (quantity > 0),
  unit text,
  unit_price numeric not null check (unit_price > 0),   -- ক্রেতার প্রস্তাবিত দর
  total numeric,
  note text,
  delivery_mode text not null default 'pickup' check (delivery_mode in ('pickup','delivery')),
  status text not null default 'pending'
    check (status in ('pending','accepted','shipped','delivered','rejected','cancelled')),
  created_at timestamptz not null default now()
);

-- অর্ডার তৈরির সময় সার্ভারই মোট দাম ও কৃষকের আইডি বসাবে (ক্লায়েন্ট কারসাজি করতে পারবে না)
create or replace function public.fill_order_fields()
returns trigger language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select * into c from public.crops where id = new.crop_id and status = 'active';
  if not found then raise exception 'ফসলটি আর পাওয়া যাচ্ছে না'; end if;
  new.farmer_id := c.farmer_id;
  new.crop_name := c.name;
  new.unit := c.unit;
  new.total := new.quantity * new.unit_price;
  select full_name into new.buyer_name from public.profiles where id = new.buyer_id;
  return new;
end $$;

drop trigger if exists fill_order on public.orders;
create trigger fill_order before insert on public.orders
  for each row execute function public.fill_order_fields();

-- ৪) বাজারদর (অ্যাডমিন আপডেট করবেন, সবাই দেখবে)
create table if not exists public.market_prices (
  id uuid primary key default gen_random_uuid(),
  crop_name text not null,
  district text not null,
  price numeric not null,
  unit text not null default 'kg',
  updated_at timestamptz not null default now()
);

-- =====================================================
-- Row Level Security (কে কী দেখতে/করতে পারবে)
-- =====================================================
alter table public.profiles enable row level security;
alter table public.crops enable row level security;
alter table public.orders enable row level security;
alter table public.market_prices enable row level security;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select using (
  auth.uid() = id
  or public.is_admin()
  or (role = 'farmer' and auth.uid() is not null)         -- লগইন করা ক্রেতা কৃষকের যোগাযোগ দেখবে
  or exists (select 1 from public.orders o where o.buyer_id = profiles.id and o.farmer_id = auth.uid())
);
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update
  using (auth.uid() = id or public.is_admin());

-- crops
drop policy if exists "crops_select" on public.crops;
create policy "crops_select" on public.crops for select using (
  status = 'active' or farmer_id = auth.uid() or public.is_admin()
);
drop policy if exists "crops_insert" on public.crops;
create policy "crops_insert" on public.crops for insert to authenticated with check (
  farmer_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'farmer' and not p.is_blocked)
);
drop policy if exists "crops_update" on public.crops;
create policy "crops_update" on public.crops for update using (farmer_id = auth.uid() or public.is_admin());
drop policy if exists "crops_delete" on public.crops;
create policy "crops_delete" on public.crops for delete using (farmer_id = auth.uid() or public.is_admin());

-- orders
drop policy if exists "orders_select" on public.orders;
create policy "orders_select" on public.orders for select using (
  buyer_id = auth.uid() or farmer_id = auth.uid() or public.is_admin()
);
drop policy if exists "orders_insert" on public.orders;
create policy "orders_insert" on public.orders for insert to authenticated with check (
  buyer_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and not p.is_blocked)
);
drop policy if exists "orders_update" on public.orders;
create policy "orders_update" on public.orders for update using (
  buyer_id = auth.uid() or farmer_id = auth.uid() or public.is_admin()
);

-- market_prices
drop policy if exists "prices_select" on public.market_prices;
create policy "prices_select" on public.market_prices for select using (true);
drop policy if exists "prices_admin" on public.market_prices;
create policy "prices_admin" on public.market_prices for all
  using (public.is_admin()) with check (public.is_admin());

-- =====================================================
-- ছবি রাখার Storage bucket
-- =====================================================
insert into storage.buckets (id, name, public) values ('crop-images', 'crop-images', true)
on conflict (id) do nothing;

drop policy if exists "img_read" on storage.objects;
create policy "img_read" on storage.objects for select using (bucket_id = 'crop-images');
drop policy if exists "img_upload" on storage.objects;
create policy "img_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'crop-images' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "img_delete" on storage.objects;
create policy "img_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'crop-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- =====================================================
-- নমুনা বাজারদর (পরে অ্যাডমিন প্যানেল থেকে বদলাবেন)
-- =====================================================
insert into public.market_prices (crop_name, district, price, unit) values
 ('আলু','ঢাকা',34,'kg'), ('টমেটো','ঢাকা',52,'kg'), ('বেগুন','ঢাকা',44,'kg'),
 ('মিনিকেট চাল','ঢাকা',2800,'mon'), ('কাঁচা মরিচ','ঢাকা',95,'kg'),
 ('রুই মাছ','ঢাকা',290,'kg'), ('দেশি ডিম','ঢাকা',440,'dozen'), ('আম','রাজশাহী',105,'kg');

-- =====================================================
-- নিজেকে অ্যাডমিন বানাতে: আগে সাইটে একটি অ্যাকাউন্ট খুলুন, তারপর চালান:
-- update public.profiles set role='admin' where id = (select id from auth.users where email='আপনার@email.com');
-- =====================================================

-- =====================================================
-- v2: মাংস ক্যাটাগরি, কৃষক যাচাই ব্যাজ, বিকাশ/নগদ পেমেন্ট
-- (পুরনো ডাটাবেসেও নিরাপদে চালানো যায়)
-- =====================================================
alter table public.crops drop constraint if exists crops_category_check;
alter table public.crops add constraint crops_category_check
  check (category in ('veg','fruit','rice','fish','meat','dairy','spice'));

-- কৃষকের পেমেন্ট নম্বর (বিকাশ/নগদ পার্সোনাল বা মার্চেন্ট)
alter table public.profiles add column if not exists bkash_number text;
alter table public.profiles add column if not exists nagad_number text;

-- বিজ্ঞাপনে কৃষকের যাচাই-ব্যাজ
alter table public.crops add column if not exists farmer_verified boolean not null default false;

create or replace function public.fill_crop_farmer()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select full_name, is_verified into new.farmer_name, new.farmer_verified
  from public.profiles where id = new.farmer_id;
  return new;
end $$;
drop trigger if exists fill_crop on public.crops;
create trigger fill_crop before insert on public.crops
  for each row execute function public.fill_crop_farmer();

create or replace function public.sync_crop_verified()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_verified is distinct from old.is_verified then
    update public.crops set farmer_verified = new.is_verified where farmer_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists sync_verified on public.profiles;
create trigger sync_verified after update on public.profiles
  for each row execute function public.sync_crop_verified();

-- অর্ডারে পেমেন্টের তথ্য
alter table public.orders add column if not exists payment_method text not null default 'cod';
alter table public.orders add column if not exists payment_status text not null default 'unpaid';
alter table public.orders add column if not exists payment_trx text;
alter table public.orders add column if not exists payment_sender text;
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('cod','bkash','nagad'));
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check check (payment_status in ('unpaid','submitted','paid'));

-- আপডেটের নিরাপত্তা: ক্রেতা নিজে "paid" করতে পারবে না, কৃষক দাম বদলাতে পারবে না
create or replace function public.guard_order_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  -- দাম/পরিমাণ কেউ বদলাতে পারবে না
  new.quantity := old.quantity; new.unit_price := old.unit_price; new.total := old.total;
  new.farmer_id := old.farmer_id; new.buyer_id := old.buyer_id; new.crop_id := old.crop_id;
  new.payment_method := old.payment_method;
  if auth.uid() = old.buyer_id then
    if new.status is distinct from old.status and not (new.status = 'cancelled' and old.status = 'pending') then
      new.status := old.status;
    end if;
    if old.payment_status = 'paid' or new.payment_status = 'paid' then
      new.payment_status := old.payment_status; new.payment_trx := old.payment_trx; new.payment_sender := old.payment_sender;
    elsif old.payment_method = 'cod' then
      new.payment_status := old.payment_status; new.payment_trx := old.payment_trx; new.payment_sender := old.payment_sender;
    end if;
  elsif auth.uid() = old.farmer_id then
    new.payment_trx := old.payment_trx; new.payment_sender := old.payment_sender;
    if new.payment_status = 'submitted' then new.payment_status := old.payment_status; end if;
    if new.status = 'cancelled' then new.status := old.status; end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_order on public.orders;
create trigger guard_order before update on public.orders
  for each row execute function public.guard_order_update();

-- =====================================================
-- v3: কৃষকের প্রোফাইল ছবি (সক্রিয় কৃষক সেকশনে দেখায়)
-- =====================================================
alter table public.profiles add column if not exists avatar_url text;
alter table public.crops add column if not exists farmer_avatar text;

create or replace function public.fill_crop_farmer()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select full_name, is_verified, avatar_url into new.farmer_name, new.farmer_verified, new.farmer_avatar
  from public.profiles where id = new.farmer_id;
  return new;
end $$;

create or replace function public.sync_crop_verified()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_verified is distinct from old.is_verified or new.avatar_url is distinct from old.avatar_url then
    update public.crops set farmer_verified = new.is_verified, farmer_avatar = new.avatar_url where farmer_id = new.id;
  end if;
  return new;
end $$;

-- =====================================================
-- v4: কৃষকের পরিচিতি (প্রোফাইল পেজে দেখায়)
-- =====================================================
alter table public.profiles add column if not exists bio text;
