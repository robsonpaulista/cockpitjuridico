/**
 * Tipos gerados do Supabase serão substituídos por `supabase gen types`.
 * Tipagem da Fase 2 — autenticação e usuários.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          legal_name: string | null;
          cnpj: string | null;
          logo_url: string | null;
          status: string;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          legal_name?: string | null;
          cnpj?: string | null;
          logo_url?: string | null;
          status?: string;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          legal_name?: string | null;
          cnpj?: string | null;
          logo_url?: string | null;
          status?: string;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          organization_id: string;
          full_name: string;
          email: string;
          phone: string | null;
          avatar_url: string | null;
          role: string;
          office_id: string | null;
          lawyer_id: string | null;
          status: string;
          last_access_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id: string;
          organization_id: string;
          full_name: string;
          email: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: string;
          office_id?: string | null;
          lawyer_id?: string | null;
          status?: string;
          last_access_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          full_name?: string;
          email?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: string;
          office_id?: string | null;
          lawyer_id?: string | null;
          status?: string;
          last_access_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          old_data: Json | null;
          new_data: Json | null;
          ip_address: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          old_data?: Json | null;
          new_data?: Json | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          user_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          old_data?: Json | null;
          new_data?: Json | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      offices: {
        Row: {
          id: string;
          organization_id: string;
          legal_name: string;
          trade_name: string | null;
          cnpj: string | null;
          email: string | null;
          phone: string | null;
          whatsapp: string | null;
          website: string | null;
          address: string | null;
          city: string | null;
          state: string | null;
          zip_code: string | null;
          contact_name: string | null;
          areas: string[];
          status: string;
          relationship_started_at: string | null;
          internal_manager_id: string | null;
          bank_data: Json | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          legal_name: string;
          trade_name?: string | null;
          cnpj?: string | null;
          email?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          website?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          zip_code?: string | null;
          contact_name?: string | null;
          areas?: string[];
          status?: string;
          relationship_started_at?: string | null;
          internal_manager_id?: string | null;
          bank_data?: Json | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          legal_name?: string;
          trade_name?: string | null;
          cnpj?: string | null;
          email?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          website?: string | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          zip_code?: string | null;
          contact_name?: string | null;
          areas?: string[];
          status?: string;
          relationship_started_at?: string | null;
          internal_manager_id?: string | null;
          bank_data?: Json | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      lawyers: {
        Row: {
          id: string;
          organization_id: string;
          office_id: string | null;
          profile_id: string | null;
          full_name: string;
          email: string | null;
          phone: string | null;
          whatsapp: string | null;
          oab_number: string | null;
          oab_state: string | null;
          lawyer_type: string;
          areas: string[];
          status: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          office_id?: string | null;
          profile_id?: string | null;
          full_name: string;
          email?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          oab_number?: string | null;
          oab_state?: string | null;
          lawyer_type?: string;
          areas?: string[];
          status?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          office_id?: string | null;
          profile_id?: string | null;
          full_name?: string;
          email?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          oab_number?: string | null;
          oab_state?: string | null;
          lawyer_type?: string;
          areas?: string[];
          status?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lawyers_office_id_fkey";
            columns: ["office_id"];
            isOneToOne: false;
            referencedRelation: "offices";
            referencedColumns: ["id"];
          },
        ];
      };
      legal_processes: {
        Row: {
          id: string;
          organization_id: string;
          process_number: string | null;
          normalized_process_number: string | null;
          internal_code: string | null;
          title: string;
          description: string | null;
          process_type: string | null;
          legal_area: string | null;
          process_class: string | null;
          subject: string | null;
          court: string | null;
          court_level: string | null;
          jurisdiction: string | null;
          court_division: string | null;
          state: string | null;
          distribution_date: string | null;
          received_at: string | null;
          status: string;
          current_stage: string | null;
          priority: string;
          confidentiality: string;
          risk_level: string;
          loss_probability: string | null;
          outcome: string | null;
          claim_value: number | null;
          estimated_loss: number | null;
          provision_value: number | null;
          recovered_value: number | null;
          last_movement_at: string | null;
          last_history_sync_at: string | null;
          next_deadline_at: string | null;
          internal_responsible_id: string | null;
          office_id: string | null;
          lawyer_id: string | null;
          cost_center: string | null;
          requesting_department: string | null;
          notes: string | null;
          closed_at: string | null;
          closure_reason: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          process_number?: string | null;
          normalized_process_number?: string | null;
          internal_code?: string | null;
          title: string;
          description?: string | null;
          process_type?: string | null;
          legal_area?: string | null;
          process_class?: string | null;
          subject?: string | null;
          court?: string | null;
          court_level?: string | null;
          jurisdiction?: string | null;
          court_division?: string | null;
          state?: string | null;
          distribution_date?: string | null;
          received_at?: string | null;
          status?: string;
          current_stage?: string | null;
          priority?: string;
          confidentiality?: string;
          risk_level?: string;
          loss_probability?: string | null;
          outcome?: string | null;
          claim_value?: number | null;
          estimated_loss?: number | null;
          provision_value?: number | null;
          recovered_value?: number | null;
          last_movement_at?: string | null;
          last_history_sync_at?: string | null;
          next_deadline_at?: string | null;
          internal_responsible_id?: string | null;
          office_id?: string | null;
          lawyer_id?: string | null;
          cost_center?: string | null;
          requesting_department?: string | null;
          notes?: string | null;
          closed_at?: string | null;
          closure_reason?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["legal_processes"]["Insert"]
        >;
        Relationships: [];
      };
      process_parties: {
        Row: {
          id: string;
          organization_id: string;
          process_id: string;
          party_type: string;
          person_type: string;
          name: string;
          cpf_cnpj: string | null;
          email: string | null;
          phone: string | null;
          representative_name: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          process_id: string;
          party_type: string;
          person_type?: string;
          name: string;
          cpf_cnpj?: string | null;
          email?: string | null;
          phone?: string | null;
          representative_name?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["process_parties"]["Insert"]
        >;
        Relationships: [];
      };
      process_movements: {
        Row: {
          id: string;
          organization_id: string;
          process_id: string;
          movement_date: string;
          title: string;
          description: string | null;
          movement_type: string | null;
          source: string;
          external_id: string | null;
          is_relevant: boolean;
          creates_deadline: boolean;
          visibility: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          process_id: string;
          movement_date?: string;
          title: string;
          description?: string | null;
          movement_type?: string | null;
          source?: string;
          external_id?: string | null;
          is_relevant?: boolean;
          creates_deadline?: boolean;
          visibility?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["process_movements"]["Insert"]
        >;
        Relationships: [];
      };
      legal_events: {
        Row: {
          id: string;
          organization_id: string;
          process_id: string | null;
          contract_id: string | null;
          title: string;
          description: string | null;
          event_type: string;
          start_at: string;
          end_at: string | null;
          all_day: boolean;
          priority: string;
          status: string;
          internal_responsible_id: string | null;
          office_id: string | null;
          lawyer_id: string | null;
          location: string | null;
          meeting_url: string | null;
          reminder_settings: Json;
          completed_at: string | null;
          completion_notes: string | null;
          completed_by: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          process_id?: string | null;
          contract_id?: string | null;
          title: string;
          description?: string | null;
          event_type?: string;
          start_at: string;
          end_at?: string | null;
          all_day?: boolean;
          priority?: string;
          status?: string;
          internal_responsible_id?: string | null;
          office_id?: string | null;
          lawyer_id?: string | null;
          location?: string | null;
          meeting_url?: string | null;
          reminder_settings?: Json;
          completed_at?: string | null;
          completion_notes?: string | null;
          completed_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          process_id?: string | null;
          contract_id?: string | null;
          title?: string;
          description?: string | null;
          event_type?: string;
          start_at?: string;
          end_at?: string | null;
          all_day?: boolean;
          priority?: string;
          status?: string;
          internal_responsible_id?: string | null;
          office_id?: string | null;
          lawyer_id?: string | null;
          location?: string | null;
          meeting_url?: string | null;
          reminder_settings?: Json;
          completed_at?: string | null;
          completion_notes?: string | null;
          completed_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "legal_events_process_id_fkey";
            columns: ["process_id"];
            isOneToOne: false;
            referencedRelation: "legal_processes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "legal_events_office_id_fkey";
            columns: ["office_id"];
            isOneToOne: false;
            referencedRelation: "offices";
            referencedColumns: ["id"];
          },
        ];
      };
      contracts: {
        Row: {
          id: string;
          organization_id: string;
          contract_number: string;
          title: string;
          contract_type: string;
          office_id: string | null;
          lawyer_id: string | null;
          object: string | null;
          scope: string | null;
          legal_area: string | null;
          signed_at: string | null;
          starts_at: string | null;
          ends_at: string | null;
          notice_period_days: number | null;
          auto_renew: boolean;
          decision_deadline: string | null;
          status: string;
          fee_model: string;
          fixed_value: number | null;
          monthly_value: number | null;
          hourly_value: number | null;
          success_fee_percentage: number | null;
          financial_limit: number | null;
          estimated_total_value: number | null;
          adjustment_index: string | null;
          adjustment_base_date: string | null;
          billing_frequency: string | null;
          cost_center: string | null;
          contract_manager_id: string | null;
          legal_responsible_id: string | null;
          sla: string | null;
          obligations: string | null;
          payment_terms: string | null;
          billing_data: string | null;
          relevant_clauses: string | null;
          confidentiality: string;
          notes: string | null;
          closed_at: string | null;
          closure_reason: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          contract_number: string;
          title: string;
          contract_type?: string;
          office_id?: string | null;
          lawyer_id?: string | null;
          object?: string | null;
          scope?: string | null;
          legal_area?: string | null;
          signed_at?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          notice_period_days?: number | null;
          auto_renew?: boolean;
          decision_deadline?: string | null;
          status?: string;
          fee_model?: string;
          fixed_value?: number | null;
          monthly_value?: number | null;
          hourly_value?: number | null;
          success_fee_percentage?: number | null;
          financial_limit?: number | null;
          estimated_total_value?: number | null;
          adjustment_index?: string | null;
          adjustment_base_date?: string | null;
          billing_frequency?: string | null;
          cost_center?: string | null;
          contract_manager_id?: string | null;
          legal_responsible_id?: string | null;
          sla?: string | null;
          obligations?: string | null;
          payment_terms?: string | null;
          billing_data?: string | null;
          relevant_clauses?: string | null;
          confidentiality?: string;
          notes?: string | null;
          closed_at?: string | null;
          closure_reason?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          contract_number?: string;
          title?: string;
          contract_type?: string;
          office_id?: string | null;
          lawyer_id?: string | null;
          object?: string | null;
          scope?: string | null;
          legal_area?: string | null;
          signed_at?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          notice_period_days?: number | null;
          auto_renew?: boolean;
          decision_deadline?: string | null;
          status?: string;
          fee_model?: string;
          fixed_value?: number | null;
          monthly_value?: number | null;
          hourly_value?: number | null;
          success_fee_percentage?: number | null;
          financial_limit?: number | null;
          estimated_total_value?: number | null;
          adjustment_index?: string | null;
          adjustment_base_date?: string | null;
          billing_frequency?: string | null;
          cost_center?: string | null;
          contract_manager_id?: string | null;
          legal_responsible_id?: string | null;
          sla?: string | null;
          obligations?: string | null;
          payment_terms?: string | null;
          billing_data?: string | null;
          relevant_clauses?: string | null;
          confidentiality?: string;
          notes?: string | null;
          closed_at?: string | null;
          closure_reason?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "contracts_office_id_fkey";
            columns: ["office_id"];
            isOneToOne: false;
            referencedRelation: "offices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contracts_lawyer_id_fkey";
            columns: ["lawyer_id"];
            isOneToOne: false;
            referencedRelation: "lawyers";
            referencedColumns: ["id"];
          },
        ];
      };
      process_contracts: {
        Row: {
          id: string;
          organization_id: string;
          process_id: string;
          contract_id: string;
          starts_at: string | null;
          ends_at: string | null;
          notes: string | null;
          created_at: string;
          created_by: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          process_id: string;
          contract_id: string;
          starts_at?: string | null;
          ends_at?: string | null;
          notes?: string | null;
          created_at?: string;
          created_by?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          process_id?: string;
          contract_id?: string;
          starts_at?: string | null;
          ends_at?: string | null;
          notes?: string | null;
          created_at?: string;
          created_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "process_contracts_process_id_fkey";
            columns: ["process_id"];
            isOneToOne: false;
            referencedRelation: "legal_processes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "process_contracts_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
        ];
      };
      contract_amendments: {
        Row: {
          id: string;
          organization_id: string;
          contract_id: string;
          amendment_number: string;
          amendment_type: string;
          description: string;
          signed_at: string | null;
          effective_at: string | null;
          new_end_date: string | null;
          value_change: number | null;
          new_success_fee_percentage: number | null;
          new_scope: string | null;
          document_id: string | null;
          status: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          contract_id: string;
          amendment_number: string;
          amendment_type?: string;
          description: string;
          signed_at?: string | null;
          effective_at?: string | null;
          new_end_date?: string | null;
          value_change?: number | null;
          new_success_fee_percentage?: number | null;
          new_scope?: string | null;
          document_id?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          contract_id?: string;
          amendment_number?: string;
          amendment_type?: string;
          description?: string;
          signed_at?: string | null;
          effective_at?: string | null;
          new_end_date?: string | null;
          value_change?: number | null;
          new_success_fee_percentage?: number | null;
          new_scope?: string | null;
          document_id?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      contract_obligations: {
        Row: {
          id: string;
          organization_id: string;
          contract_id: string;
          title: string;
          description: string | null;
          responsible_id: string | null;
          due_at: string | null;
          recurrence: string | null;
          status: string;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          contract_id: string;
          title: string;
          description?: string | null;
          responsible_id?: string | null;
          due_at?: string | null;
          recurrence?: string | null;
          status?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          contract_id?: string;
          title?: string;
          description?: string | null;
          responsible_id?: string | null;
          due_at?: string | null;
          recurrence?: string | null;
          status?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      financial_entries: {
        Row: {
          id: string;
          organization_id: string;
          contract_id: string | null;
          process_id: string | null;
          office_id: string | null;
          lawyer_id: string | null;
          entry_type: string;
          competence: string | null;
          due_at: string;
          amount: number;
          status: string;
          invoice_number: string | null;
          document_id: string | null;
          paid_at: string | null;
          payment_method: string | null;
          cost_center: string | null;
          notes: string | null;
          approved_by: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          contract_id?: string | null;
          process_id?: string | null;
          office_id?: string | null;
          lawyer_id?: string | null;
          entry_type?: string;
          competence?: string | null;
          due_at: string;
          amount: number;
          status?: string;
          invoice_number?: string | null;
          document_id?: string | null;
          paid_at?: string | null;
          payment_method?: string | null;
          cost_center?: string | null;
          notes?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          contract_id?: string | null;
          process_id?: string | null;
          office_id?: string | null;
          lawyer_id?: string | null;
          entry_type?: string;
          competence?: string | null;
          due_at?: string;
          amount?: number;
          status?: string;
          invoice_number?: string | null;
          document_id?: string | null;
          paid_at?: string | null;
          payment_method?: string | null;
          cost_center?: string | null;
          notes?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "financial_entries_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "financial_entries_process_id_fkey";
            columns: ["process_id"];
            isOneToOne: false;
            referencedRelation: "legal_processes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "financial_entries_office_id_fkey";
            columns: ["office_id"];
            isOneToOne: false;
            referencedRelation: "offices";
            referencedColumns: ["id"];
          },
        ];
      };
      documents: {
        Row: {
          id: string;
          organization_id: string;
          title: string;
          description: string | null;
          category: string;
          visibility: string;
          file_name: string;
          file_path: string;
          mime_type: string;
          file_size: number;
          checksum: string | null;
          version: number;
          process_id: string | null;
          contract_id: string | null;
          event_id: string | null;
          financial_entry_id: string | null;
          office_id: string | null;
          tags: string[];
          uploaded_by: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          title: string;
          description?: string | null;
          category?: string;
          visibility?: string;
          file_name: string;
          file_path: string;
          mime_type: string;
          file_size?: number;
          checksum?: string | null;
          version?: number;
          process_id?: string | null;
          contract_id?: string | null;
          event_id?: string | null;
          financial_entry_id?: string | null;
          office_id?: string | null;
          tags?: string[];
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          title?: string;
          description?: string | null;
          category?: string;
          visibility?: string;
          file_name?: string;
          file_path?: string;
          mime_type?: string;
          file_size?: number;
          checksum?: string | null;
          version?: number;
          process_id?: string | null;
          contract_id?: string | null;
          event_id?: string | null;
          financial_entry_id?: string | null;
          office_id?: string | null;
          tags?: string[];
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "documents_process_id_fkey";
            columns: ["process_id"];
            isOneToOne: false;
            referencedRelation: "legal_processes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_contract_id_fkey";
            columns: ["contract_id"];
            isOneToOne: false;
            referencedRelation: "contracts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "documents_office_id_fkey";
            columns: ["office_id"];
            isOneToOne: false;
            referencedRelation: "offices";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          notification_type: string;
          title: string;
          body: string | null;
          href: string | null;
          entity_type: string | null;
          entity_id: string | null;
          dedupe_key: string;
          metadata: Record<string, unknown>;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          notification_type?: string;
          title: string;
          body?: string | null;
          href?: string | null;
          entity_type?: string | null;
          entity_id?: string | null;
          dedupe_key: string;
          metadata?: Record<string, unknown>;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          user_id?: string;
          notification_type?: string;
          title?: string;
          body?: string | null;
          href?: string | null;
          entity_type?: string | null;
          entity_id?: string | null;
          dedupe_key?: string;
          metadata?: Record<string, unknown>;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          user_id: string;
          organization_id: string;
          in_app_enabled: boolean;
          email_enabled: boolean;
          prazo_vencido: boolean;
          prazo_proximo: boolean;
          contrato_vencendo: boolean;
          pagamento_vencido: boolean;
          documento_novo: boolean;
          sistema: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          organization_id: string;
          in_app_enabled?: boolean;
          email_enabled?: boolean;
          prazo_vencido?: boolean;
          prazo_proximo?: boolean;
          contrato_vencendo?: boolean;
          pagamento_vencido?: boolean;
          documento_novo?: boolean;
          sistema?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          organization_id?: string;
          in_app_enabled?: boolean;
          email_enabled?: boolean;
          prazo_vencido?: boolean;
          prazo_proximo?: boolean;
          contrato_vencendo?: boolean;
          pagamento_vencido?: boolean;
          documento_novo?: boolean;
          sistema?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      integrations: {
        Row: {
          id: string;
          organization_id: string;
          provider: string;
          display_name: string;
          status: string;
          config: Record<string, unknown>;
          secrets_encrypted: string | null;
          last_sync_at: string | null;
          last_error: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          provider: string;
          display_name: string;
          status?: string;
          config?: Record<string, unknown>;
          secrets_encrypted?: string | null;
          last_sync_at?: string | null;
          last_error?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          provider?: string;
          display_name?: string;
          status?: string;
          config?: Record<string, unknown>;
          secrets_encrypted?: string | null;
          last_sync_at?: string | null;
          last_error?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      integration_sync_runs: {
        Row: {
          id: string;
          organization_id: string;
          integration_id: string;
          status: string;
          started_at: string;
          finished_at: string | null;
          items_processed: number;
          message: string | null;
          metadata: Record<string, unknown>;
          triggered_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          integration_id: string;
          status?: string;
          started_at?: string;
          finished_at?: string | null;
          items_processed?: number;
          message?: string | null;
          metadata?: Record<string, unknown>;
          triggered_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          integration_id?: string;
          status?: string;
          started_at?: string;
          finished_at?: string | null;
          items_processed?: number;
          message?: string | null;
          metadata?: Record<string, unknown>;
          triggered_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      webhook_endpoints: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          direction: string;
          target_url: string | null;
          secret_hash: string | null;
          events: string[];
          status: string;
          last_delivery_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          direction?: string;
          target_url?: string | null;
          secret_hash?: string | null;
          events?: string[];
          status?: string;
          last_delivery_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          name?: string;
          direction?: string;
          target_url?: string | null;
          secret_hash?: string | null;
          events?: string[];
          status?: string;
          last_delivery_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_organization_id: { Args: Record<string, never>; Returns: string };
      current_user_role: { Args: Record<string, never>; Returns: string };
      is_internal_user: { Args: Record<string, never>; Returns: boolean };
      is_legal_admin: { Args: Record<string, never>; Returns: boolean };
      is_financial_user: { Args: Record<string, never>; Returns: boolean };
      user_office_id: { Args: Record<string, never>; Returns: string };
      can_manage_users: { Args: Record<string, never>; Returns: boolean };
      mark_overdue_events: { Args: Record<string, never>; Returns: number };
      mark_expiring_contracts: { Args: Record<string, never>; Returns: number };
      mark_overdue_financial_entries: {
        Args: Record<string, never>;
        Returns: number;
      };
      storage_organization_id: {
        Args: { object_name: string };
        Returns: string;
      };
    };
    Enums: {
      user_role:
        | "superadmin"
        | "admin_juridico"
        | "gestor_juridico"
        | "operador_juridico"
        | "financeiro"
        | "escritorio_externo"
        | "advogado_externo"
        | "leitura";
      user_status: "active" | "invited" | "blocked" | "inactive";
      organization_status: "active" | "inactive" | "suspended";
    };
    CompositeTypes: Record<string, never>;
  };
};
