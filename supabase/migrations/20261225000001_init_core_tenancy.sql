-- Elô Odonto — Core multi-tenant schema, profiles, memberships, invitations, and RLS
-- Convention: shared database/schema with strict organization_id isolation.

create extension if not exists "pgcrypto";

-- Private schema for internal RLS helper functions (not exposed via Data API)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Utility trigger function to keep updated_at current
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Organizations (tenants)
-- ---------------------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  cnpj text,
  phone text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_organizations_updated_at
  before update on public.organizations
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Organization units (multi-branch support)
-- ---------------------------------------------------------------------------
create table if not exists public.organization_units (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null check (char_length(trim(name)) >= 2),
  code text,
  address jsonb not null default '{}'::jsonb,
  is_primary boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_organization_units_org
  on public.organization_units (organization_id, is_active);

create trigger trg_organization_units_updated_at
  before update on public.organization_units
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- User profiles (mirrors auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null,
  phone text,
  cro_number text,
  cro_uf char(2) check (
    cro_uf is null or cro_uf in (
      'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
      'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'
    )
  ),
  specialty text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Auto-create profile row when a new auth user signs up
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, cro_number, cro_uf)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'cro_number'), ''),
    nullif(upper(trim(new.raw_user_meta_data ->> 'cro_uf')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Organization memberships (RBAC — source of truth for authorization)
-- ---------------------------------------------------------------------------
create table if not exists public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  role text not null check (role in ('owner', 'admin', 'dentist', 'receptionist', 'assistant')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index if not exists idx_memberships_org_role
  on public.organization_memberships (organization_id, role, status);

create index if not exists idx_memberships_user_org
  on public.organization_memberships (user_id, organization_id)
  where status = 'active';

create trigger trg_memberships_updated_at
  before update on public.organization_memberships
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Organization invitations (sent via Resend)
-- ---------------------------------------------------------------------------
create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  email text not null,
  role text not null check (role in ('owner', 'admin', 'dentist', 'receptionist', 'assistant')),
  token_hash text not null unique,
  invited_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_invitations_org_email
  on public.organization_invitations (organization_id, lower(email))
  where accepted_at is null;

-- ---------------------------------------------------------------------------
-- RLS helper functions in private schema (never trust user_metadata)
-- ---------------------------------------------------------------------------
create or replace function private.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships m
    where m.organization_id = target_org_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create or replace function private.has_org_role(
  target_org_id uuid,
  allowed_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships m
    where m.organization_id = target_org_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = any (allowed_roles)
  );
$$;

revoke all on function private.is_org_member(uuid) from public;
revoke all on function private.has_org_role(uuid, text[]) from public;
grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.has_org_role(uuid, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Atomic onboarding RPC: creates org + primary unit + owner membership
-- ---------------------------------------------------------------------------
create or replace function public.create_organization_with_owner(
  org_name text,
  org_slug text,
  unit_name text default 'Unidade Principal'
)
returns public.organizations
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  created_org public.organizations;
begin
  if caller_id is null then
    raise exception 'Usuário não autenticado.' using errcode = '42501';
  end if;

  if char_length(trim(org_name)) < 2 then
    raise exception 'Nome da clínica inválido.' using errcode = '22023';
  end if;

  if org_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Identificador (slug) da clínica inválido.' using errcode = '22023';
  end if;

  insert into public.organizations (name, slug)
  values (trim(org_name), lower(trim(org_slug)))
  returning * into created_org;

  insert into public.organization_units (organization_id, name, is_primary, is_active)
  values (created_org.id, coalesce(nullif(trim(unit_name), ''), 'Unidade Principal'), true, true);

  insert into public.organization_memberships (organization_id, user_id, role, status)
  values (created_org.id, caller_id, 'owner', 'active');

  return created_org;
end;
$$;

revoke all on function public.create_organization_with_owner(text, text, text) from public;
grant execute on function public.create_organization_with_owner(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Enable Row Level Security on every exposed table
-- ---------------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.organization_units enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.organization_invitations enable row level security;

-- organizations policies
create policy "Members can view their organizations"
  on public.organizations for select
  to authenticated
  using (private.is_org_member(id));

create policy "Owners and admins can update their organization"
  on public.organizations for update
  to authenticated
  using (private.has_org_role(id, array['owner', 'admin']))
  with check (private.has_org_role(id, array['owner', 'admin']));

-- organization_units policies
create policy "Members can view organization units"
  on public.organization_units for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Owners and admins can create organization units"
  on public.organization_units for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin']));

create policy "Owners and admins can update organization units"
  on public.organization_units for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin']))
  with check (private.has_org_role(organization_id, array['owner', 'admin']));

-- profiles policies
create policy "Users can view their own profile or teammates"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1
      from public.organization_memberships mine
      join public.organization_memberships theirs
        on theirs.organization_id = mine.organization_id
      where mine.user_id = (select auth.uid())
        and mine.status = 'active'
        and theirs.user_id = profiles.id
    )
  );

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- organization_memberships policies
create policy "Members can view memberships in their organizations"
  on public.organization_memberships for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Owners and admins can manage memberships"
  on public.organization_memberships for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin']))
  with check (private.has_org_role(organization_id, array['owner', 'admin']));

create policy "Owners and admins can insert memberships"
  on public.organization_memberships for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin']));

-- organization_invitations policies
create policy "Owners and admins can view invitations"
  on public.organization_invitations for select
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin']));

create policy "Owners and admins can create invitations"
  on public.organization_invitations for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin']));

create policy "Owners and admins can update invitations"
  on public.organization_invitations for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin']))
  with check (private.has_org_role(organization_id, array['owner', 'admin']));
