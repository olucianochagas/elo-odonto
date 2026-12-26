-- Elô Odonto — Patients, LGPD consents, anamnesis, FDI odontogram,
-- immutable clinical evolutions + addenda, and audit trail.

-- ---------------------------------------------------------------------------
-- Patients (no hard-delete; use archived_at for retention compliance)
-- ---------------------------------------------------------------------------
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  primary_unit_id uuid references public.organization_units(id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  cpf char(11) check (cpf is null or cpf ~ '^[0-9]{11}$'),
  birth_date date,
  sex text check (sex is null or sex in ('female', 'male', 'other', 'undisclosed')),
  phone text,
  email text,
  address jsonb not null default '{}'::jsonb,
  emergency_contact jsonb not null default '{}'::jsonb,
  archived_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_patients_org_cpf_unique
  on public.patients (organization_id, cpf)
  where cpf is not null;

create index if not exists idx_patients_org_name
  on public.patients (organization_id, lower(full_name))
  where archived_at is null;

create trigger trg_patients_updated_at
  before update on public.patients
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- LGPD patient consents
-- ---------------------------------------------------------------------------
create table if not exists public.patient_consents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  patient_id uuid not null references public.patients(id) on delete restrict,
  consent_type text not null check (
    consent_type in ('data_processing', 'clinical_treatment', 'imaging_use', 'communications')
  ),
  version text not null,
  granted boolean not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  collected_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_patient_consents_org_patient
  on public.patient_consents (organization_id, patient_id, granted_at desc);

-- ---------------------------------------------------------------------------
-- Anamnesis records (append-only clinical snapshots)
-- ---------------------------------------------------------------------------
create table if not exists public.anamnesis_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  patient_id uuid not null references public.patients(id) on delete restrict,
  allergies jsonb not null default '[]'::jsonb,
  comorbidities jsonb not null default '[]'::jsonb,
  medications jsonb not null default '[]'::jsonb,
  clinical_alerts text[] not null default '{}'::text[],
  questionnaire jsonb not null default '{}'::jsonb,
  recorded_by uuid references public.profiles(id) on delete set null,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_anamnesis_org_patient
  on public.anamnesis_records (organization_id, patient_id, recorded_at desc);

-- ---------------------------------------------------------------------------
-- Odontogram entries (FDI standard: permanent 11-48, deciduous 51-85)
-- ---------------------------------------------------------------------------
create table if not exists public.odontogram_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  patient_id uuid not null references public.patients(id) on delete restrict,
  tooth_fdi smallint not null,
  dentition text not null check (dentition in ('permanent', 'deciduous')),
  surface text not null check (surface in ('whole', 'M', 'D', 'V', 'L', 'P', 'O', 'I')),
  condition text not null check (
    condition in (
      'healthy', 'caries', 'restoration', 'missing', 'implant',
      'endodontics', 'prosthesis', 'fracture', 'extraction_indicated', 'sealant'
    )
  ),
  status text not null default 'existing' check (status in ('existing', 'planned', 'completed')),
  notes text,
  recorded_by uuid references public.profiles(id) on delete set null,
  recorded_at timestamptz not null default now(),
  superseded_at timestamptz,
  constraint chk_odontogram_fdi_range check (
    (dentition = 'permanent' and (
      tooth_fdi between 11 and 18 or
      tooth_fdi between 21 and 28 or
      tooth_fdi between 31 and 38 or
      tooth_fdi between 41 and 48
    ))
    or
    (dentition = 'deciduous' and (
      tooth_fdi between 51 and 55 or
      tooth_fdi between 61 and 65 or
      tooth_fdi between 71 and 75 or
      tooth_fdi between 81 and 85
    ))
  )
);

create index if not exists idx_odontogram_org_patient_tooth
  on public.odontogram_entries (organization_id, patient_id, tooth_fdi, recorded_at desc);

-- ---------------------------------------------------------------------------
-- Clinical evolutions (immutable once status = 'finalized')
-- ---------------------------------------------------------------------------
create table if not exists public.clinical_evolutions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  unit_id uuid references public.organization_units(id) on delete set null,
  patient_id uuid not null references public.patients(id) on delete restrict,
  dentist_id uuid not null references public.profiles(id) on delete restrict,
  dentist_cro_snapshot text,
  procedure_summary text not null check (char_length(trim(procedure_summary)) >= 3),
  clinical_notes text not null check (char_length(trim(clinical_notes)) >= 5),
  tooth_references smallint[] not null default '{}'::smallint[],
  status text not null default 'draft' check (status in ('draft', 'finalized')),
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_evolutions_org_patient
  on public.clinical_evolutions (organization_id, patient_id, created_at desc);

create trigger trg_clinical_evolutions_updated_at
  before update on public.clinical_evolutions
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Clinical evolution addenda (rectification mechanism per CFO rules)
-- ---------------------------------------------------------------------------
create table if not exists public.clinical_evolution_addenda (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  evolution_id uuid not null references public.clinical_evolutions(id) on delete restrict,
  author_id uuid not null references public.profiles(id) on delete restrict,
  author_cro_snapshot text not null check (char_length(trim(author_cro_snapshot)) >= 3),
  reason text not null check (char_length(trim(reason)) >= 3),
  content text not null check (char_length(trim(content)) >= 5),
  created_at timestamptz not null default now()
);

create index if not exists idx_evolution_addenda_org_evolution
  on public.clinical_evolution_addenda (organization_id, evolution_id, created_at asc);

-- ---------------------------------------------------------------------------
-- Audit logs (LGPD Art. 37 & clinical traceability)
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  actor_id uuid references public.profiles(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_org_created
  on public.audit_logs (organization_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Compliance triggers: immutability, no hard-delete, mandatory CRO/UF
-- ---------------------------------------------------------------------------
create or replace function public.prevent_clinical_record_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Exclusão definitiva não permitida para registros clínicos e de auditoria (CFO/LGPD).'
    using errcode = '42501';
end;
$$;

create or replace function public.enforce_clinical_evolution_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.status = 'finalized' then
    raise exception 'Evolução clínica finalizada é imutável. Registre um adendo de retificação.'
      using errcode = '42501';
  end if;

  if new.status = 'finalized' then
    if nullif(trim(coalesce(new.dentist_cro_snapshot, '')), '') is null then
      raise exception 'CRO/UF do profissional é obrigatório para finalizar a evolução clínica.'
        using errcode = '23514';
    end if;
    new.finalized_at := coalesce(new.finalized_at, now());
  end if;

  return new;
end;
$$;

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Registros de auditoria são imutáveis.'
    using errcode = '42501';
end;
$$;

create trigger trg_prevent_delete_patients
  before delete on public.patients
  for each row execute function public.prevent_clinical_record_delete();

create trigger trg_prevent_delete_consents
  before delete on public.patient_consents
  for each row execute function public.prevent_clinical_record_delete();

create trigger trg_prevent_delete_anamnesis
  before delete on public.anamnesis_records
  for each row execute function public.prevent_clinical_record_delete();

create trigger trg_prevent_delete_odontogram
  before delete on public.odontogram_entries
  for each row execute function public.prevent_clinical_record_delete();

create trigger trg_prevent_delete_evolutions
  before delete on public.clinical_evolutions
  for each row execute function public.prevent_clinical_record_delete();

create trigger trg_prevent_delete_addenda
  before delete on public.clinical_evolution_addenda
  for each row execute function public.prevent_clinical_record_delete();

create trigger trg_enforce_evolution_immutability
  before insert or update on public.clinical_evolutions
  for each row execute function public.enforce_clinical_evolution_immutability();

create trigger trg_prevent_audit_log_update
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------------------------------------------------------------------------
-- Row Level Security (100% of tables)
-- ---------------------------------------------------------------------------
alter table public.patients enable row level security;
alter table public.patient_consents enable row level security;
alter table public.anamnesis_records enable row level security;
alter table public.odontogram_entries enable row level security;
alter table public.clinical_evolutions enable row level security;
alter table public.clinical_evolution_addenda enable row level security;
alter table public.audit_logs enable row level security;

-- patients
create policy "Org members can view patients"
  on public.patients for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Org staff can create patients"
  on public.patients for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist', 'receptionist']));

create policy "Org staff can update patients"
  on public.patients for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin', 'dentist', 'receptionist']))
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist', 'receptionist']));

-- patient_consents
create policy "Org members can view patient consents"
  on public.patient_consents for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Org staff can record patient consents"
  on public.patient_consents for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist', 'receptionist']));

-- anamnesis_records
create policy "Org members can view anamnesis records"
  on public.anamnesis_records for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Clinical staff can create anamnesis records"
  on public.anamnesis_records for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist', 'assistant']));

-- odontogram_entries
create policy "Org members can view odontogram entries"
  on public.odontogram_entries for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Dentists and admins can create odontogram entries"
  on public.odontogram_entries for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']));

create policy "Dentists and admins can supersede odontogram entries"
  on public.odontogram_entries for update
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']))
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']));

-- clinical_evolutions
create policy "Org members can view clinical evolutions"
  on public.clinical_evolutions for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Dentists and admins can create clinical evolutions"
  on public.clinical_evolutions for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']));

create policy "Dentists and admins can update draft clinical evolutions"
  on public.clinical_evolutions for update
  to authenticated
  using (
    status = 'draft'
    and private.has_org_role(organization_id, array['owner', 'admin', 'dentist'])
  )
  with check (
    private.has_org_role(organization_id, array['owner', 'admin', 'dentist'])
  );

-- clinical_evolution_addenda
create policy "Org members can view clinical evolution addenda"
  on public.clinical_evolution_addenda for select
  to authenticated
  using (private.is_org_member(organization_id));

create policy "Dentists and admins can append addenda"
  on public.clinical_evolution_addenda for insert
  to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'dentist']));

-- audit_logs
create policy "Owners and admins can view audit logs"
  on public.audit_logs for select
  to authenticated
  using (private.has_org_role(organization_id, array['owner', 'admin']));

create policy "Org members can append audit logs"
  on public.audit_logs for insert
  to authenticated
  with check (private.is_org_member(organization_id));
