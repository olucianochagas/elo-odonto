export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type OrganizationRole =
  | "owner"
  | "admin"
  | "dentist"
  | "receptionist"
  | "assistant";

export type MembershipStatus = "active" | "inactive";

export type ConsentType =
  | "data_processing"
  | "clinical_treatment"
  | "imaging_use"
  | "communications";

export type DentitionType = "permanent" | "deciduous";

export type ToothSurface = "whole" | "M" | "D" | "V" | "L" | "P" | "O" | "I";

export type OdontogramCondition =
  | "healthy"
  | "caries"
  | "restoration"
  | "missing"
  | "implant"
  | "endodontics"
  | "prosthesis"
  | "fracture"
  | "extraction_indicated"
  | "sealant";

export type OdontogramStatus = "existing" | "planned" | "completed";

export type EvolutionStatus = "draft" | "finalized";

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "checked_in"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export type AppointmentType =
  | "evaluation"
  | "cleaning"
  | "restoration"
  | "endodontics"
  | "surgery"
  | "orthodontics"
  | "prosthesis"
  | "follow_up"
  | "emergency";

export type TreatmentPlanStatus =
  | "draft"
  | "presented"
  | "approved"
  | "in_progress"
  | "completed"
  | "cancelled";

export type TreatmentPlanItemStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled";

export type FinancialTransactionType = "income" | "expense";

export type FinancialTransactionStatus =
  | "pending"
  | "paid"
  | "overdue"
  | "cancelled";

export type PaymentMethod =
  | "pix"
  | "credit_card"
  | "debit_card"
  | "cash"
  | "bank_transfer"
  | "boleto"
  | "insurance";

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          cnpj: string | null;
          phone: string | null;
          email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          cnpj?: string | null;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          cnpj?: string | null;
          phone?: string | null;
          email?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      organization_units: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          code: string | null;
          address: Json;
          is_primary: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          code?: string | null;
          address?: Json;
          is_primary?: boolean;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          code?: string | null;
          address?: Json;
          is_primary?: boolean;
          is_active?: boolean;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          phone: string | null;
          cro_number: string | null;
          cro_uf: string | null;
          specialty: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          phone?: string | null;
          cro_number?: string | null;
          cro_uf?: string | null;
          specialty?: string | null;
          avatar_url?: string | null;
        };
        Update: {
          full_name?: string;
          email?: string;
          phone?: string | null;
          cro_number?: string | null;
          cro_uf?: string | null;
          specialty?: string | null;
          avatar_url?: string | null;
        };
        Relationships: [];
      };
      organization_memberships: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          role: OrganizationRole;
          status: MembershipStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role: OrganizationRole;
          status?: MembershipStatus;
        };
        Update: {
          role?: OrganizationRole;
          status?: MembershipStatus;
        };
        Relationships: [
          {
            foreignKeyName: "organization_memberships_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_memberships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_invitations: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          role: OrganizationRole;
          token_hash: string;
          invited_by: string | null;
          expires_at: string;
          accepted_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          email: string;
          role: OrganizationRole;
          token_hash: string;
          invited_by?: string | null;
          expires_at: string;
          accepted_at?: string | null;
        };
        Update: {
          accepted_at?: string | null;
        };
        Relationships: [];
      };
      patients: {
        Row: {
          id: string;
          organization_id: string;
          primary_unit_id: string | null;
          full_name: string;
          cpf: string | null;
          birth_date: string | null;
          sex: "female" | "male" | "other" | "undisclosed" | null;
          phone: string | null;
          email: string | null;
          address: Json;
          emergency_contact: Json;
          archived_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          primary_unit_id?: string | null;
          full_name: string;
          cpf?: string | null;
          birth_date?: string | null;
          sex?: "female" | "male" | "other" | "undisclosed" | null;
          phone?: string | null;
          email?: string | null;
          address?: Json;
          emergency_contact?: Json;
          archived_at?: string | null;
          created_by?: string | null;
        };
        Update: {
          primary_unit_id?: string | null;
          full_name?: string;
          cpf?: string | null;
          birth_date?: string | null;
          sex?: "female" | "male" | "other" | "undisclosed" | null;
          phone?: string | null;
          email?: string | null;
          address?: Json;
          emergency_contact?: Json;
          archived_at?: string | null;
        };
        Relationships: [];
      };
      patient_consents: {
        Row: {
          id: string;
          organization_id: string;
          patient_id: string;
          consent_type: ConsentType;
          version: string;
          granted: boolean;
          granted_at: string;
          revoked_at: string | null;
          collected_by: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          patient_id: string;
          consent_type: ConsentType;
          version: string;
          granted: boolean;
          granted_at?: string;
          revoked_at?: string | null;
          collected_by?: string | null;
          notes?: string | null;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      anamnesis_records: {
        Row: {
          id: string;
          organization_id: string;
          patient_id: string;
          allergies: Json;
          comorbidities: Json;
          medications: Json;
          clinical_alerts: string[];
          questionnaire: Json;
          recorded_by: string | null;
          recorded_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          patient_id: string;
          allergies?: Json;
          comorbidities?: Json;
          medications?: Json;
          clinical_alerts?: string[];
          questionnaire?: Json;
          recorded_by?: string | null;
          recorded_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      odontogram_entries: {
        Row: {
          id: string;
          organization_id: string;
          patient_id: string;
          tooth_fdi: number;
          dentition: DentitionType;
          surface: ToothSurface;
          condition: OdontogramCondition;
          status: OdontogramStatus;
          notes: string | null;
          recorded_by: string | null;
          recorded_at: string;
          superseded_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          patient_id: string;
          tooth_fdi: number;
          dentition: DentitionType;
          surface: ToothSurface;
          condition: OdontogramCondition;
          status?: OdontogramStatus;
          notes?: string | null;
          recorded_by?: string | null;
          recorded_at?: string;
          superseded_at?: string | null;
        };
        Update: {
          superseded_at?: string | null;
        };
        Relationships: [];
      };
      clinical_evolutions: {
        Row: {
          id: string;
          organization_id: string;
          unit_id: string | null;
          patient_id: string;
          dentist_id: string;
          dentist_cro_snapshot: string | null;
          procedure_summary: string;
          clinical_notes: string;
          tooth_references: number[];
          status: EvolutionStatus;
          finalized_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          unit_id?: string | null;
          patient_id: string;
          dentist_id: string;
          dentist_cro_snapshot?: string | null;
          procedure_summary: string;
          clinical_notes: string;
          tooth_references?: number[];
          status?: EvolutionStatus;
          finalized_at?: string | null;
        };
        Update: {
          dentist_cro_snapshot?: string | null;
          procedure_summary?: string;
          clinical_notes?: string;
          tooth_references?: number[];
          status?: EvolutionStatus;
          finalized_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "clinical_evolutions_dentist_id_fkey";
            columns: ["dentist_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      clinical_evolution_addenda: {
        Row: {
          id: string;
          organization_id: string;
          evolution_id: string;
          author_id: string;
          author_cro_snapshot: string;
          reason: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          evolution_id: string;
          author_id: string;
          author_cro_snapshot: string;
          reason: string;
          content: string;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: "clinical_evolution_addenda_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          organization_id: string;
          actor_id: string | null;
          entity_type: string;
          entity_id: string | null;
          action: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          actor_id?: string | null;
          entity_type: string;
          entity_id?: string | null;
          action: string;
          metadata?: Json;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      organization_chairs: {
        Row: {
          id: string;
          organization_id: string;
          unit_id: string | null;
          name: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          unit_id?: string | null;
          name: string;
          is_active?: boolean;
        };
        Update: {
          unit_id?: string | null;
          name?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          organization_id: string;
          unit_id: string | null;
          chair_id: string | null;
          patient_id: string;
          dentist_id: string;
          starts_at: string;
          ends_at: string;
          status: AppointmentStatus;
          appointment_type: AppointmentType;
          notes: string | null;
          reminder_sent_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          unit_id?: string | null;
          chair_id?: string | null;
          patient_id: string;
          dentist_id: string;
          starts_at: string;
          ends_at: string;
          status?: AppointmentStatus;
          appointment_type?: AppointmentType;
          notes?: string | null;
          reminder_sent_at?: string | null;
          created_by?: string | null;
        };
        Update: {
          unit_id?: string | null;
          chair_id?: string | null;
          starts_at?: string;
          ends_at?: string;
          status?: AppointmentStatus;
          appointment_type?: AppointmentType;
          notes?: string | null;
          reminder_sent_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "appointments_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_dentist_id_fkey";
            columns: ["dentist_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_chair_id_fkey";
            columns: ["chair_id"];
            isOneToOne: false;
            referencedRelation: "organization_chairs";
            referencedColumns: ["id"];
          },
        ];
      };
      treatment_plans: {
        Row: {
          id: string;
          organization_id: string;
          patient_id: string;
          dentist_id: string | null;
          title: string;
          status: TreatmentPlanStatus;
          total_cents: number;
          discount_cents: number;
          approved_at: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          patient_id: string;
          dentist_id?: string | null;
          title: string;
          status?: TreatmentPlanStatus;
          total_cents?: number;
          discount_cents?: number;
          approved_at?: string | null;
          notes?: string | null;
        };
        Update: {
          title?: string;
          status?: TreatmentPlanStatus;
          total_cents?: number;
          discount_cents?: number;
          approved_at?: string | null;
          notes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "treatment_plans_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
        ];
      };
      treatment_plan_items: {
        Row: {
          id: string;
          organization_id: string;
          treatment_plan_id: string;
          procedure_name: string;
          tooth_fdi: number | null;
          surface: ToothSurface | null;
          quantity: number;
          unit_price_cents: number;
          status: TreatmentPlanItemStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          treatment_plan_id: string;
          procedure_name: string;
          tooth_fdi?: number | null;
          surface?: ToothSurface | null;
          quantity?: number;
          unit_price_cents: number;
          status?: TreatmentPlanItemStatus;
        };
        Update: {
          status?: TreatmentPlanItemStatus;
          quantity?: number;
          unit_price_cents?: number;
        };
        Relationships: [];
      };
      financial_transactions: {
        Row: {
          id: string;
          organization_id: string;
          unit_id: string | null;
          patient_id: string | null;
          treatment_plan_id: string | null;
          type: FinancialTransactionType;
          category: string;
          description: string;
          amount_cents: number;
          due_date: string;
          paid_at: string | null;
          payment_method: PaymentMethod | null;
          status: FinancialTransactionStatus;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          unit_id?: string | null;
          patient_id?: string | null;
          treatment_plan_id?: string | null;
          type: FinancialTransactionType;
          category: string;
          description: string;
          amount_cents: number;
          due_date: string;
          paid_at?: string | null;
          payment_method?: PaymentMethod | null;
          status?: FinancialTransactionStatus;
          created_by?: string | null;
        };
        Update: {
          category?: string;
          description?: string;
          amount_cents?: number;
          due_date?: string;
          paid_at?: string | null;
          payment_method?: PaymentMethod | null;
          status?: FinancialTransactionStatus;
        };
        Relationships: [
          {
            foreignKeyName: "financial_transactions_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_organization_with_owner: {
        Args: {
          org_name: string;
          org_slug: string;
          unit_name?: string;
        };
        Returns: Database["public"]["Tables"]["organizations"]["Row"];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
