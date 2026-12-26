-- Elô Odonto — Idempotent development seed (supabase db reset)
-- Senha padrão dos usuários de demonstração: EloOdonto#2026
-- ATENÇÃO: usar exclusivamente em ambientes de desenvolvimento/homologação.

do $$
declare
  v_org_id uuid := '11111111-1111-4111-8111-111111111111';
  v_unit_paulista uuid := '22222222-2222-4222-8222-222222222201';
  v_unit_pinheiros uuid := '22222222-2222-4222-8222-222222222202';

  v_chair_1 uuid := '33333333-3333-4333-8333-333333333301';
  v_chair_2 uuid := '33333333-3333-4333-8333-333333333302';
  v_chair_3 uuid := '33333333-3333-4333-8333-333333333303';

  v_user_ana uuid := '44444444-4444-4444-8444-444444444401';
  v_user_carlos uuid := '44444444-4444-4444-8444-444444444402';
  v_user_juliana uuid := '44444444-4444-4444-8444-444444444403';

  v_patient_maria uuid := '55555555-5555-4555-8555-555555555501';
  v_patient_joao uuid := '55555555-5555-4555-8555-555555555502';
  v_patient_sofia uuid := '55555555-5555-4555-8555-555555555503';

  v_evolution_finalized uuid := '66666666-6666-4666-8666-666666666601';
  v_evolution_draft uuid := '66666666-6666-4666-8666-666666666602';

  v_plan_maria uuid := '77777777-7777-4777-8777-777777777701';
  v_password_hash text := crypt('EloOdonto#2026', gen_salt('bf'));
begin
  -- -------------------------------------------------------------------------
  -- 1. Auth users (triggers private.handle_new_user to populate profiles)
  -- -------------------------------------------------------------------------
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values
    (
      v_user_ana,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'ana@clinicasorriso.com.br',
      v_password_hash,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Dra. Ana Paula Souza","cro_number":"104820","cro_uf":"SP"}'::jsonb,
      now(),
      now()
    ),
    (
      v_user_carlos,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'carlos@clinicasorriso.com.br',
      v_password_hash,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Dr. Carlos Eduardo Lima","cro_number":"118450","cro_uf":"SP"}'::jsonb,
      now(),
      now()
    ),
    (
      v_user_juliana,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'recepcao@clinicasorriso.com.br',
      v_password_hash,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Juliana Ferreira"}'::jsonb,
      now(),
      now()
    )
  on conflict (id) do nothing;

  -- Ensure profiles exist even if trigger was bypassed
  insert into public.profiles (id, full_name, email, cro_number, cro_uf, specialty)
  values
    (v_user_ana, 'Dra. Ana Paula Souza', 'ana@clinicasorriso.com.br', '104820', 'SP', 'Dentística e Prótese'),
    (v_user_carlos, 'Dr. Carlos Eduardo Lima', 'carlos@clinicasorriso.com.br', '118450', 'SP', 'Endodontia'),
    (v_user_juliana, 'Juliana Ferreira', 'recepcao@clinicasorriso.com.br', null, null, null)
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- 2. Organization, units, chairs, and memberships
  -- -------------------------------------------------------------------------
  insert into public.organizations (id, name, slug, cnpj, phone, email)
  values (
    v_org_id,
    'Clínica Sorriso Integrado',
    'clinica-sorriso',
    '12345678000190',
    '(11) 3456-7890',
    'contato@clinicasorriso.com.br'
  )
  on conflict (id) do nothing;

  insert into public.organization_units (id, organization_id, name, code, address, is_primary, is_active)
  values
    (
      v_unit_paulista,
      v_org_id,
      'Unidade Paulista',
      'PAU',
      '{"street":"Av. Paulista, 1500","city":"São Paulo","state":"SP","zip":"01310-200"}'::jsonb,
      true,
      true
    ),
    (
      v_unit_pinheiros,
      v_org_id,
      'Unidade Pinheiros',
      'PIN',
      '{"street":"Rua dos Pinheiros, 840","city":"São Paulo","state":"SP","zip":"05422-001"}'::jsonb,
      false,
      true
    )
  on conflict (id) do nothing;

  insert into public.organization_chairs (id, organization_id, unit_id, name, is_active)
  values
    (v_chair_1, v_org_id, v_unit_paulista, 'Consultório 1 — Principal', true),
    (v_chair_2, v_org_id, v_unit_paulista, 'Consultório 2 — Endodontia', true),
    (v_chair_3, v_org_id, v_unit_pinheiros, 'Consultório 1 — Pinheiros', true)
  on conflict (id) do nothing;

  insert into public.organization_memberships (organization_id, user_id, role, status)
  values
    (v_org_id, v_user_ana, 'owner', 'active'),
    (v_org_id, v_user_carlos, 'dentist', 'active'),
    (v_org_id, v_user_juliana, 'receptionist', 'active')
  on conflict (organization_id, user_id) do nothing;

  -- -------------------------------------------------------------------------
  -- 3. Patients (valid CPFs) & LGPD consents
  -- -------------------------------------------------------------------------
  insert into public.patients (
    id, organization_id, primary_unit_id, full_name, cpf, birth_date, sex, phone, email, created_by
  )
  values
    (
      v_patient_maria, v_org_id, v_unit_paulista,
      'Maria Oliveira Santos', '52998224725', '1988-04-12', 'female',
      '(11) 98765-4321', 'maria.oliveira@exemplo.com.br', v_user_juliana
    ),
    (
      v_patient_joao, v_org_id, v_unit_paulista,
      'João Pedro Almeida', '11144477735', '1975-09-23', 'male',
      '(11) 99123-4567', 'joao.almeida@exemplo.com.br', v_user_juliana
    ),
    (
      v_patient_sofia, v_org_id, v_unit_pinheiros,
      'Sofia Martins Costa', '39053344705', '2018-02-15', 'female',
      '(11) 97654-3210', 'responsavel.sofia@exemplo.com.br', v_user_juliana
    )
  on conflict (id) do nothing;

  insert into public.patient_consents (
    id, organization_id, patient_id, consent_type, version, granted, collected_by, notes
  )
  values
    (
      '56666666-6666-4666-8666-666666666601', v_org_id, v_patient_maria,
      'data_processing', '1.0', true, v_user_juliana, 'Assinado digitalmente na recepção.'
    ),
    (
      '56666666-6666-4666-8666-666666666602', v_org_id, v_patient_maria,
      'clinical_treatment', '1.0', true, v_user_ana, 'Plano restaurador e profilaxia.'
    ),
    (
      '56666666-6666-4666-8666-666666666603', v_org_id, v_patient_joao,
      'data_processing', '1.0', true, v_user_juliana, 'Consentimento inicial.'
    )
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- 4. Anamnesis snapshots (with critical clinical alerts)
  -- -------------------------------------------------------------------------
  insert into public.anamnesis_records (
    id, organization_id, patient_id, allergies, comorbidities, medications,
    clinical_alerts, questionnaire, recorded_by
  )
  values
    (
      '57777777-7777-4777-8777-777777777701',
      v_org_id,
      v_patient_maria,
      '["Penicilina"]'::jsonb,
      '["Hipertensão"]'::jsonb,
      '["Losartana 50mg"]'::jsonb,
      array['Alergia: Penicilina', 'Comorbidade: Hipertensão'],
      '{"pregnantOrLactating":false,"smoker":false,"bleedingDisorder":false,"anesthesiaReaction":false,"chiefComplaint":"Sensibilidade ao frio no molar superior direito","dentalHistory":"Última profilaxia há 12 meses."}'::jsonb,
      v_user_ana
    ),
    (
      '57777777-7777-4777-8777-777777777702',
      v_org_id,
      v_patient_joao,
      '[]'::jsonb,
      '["Diabetes tipo 2"]'::jsonb,
      '["AAS 100mg","Metformina 850mg"]'::jsonb,
      array['Comorbidade: Diabetes tipo 2', 'Medicação de atenção: AAS 100mg'],
      '{"pregnantOrLactating":false,"smoker":true,"bleedingDisorder":false,"anesthesiaReaction":false,"chiefComplaint":"Avaliação de rotina e dor leve no 36","dentalHistory":"Histórico de endodontia no elemento 46."}'::jsonb,
      v_user_carlos
    )
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- 5. Odontogram entries (FDI permanent + deciduous)
  -- -------------------------------------------------------------------------
  insert into public.odontogram_entries (
    id, organization_id, patient_id, tooth_fdi, dentition, surface, condition, status, notes, recorded_by
  )
  values
    ('58888888-8888-4888-8888-888888888801', v_org_id, v_patient_maria, 16, 'permanent', 'O', 'caries', 'planned', 'Lesão oclusal moderada', v_user_ana),
    ('58888888-8888-4888-8888-888888888802', v_org_id, v_patient_maria, 26, 'permanent', 'M', 'restoration', 'existing', 'Resina composta satisfatória', v_user_ana),
    ('58888888-8888-4888-8888-888888888803', v_org_id, v_patient_joao, 46, 'permanent', 'whole', 'endodontics', 'completed', 'Tratamento de canal concluído', v_user_carlos),
    ('58888888-8888-4888-8888-888888888804', v_org_id, v_patient_sofia, 55, 'deciduous', 'O', 'sealant', 'completed', 'Selante preventivo aplicado', v_user_ana)
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- 6. Clinical evolutions (1 finalized + 1 addendum, 1 draft)
  -- -------------------------------------------------------------------------
  insert into public.clinical_evolutions (
    id, organization_id, unit_id, patient_id, dentist_id, dentist_cro_snapshot,
    procedure_summary, clinical_notes, tooth_references, status, finalized_at
  )
  values
    (
      v_evolution_finalized,
      v_org_id,
      v_unit_paulista,
      v_patient_maria,
      v_user_ana,
      'CRO-SP 104820',
      'Profilaxia e avaliação inicial',
      'Realizada profilaxia supragengival, orientação de higiene oral e registro do odontograma inicial. Paciente hipertensa compensada (PA 120/80 mmHg).',
      array[16, 26]::smallint[],
      'finalized',
      now() - interval '3 days'
    ),
    (
      v_evolution_draft,
      v_org_id,
      v_unit_paulista,
      v_patient_joao,
      v_user_carlos,
      'CRO-SP 118450',
      'Retorno endodôntico — avaliação radiográfica',
      'Aguardando radiografia periapical de controle do elemento 36 para conclusão do plano.',
      array[36]::smallint[],
      'draft',
      null
    )
  on conflict (id) do nothing;

  insert into public.clinical_evolution_addenda (
    id, organization_id, evolution_id, author_id, author_cro_snapshot, reason, content
  )
  values (
    '67777777-7777-4777-8777-777777777701',
    v_org_id,
    v_evolution_finalized,
    v_user_ana,
    'CRO-SP 104820',
    'Complemento sobre alergia medicamentosa',
    'Reforçado alerta de alergia à penicilina para prescrição alternativa (clindamicina ou azitromicina) caso necessário.'
  )
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- 7. Appointments (smart scheduling)
  -- -------------------------------------------------------------------------
  insert into public.appointments (
    id, organization_id, unit_id, chair_id, patient_id, dentist_id,
    starts_at, ends_at, status, appointment_type, notes, created_by
  )
  values
    (
      '71111111-1111-4111-8111-111111111101',
      v_org_id, v_unit_paulista, v_chair_1, v_patient_maria, v_user_ana,
      date_trunc('day', now()) + interval '10 hours',
      date_trunc('day', now()) + interval '11 hours',
      'confirmed', 'restoration', 'Restauração oclusal do elemento 16.', v_user_juliana
    ),
    (
      '71111111-1111-4111-8111-111111111102',
      v_org_id, v_unit_paulista, v_chair_2, v_patient_joao, v_user_carlos,
      date_trunc('day', now()) + interval '14 hours',
      date_trunc('day', now()) + interval '15 hours',
      'scheduled', 'endodontics', 'Avaliação endodôntica elemento 36.', v_user_juliana
    ),
    (
      '71111111-1111-4111-8111-111111111103',
      v_org_id, v_unit_pinheiros, v_chair_3, v_patient_sofia, v_user_ana,
      date_trunc('day', now()) + interval '1 day 9 hours',
      date_trunc('day', now()) + interval '1 day 9 hours 45 minutes',
      'scheduled', 'follow_up', 'Revisão odontopediatria e controle de selantes.', v_user_juliana
    )
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- 8. Treatment plan & items
  -- -------------------------------------------------------------------------
  insert into public.treatment_plans (
    id, organization_id, patient_id, dentist_id, title, status,
    total_cents, discount_cents, approved_at, notes
  )
  values (
    v_plan_maria,
    v_org_id,
    v_patient_maria,
    v_user_ana,
    'Plano Restaurador — Maria Oliveira',
    'approved',
    72000,
    4000,
    now() - interval '2 days',
    'Desconto comercial concedido para pagamento via PIX.'
  )
  on conflict (id) do nothing;

  insert into public.treatment_plan_items (
    id, organization_id, treatment_plan_id, procedure_name, tooth_fdi, surface,
    quantity, unit_price_cents, status
  )
  values
    (
      '78888888-8888-4888-8888-888888888801', v_org_id, v_plan_maria,
      'Profilaxia completa e aplicação de flúor', null, null, 1, 28000, 'completed'
    ),
    (
      '78888888-8888-4888-8888-888888888802', v_org_id, v_plan_maria,
      'Restauração em resina composta (face O)', 16, 'O', 1, 48000, 'pending'
    )
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- 9. Financial transactions
  -- -------------------------------------------------------------------------
  insert into public.financial_transactions (
    id, organization_id, unit_id, patient_id, treatment_plan_id,
    type, category, description, amount_cents, due_date, paid_at,
    payment_method, status, created_by
  )
  values
    (
      '79999999-9999-4999-8999-999999999901', v_org_id, v_unit_paulista,
      v_patient_maria, v_plan_maria, 'income', 'Consultas e Tratamentos',
      'Sinal plano restaurador (profilaxia)', 28000, current_date - 2,
      now() - interval '2 days', 'pix', 'paid', v_user_juliana
    ),
    (
      '79999999-9999-4999-8999-999999999902', v_org_id, v_unit_paulista,
      v_patient_maria, v_plan_maria, 'income', 'Consultas e Tratamentos',
      'Saldo restauração dente 16', 44000, current_date + 7,
      null, 'credit_card', 'pending', v_user_juliana
    ),
    (
      '79999999-9999-4999-8999-999999999903', v_org_id, v_unit_paulista,
      null, null, 'expense', 'Materiais Odontológicos',
      'Compra mensal de resinas e anestésicos', 125000, current_date - 5,
      now() - interval '5 days', 'boleto', 'paid', v_user_ana
    ),
    (
      '79999999-9999-4999-8999-999999999904', v_org_id, v_unit_paulista,
      null, null, 'expense', 'Infraestrutura',
      'Aluguel consultório Unidade Paulista', 420000, current_date + 10,
      null, 'bank_transfer', 'pending', v_user_ana
    )
  on conflict (id) do nothing;

  -- -------------------------------------------------------------------------
  -- 10. Audit log sample entries
  -- -------------------------------------------------------------------------
  insert into public.audit_logs (
    id, organization_id, actor_id, entity_type, entity_id, action, metadata
  )
  values
    (
      '81111111-1111-4111-8111-111111111101', v_org_id, v_user_ana,
      'clinical_evolution', v_evolution_finalized, 'finalized',
      '{"cro":"CRO-SP 104820","seeded":true}'::jsonb
    ),
    (
      '81111111-1111-4111-8111-111111111102', v_org_id, v_user_ana,
      'treatment_plan', v_plan_maria, 'approved',
      '{"total_cents":72000,"seeded":true}'::jsonb
    )
  on conflict (id) do nothing;
end $$;
