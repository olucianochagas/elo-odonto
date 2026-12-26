-- Elô Odonto — Smart Scheduling (chairs & appointments) and Financial + Treatment Plans
-- Strict multi-tenant isolation with organization_id + RLS on every exposed table.

-- ---------------------------------------------------------------------------
-- Organization dental chairs (operatory rooms per unit)
-- ---------------------------------------------------------------------------
create table if not exists public.organization_chairs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  unit_id uuid references public.organization_units(id) on delete set null,
  name text not null check (char_length(trim(name)) >= 2),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_organization_chairs_org
  on public.organization_chairs (organization_id, is_active);

create trigger trg_organization_chairs_updated_at
  before update on public.organization_chairs
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Appointments (multi-chair, multi-dentist scheduling)
-- ---------------------------------------------------------------------------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  unit_id uuid references public.organization_units(id) on delete set null,
  chair_id uuid references public.organization_chairs(id) on delete set null,
  patient_id uuid not null references public.patients(id) on delete restrict,
  dentist_id uuid not null references public.profiles(id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'scheduled' check (
    status in (
      'scheduled', 'confirmed', 'checked_in', 'in_progress',
      'completed', 'cancelled', 'no_show'
    )
  ),
  appointment_type text not null default 'evaluation' check (
    appointment_type in (
      'evaluation', 'cleaning', 'restoration', 'endodontics',
      'surgery', 'orthodontics', 'prosthesis', 'follow_up', 'emergency'
    )
  ),
  notes text,
  reminder_sent_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_appointments_time_range check (ends_at > starts_at)
);

create index if not exists idx_appointments_org_starts
  on public.appointments (organization_id, starts_at desc);

create index if not exists idx_appointments_org_dentist_time
  on public.appointments (organization_id, dentist_id, starts_at)
  where status not in ('cancelled', 'no_show');

create index if not exists idx_appointments_org_chair_time
  on public.appointments (organization_id, chair_id, starts_at)
  where status not in ('cancelled', 'no_show') and chair_id is not null;

create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Treatment plans (budgets / care plans linked to patient)
-- ---------------------------------------------------------------------------
create table if not exists public.treatment_plans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  patient_id uuid not null references public.patients(id) on delete restrict,
  dentist_id uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(trim(title)) >= 3),
  status text not null default 'draft' check (
    status in ('draft', 'presented', 'approved', 'in_progress', 'completed', 'cancelled')
  ),
  total_cents bigint not null default 0 check (total_cents >= 0),
  discount_cents bigint not null default 0 check (discount_cents >= 0),
  approved_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_treatment_plans_org_patient
  on public.treatment_plans (organization_id, patient_id, created_at desc);

create trigger trg_treatment_plans_updated_at
  before update on public.treatment_plans
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Treatment plan items (procedures mapped to optional FDI tooth & surface)
-- ---------------------------------------------------------------------------
create table if not exists public.treatment_plan_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  treatment_plan_id uuid not null references public.treatment_plans(id) on delete cascade,
  procedure_name text not null check (char_length(trim(procedure_name)) >= 2),
  tooth_fdi smallint check (
    tooth_fdi is null or (
      tooth_fdi between 11 and 18 or
      tooth_fdi between 21 and 28 or
      tooth_fdi between 31 and 38 or
      tooth_fdi between 41 and 48 or
      tooth_fdi between 51 and 55 or
      tooth_fdi between 61 and 65 or
      tooth_fdi between 71 and 75 or
      tooth_fdi between 81 and 85
    )
  ),
  surface text check (surface is null or surface in ('whole', 'M', 'D', 'V', 'L', 'P', 'O', 'I')),
  quantity integer not null default 1 check (quantity > 0),
  unit_price_cents bigint not null check (unit_price_cents >= 0),
  status text not null default 'pending' check (
    status in ('pending', 'in_progress', 'completed', 'cancelled')
  ),
  created_at timestamptz not null default now()
);

create index if not exists idx_treatment_plan_items_org_plan
  on public.treatment_plan_items (organization_id, treatment_plan_id);

-- ---------------------------------------------------------------------------
-- Financial transactions (accounts receivable / payable)
-- ---------------------------------------------------------------------------
create table if not exists public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  unit_id uuid references public.organization_units(id) on delete set null,
  patient_id uuid references public.patients(id) on delete set null,
  treatment_plan_id uuid references public.treatment_plans(id) on delete set null,
  type text not null check (type in ('income', 'expense')),
  category text not null check (char_length(trim(category)) >= 2),
  description text not null check (char_length(trim(description)) >= 3),
  amount_cents bigint not null check (amount_cents > 0),
  due_date date not null,
  paid_at timestamptz,
  payment_method text check (
    payment_method is null or payment_method in (
      'pix', 'credit_card', 'debit_card', 'cash', 'bank_transfer', 'boleto', 'insurance'
    )
  ),
  status text not null default 'pending' check (
    status in ('pending', 'paid', 'overdue', 'cancelled')
  ),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_financial_transactions_org_due
  on public.financial_transactions (organization_id, due_date desc, status);

create trigger trg_financial_transactions_updated_at
  before update on public.financial_transactions
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security (100% of exposed tables)
-- ---------------------------------------------------------------------------
alter table public.organization_chairs enable row level security;
alter table public.appointments enable row level security;
alter table public.treatment_plans enable row level security;
alter table public.treatment_plan_items enable row level security;
alter table public.financial_transactions enable row level security;

-- organization_chairs
create policy "Org members can view chairs"
  on public.organization_chairs for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Owners and admins can manage chairs"
  on public.organization_chairs for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin']));

create policy "Owners and admins can update chairs"
  on public.organization_chairs for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin']))
  with check (private.has_org_role(organization_id, array['owner', 'admin']));

-- appointments
create policy "Org members can view appointments"
  on public.appointments for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Org staff can create appointments"
  on public.appointments for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist', 'receptionist']));

create policy "Org staff can update appointments"
  on public.appointments for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin', 'dentist', 'receptionist']))
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist', 'receptionist']));

-- treatment_plans
create policy "Org members can view treatment plans"
  on public.treatment_plans for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Dentists and admins can create treatment plans"
  on public.treatment_plans for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']));

create policy "Dentists and admins can update treatment plans"
  on public.treatment_plans for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']))
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']));

-- treatment_plan_items
create policy "Org members can view treatment plan items"
  on public.treatment_plan_items for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Dentists and admins can create treatment plan items"
  on public.treatment_plan_items for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']));

create policy "Dentists and admins can update treatment plan items"
  on public.treatment_plan_items for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']))
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']));

-- financial_transactions
create policy "Authorized staff can view financial transactions"
  on public.financial_transactions for select
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin', 'receptionist']));

create policy "Authorized staff can create financial transactions"
  on public.financial_transactions for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'receptionist']));

create policy "Authorized staff can update financial transactions"
  on public.financial_transactions for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin', 'receptionist']))
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'receptionist']));
