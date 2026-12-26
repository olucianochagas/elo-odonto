---
description: Diretrizes institucionais, arquiteturais, regulatórias (CFO/LGPD) e convenções de engenharia do Elô Odonto.
---

# Elô Odonto — Diretrizes do Projeto

- **Produto**: Elô Odonto — *"Conectando o cuidado ao crescimento"*.
- **Modelo**: Plataforma SaaS B2B multi-tenant para clínicas odontológicas brasileiras (pequeno/médio porte, 1 a N unidades, múltiplos profissionais e recepção).

## Stack Oficial
- **App**: Next.js 16 (App Router, `cacheComponents: true`, `src/proxy.ts`), React 19, TypeScript (`strict: true`), Node.js.
- **UI**: Tailwind CSS v4 + shadcn/ui (identidade clínica moderna, base neutra clara, acento teal/azul-petróleo, suporte a dark mode, WCAG AA).
- **Backend / Dados**: Supabase (Postgres com RLS estrita + Supabase Auth).
- **E-mail transacional**: Resend (com fallback seguro em ambiente local/dev).
- **Hospedagem & VCS**: Vercel + GitHub (CI via GitHub Actions).
- **Qualidade & Testes**: Vitest (unitário/integração), Testing Library (componentes), Playwright (E2E), ESLint.

## Arquitetura e Convenções
- **Monólito modular por domínio**:
  - `src/app/` — rotas, layouts, loading/error boundaries e composição de páginas.
  - `src/modules/<domain>/` — organizado em `domain/`, `application/`, `infrastructure/` e `components/`.
  - `src/shared/` — componentes shadcn/ui, clientes Supabase/Resend, utilitários e tipos compartilhados.
- **Idioma**:
  - Código, identificadores, schema SQL, rotas técnicas e commits em **inglês**.
  - Interface (UI), mensagens ao usuário, e-mails transacionais e documentação funcional em **português do Brasil (`pt-BR`)**.
- **Next.js 16 (`cacheComponents: true`)**:
  - Nunca editar `AGENTS.md` (gerenciado pelo Next.js via `agentRules: true`).
  - Usar `src/proxy.ts` (export `proxy`) em vez de `middleware.ts`.
  - Toda leitura de sessão/cookies (`cookies()`, `headers()`) deve estar atrás de `<Suspense>`.
  - Nunca usar `'use cache'` compartilhado no servidor para dados sensíveis de pacientes ou dados específicos de tenant sem isolamento explícito.

## Segurança, Multi-Tenancy e Conformidade (CFO / LGPD)
- **Isolamento Multi-Tenant**: Banco e schema compartilhados com `organization_id` obrigatório em todas as tabelas de negócio + **Row Level Security (RLS)** habilitada em 100% das tabelas expostas.
- **Resolução de Tenant**: Path/workspace switcher (`/app/[orgSlug]/...`), suportando um usuário pertencer a múltiplas organizações.
- **Papéis MVP (RBAC)**: `owner`, `admin`, `dentist`, `receptionist`, `assistant`.
- **Regras de Segurança Supabase**:
  - Nunca usar `user_metadata` para decisões de autorização.
  - Usar `TO authenticated` + predicado de pertencimento à organização (nunca `auth.role()`).
  - Políticas `UPDATE` devem incluir tanto `USING` quanto `WITH CHECK`.
  - Nunca expor `service_role` ou chaves secretas em código cliente (`NEXT_PUBLIC_*`).
- **Prontuário Odontológico (CFO / LGPD)**:
  - Dados de saúde são dados pessoais sensíveis (LGPD Art. 11): exigir trilha de auditoria (`audit_logs`) e registro de consentimento (`patient_consents`).
  - **Imutabilidade clínica**: evoluções clínicas finalizadas/assinadas não podem ser alteradas nem excluídas; correções ocorrem exclusivamente via **adendo/retificação** (`clinical_evolution_addenda`).
  - **Proibição de hard-delete** em prontuários e registros clínicos (preservação/retenção legal).
  - **CRO/UF obrigatório** para profissionais dentistas que assinam evoluções clínicas.
  - **Odontograma padrão FDI**: suporte a dentição permanente (11–48) e decídua (51–85), com registro por dente e face (`whole`, `M`, `D`, `V`, `L`, `P`, `O`, `I`).
