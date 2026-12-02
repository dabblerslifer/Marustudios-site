-- Maru Studio investor portal schema.
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- Every table has row-level security: investors only ever see their own
-- records and the offerings, documents and updates they are cleared for.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('investor', 'admin');
create type public.investor_status as enum ('pending', 'approved', 'declined');
-- draft: admin only. coming_soon: approved investors can review, no subscriptions.
-- open: subscriptions accepted. closed / funded: read-only.
create type public.offering_status as enum ('draft', 'coming_soon', 'open', 'closed', 'funded');
-- approved: any approved investor. investors: only people with a signed or funded position.
create type public.doc_access as enum ('approved', 'investors');
create type public.subscription_status as enum ('started', 'signed', 'funded', 'cancelled');
create type public.update_audience as enum ('investors', 'approved');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  role public.user_role not null default 'investor',
  status public.investor_status not null default 'pending',
  approved_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now()
);

create table public.questionnaires (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  answers jsonb not null,
  accredited boolean not null default false,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.offerings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  kind text not null default 'Feature film',
  logline text,
  description text,
  status public.offering_status not null default 'draft',
  target_raise numeric(14, 2),
  min_investment numeric(14, 2) not null default 500,
  budget numeric(14, 2),
  poster_url text,
  docusign_url text,
  director text,
  production_company text default 'SOMA Studios',
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid references public.offerings (id) on delete cascade, -- null = company-wide
  folder text not null default 'General',
  name text not null,
  storage_path text not null unique,
  access public.doc_access not null default 'approved',
  size_bytes bigint,
  mime_type text,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.document_views (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.documents (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  viewed_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  offering_id uuid not null references public.offerings (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  tier text,
  status public.subscription_status not null default 'started',
  envelope_id text,
  signed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  offering_id uuid not null references public.offerings (id) on delete restrict,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  amount numeric(14, 2) not null check (amount > 0),
  tier text,
  share_pct numeric(9, 6),
  funded_on date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table public.distributions (
  id uuid primary key default gen_random_uuid(),
  investment_id uuid not null references public.investments (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  kind text not null default 'Return of capital',
  paid_on date not null default current_date,
  memo text,
  created_at timestamptz not null default now()
);

create table public.updates (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid references public.offerings (id) on delete cascade, -- null = company-wide
  title text not null,
  body text not null,
  file_path text,
  file_name text,
  audience public.update_audience not null default 'investors',
  published_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null
);

create index on public.documents (offering_id);
create index on public.subscriptions (user_id);
create index on public.subscriptions (offering_id);
create index on public.investments (user_id);
create index on public.investments (offering_id);
create index on public.distributions (investment_id);
create index on public.updates (offering_id, published_at desc);
create index on public.document_views (document_id);

-- ---------------------------------------------------------------------------
-- Helpers (security definer so policies can call them without recursion)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (status = 'approved' or role = 'admin')
  );
$$;

-- True when the current user has a signed or funded position in the offering.
create or replace function public.holds(off uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.investments where user_id = auth.uid() and offering_id = off)
      or exists (select 1 from public.subscriptions
                 where user_id = auth.uid() and offering_id = off and status in ('signed', 'funded'));
$$;

create or replace function public.offering_visible(off uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.offerings where id = off and status <> 'draft');
$$;

-- New sign-ups get a pending investor profile.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Investors may edit their name and phone, never their role or approval.
-- (Server-side code using the service key, and the SQL editor, have no
-- auth.uid() and are allowed through.)
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.approved_at is distinct from old.approved_at
       or new.admin_note is distinct from old.admin_note
       or new.email is distinct from old.email then
      raise exception 'Only an administrator can change this field';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger offerings_touch before update on public.offerings
  for each row execute function public.touch_updated_at();
create trigger questionnaires_touch before update on public.questionnaires
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.questionnaires enable row level security;
alter table public.offerings enable row level security;
alter table public.documents enable row level security;
alter table public.document_views enable row level security;
alter table public.subscriptions enable row level security;
alter table public.investments enable row level security;
alter table public.distributions enable row level security;
alter table public.updates enable row level security;

-- profiles
create policy "own profile or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "edit own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy "admin manages profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- questionnaires
create policy "own questionnaire or admin" on public.questionnaires
  for select using (user_id = auth.uid() or public.is_admin());
create policy "submit own questionnaire" on public.questionnaires
  for insert with check (user_id = auth.uid());
create policy "edit own questionnaire" on public.questionnaires
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- offerings
create policy "approved investors see live offerings" on public.offerings
  for select using (public.is_admin() or (public.is_approved() and status <> 'draft'));
create policy "admin manages offerings" on public.offerings
  for all using (public.is_admin()) with check (public.is_admin());

-- documents
create policy "data room access" on public.documents
  for select using (
    public.is_admin()
    or (
      public.is_approved()
      and (offering_id is null or public.offering_visible(offering_id))
      and (access = 'approved' or (offering_id is not null and public.holds(offering_id)))
    )
  );
create policy "admin manages documents" on public.documents
  for all using (public.is_admin()) with check (public.is_admin());

-- document views (audit log)
create policy "log own views" on public.document_views
  for insert with check (user_id = auth.uid());
create policy "admin reads views" on public.document_views
  for select using (public.is_admin());

-- subscriptions
create policy "own subscriptions or admin" on public.subscriptions
  for select using (user_id = auth.uid() or public.is_admin());
create policy "start a subscription" on public.subscriptions
  for insert with check (
    user_id = auth.uid()
    and status = 'started'
    and envelope_id is null
    and signed_at is null
    and public.is_approved()
    and exists (
      select 1 from public.offerings o
      where o.id = offering_id and o.status = 'open' and amount >= o.min_investment
    )
  );
create policy "admin manages subscriptions" on public.subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- investments
create policy "own investments or admin" on public.investments
  for select using (user_id = auth.uid() or public.is_admin());
create policy "admin manages investments" on public.investments
  for all using (public.is_admin()) with check (public.is_admin());

-- distributions
create policy "own distributions or admin" on public.distributions
  for select using (
    public.is_admin()
    or exists (select 1 from public.investments i where i.id = investment_id and i.user_id = auth.uid())
  );
create policy "admin manages distributions" on public.distributions
  for all using (public.is_admin()) with check (public.is_admin());

-- updates
create policy "investor updates" on public.updates
  for select using (
    public.is_admin()
    or (
      public.is_approved()
      and (
        offering_id is null
        or (public.offering_visible(offering_id)
            and (audience = 'approved' or public.holds(offering_id)))
      )
    )
  );
create policy "admin manages updates" on public.updates
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Privileges. Newer Supabase projects don't open tables to the API by default.
-- Signed-in users reach tables only through the policies above; anonymous
-- visitors get nothing. Policy helpers aren't callable as public API functions.
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
revoke all on all tables in schema public from anon;
revoke execute on function public.is_admin(), public.is_approved(), public.holds(uuid), public.offering_visible(uuid),
  public.handle_new_user(), public.guard_profile_update() from public, anon;
grant execute on function public.is_admin(), public.is_approved(), public.holds(uuid), public.offering_visible(uuid)
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Storage
-- dataroom: private. Files are only handed out as 60-second signed links by
--           the portal server after the documents policy above says yes.
-- media:    public (posters and images shown on offering pages).
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('dataroom', 'dataroom', false), ('media', 'media', true)
on conflict (id) do nothing;
