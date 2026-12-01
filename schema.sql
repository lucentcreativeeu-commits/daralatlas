-- ============================================
-- LUCENT ESTATE — Supabase Schema
-- Run this in your Supabase SQL editor
-- ============================================

-- Properties table
create table if not exists properties (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  type        text not null check (type in ('Houses','Townhomes','Apartments','Land','Commercial','Multi-family','Condos')),
  intent      text not null check (intent in ('Buy','Rent')),
  status      text not null default 'active' check (status in ('active','pending','sold','archived')),
  title       text,
  address     text not null,
  city        text,
  country     text default 'Italy',
  price       numeric not null,
  beds        integer,
  baths       integer,
  area        numeric,
  floors      integer default 1,
  year_built  integer,
  lot_size    numeric,
  description text,
  features    text[],           -- e.g. ['Lake view','Mountain view','Pool']
  images      text[],           -- Cloudinary URLs
  agent_name  text,
  agent_email text,
  agency      text,
  views       integer default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- Inquiries / leads table
create table if not exists inquiries (
  id            uuid primary key default gen_random_uuid(),
  property_id   uuid references properties(id) on delete set null,
  property_slug text,
  first_name    text not null,
  last_name     text,
  email         text not null,
  phone         text,
  interest      text default 'Buying',
  message       text,
  status        text default 'new' check (status in ('new','contacted','tour_scheduled','offer_made','closed','lost')),
  score         integer default 50,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger trg_properties_updated before update on properties
  for each row execute function update_updated_at();

create trigger trg_inquiries_updated before update on inquiries
  for each row execute function update_updated_at();

-- Increment views
create or replace function increment_views(property_slug text)
returns void language sql as $$
  update properties set views = views + 1 where slug = property_slug;
$$;

-- RLS: Public can read active properties + insert inquiries; admin uses service key (bypasses RLS)
alter table properties enable row level security;
alter table inquiries enable row level security;

create policy "public read active properties" on properties
  for select using (status = 'active' or status = 'pending');

create policy "public insert inquiry" on inquiries
  for insert with check (true);

-- ============================================
-- SEED DATA (optional — remove before prod)
-- ============================================
insert into properties (slug, type, intent, status, title, address, city, price, beds, baths, area, floors, description, features, images, agency) values
(
  'benevento-eco-villa',
  'Houses', 'Buy', 'active',
  'Panoramic Eco Villa',
  'Via San Nicola 12, Benevento',
  'Benevento',
  1528000, 4, 5, 233, 2,
  'Spacious eco-friendly residence in a picturesque setting. Quality construction with concrete walls ensuring durability. Lake and mountain views with generous outdoor space.',
  ARRAY['Lake view','Mountain view','Eco-certified','Parking'],
  ARRAY['https://images.unsplash.com/photo-1600585154340-be6191da110e?auto=format&fit=crop&q=80&w=1200','https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&q=80&w=800'],
  'Floors'
),
(
  'rome-modern-townhome',
  'Townhomes', 'Buy', 'active',
  'Contemporary Roman Townhome',
  'Via del Corso 88, Rome',
  'Rome',
  962000, 3, 2, 150, 3,
  'Modern townhome in a prime Roman neighborhood. Open floor plan with premium finishes throughout. Close to historic landmarks and excellent transport links.',
  ARRAY['City view','Terrace','Parking','Storage'],
  ARRAY['https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&q=80&w=1200','https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&q=80&w=800'],
  'Floors'
),
(
  'milan-fashion-district-apt',
  'Apartments', 'Rent', 'active',
  'Fashion District Loft',
  'Corso Como 5, Milan',
  'Milan',
  396500, 2, 2, 125, 1,
  'Contemporary apartment in Milan''s fashion district. High ceilings, exposed concrete and floor-to-ceiling windows. Doorman building with rooftop terrace.',
  ARRAY['City view','Rooftop terrace','Doorman','Gym'],
  ARRAY['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=1200','https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&q=80&w=800'],
  'Nova Real'
),
(
  'florence-tuscan-villa',
  'Houses', 'Buy', 'active',
  'Tuscan Stone Villa',
  'Via di Fiesole 24, Florence',
  'Florence',
  250000, 3, 2, 189, 2,
  'Charming Tuscan villa on the outskirts of Florence with olive grove. Original stone features preserved throughout. Ideal as a primary residence or vacation home.',
  ARRAY['Garden','Olive grove','Mountain view','Wine cellar'],
  ARRAY['https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&q=80&w=1200','https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=800'],
  'Tuscany Homes'
),
(
  'venice-canal-house',
  'Houses', 'Buy', 'pending',
  'Canal-side Historic Palazzo',
  'Dorsoduro 1450, Venice',
  'Venice',
  450000, 4, 3, 250, 3,
  'Exceptional canal-side property in historic Venice. Boat garage included. Recently renovated with modern Italian design while preserving original architectural features.',
  ARRAY['Canal view','Boat garage','Historic building','Renovated'],
  ARRAY['https://images.unsplash.com/photo-1523217582562-09d05506acba?auto=format&fit=crop&q=80&w=1200','https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=800'],
  'Adriatic Realty'
),
(
  'turin-design-district',
  'Commercial', 'Buy', 'active',
  'Mixed-Use Design District',
  'Via Nizza 150, Turin',
  'Turin',
  600000, 5, 3, 260, 4,
  'Contemporary mixed-use property in Turin''s emerging design district. Ground floor commercial space with residential floors above. Ideal investment opportunity.',
  ARRAY['Investment property','Commercial ground floor','City center','Parking'],
  ARRAY['https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&q=80&w=1200','https://images.unsplash.com/photo-1600607687644-c7171b42498b?auto=format&fit=crop&q=80&w=800'],
  'Floors'
);
