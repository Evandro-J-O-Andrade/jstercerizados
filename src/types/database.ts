export interface Database {
  public: {
    Tables: {
      /**
       * `people` — schema REAL do Supabase (verificado em information_schema).
       *
       * ATENÇÃO: este bloco estava divergente do banco. O remoto NÃO possui
       * `document`, `city` nem `state` (que constavam aqui), e possui `metadata`
       * (jsonb, NOT NULL) e `avatar_url`, que não constavam. Campos que ainda não
       * existem como coluna (cpf, birth_date, gender, social_name) ficam
       * OPCIONAIS apenas para o mapeamento via `metadata` e são persistidos lá
       * até a migration que os promova a coluna própria.
       */
      people: {
        Row: {
          id: string;
          auth_user_id: string | null;
          full_name: string;
          email: string;
          phone: string | null;
          status: string;
          metadata: Record<string, unknown>;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
          /** Espelhos de `metadata` (não são colunas no banco atual). */
          cpf?: string | null;
          birth_date?: string | null;
          gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
          social_name?: string | null;
        };
        Insert: {
          id?: string;
          auth_user_id?: string | null;
          full_name: string;
          email: string;
          phone?: string | null;
          status?: string;
          metadata?: Record<string, unknown>;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          auth_user_id?: string | null;
          full_name?: string;
          email?: string;
          phone?: string | null;
          status?: string;
          metadata?: Record<string, unknown>;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      tenants: {
        Row: {
          id: string;
          name: string;
          slug: string;
          document: string | null;
          status: 'active' | 'inactive' | 'pending';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          document?: string | null;
          status?: 'active' | 'inactive' | 'pending';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          document?: string | null;
          status?: 'active' | 'inactive' | 'pending';
          created_at?: string;
          updated_at?: string;
        };
      };
      tenant_memberships: {
        Row: {
          id: string;
          person_id: string;
          tenant_id: string;
          role_id: string | null;
          status: 'active' | 'inactive' | 'pending';
          invited_by: string | null;
          joined_at: string | null;
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          person_id: string;
          tenant_id: string;
          role_id?: string | null;
          status?: 'active' | 'inactive' | 'pending';
          invited_by?: string | null;
          joined_at?: string | null;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          person_id?: string;
          tenant_id?: string;
          role_id?: string | null;
          status?: 'active' | 'inactive' | 'pending';
          invited_by?: string | null;
          joined_at?: string | null;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      roles: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          scope: 'global' | 'tenant';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          scope?: 'global' | 'tenant';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          scope?: 'global' | 'tenant';
          created_at?: string;
          updated_at?: string;
        };
      };
      permissions: {
        Row: {
          id: string;
          name: string;
          module: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          module?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          module?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      role_assignments: {
        Row: {
          id: string;
          role_id: string;
          person_id: string;
          tenant_id: string | null;
          assigned_by: string | null;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          role_id: string;
          person_id: string;
          tenant_id?: string | null;
          assigned_by?: string | null;
          expires_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          role_id?: string;
          person_id?: string;
          tenant_id?: string | null;
          assigned_by?: string | null;
          expires_at?: string | null;
          created_at?: string;
        };
      };
      role_permissions: {
        Row: {
          role_id: string;
          permission_id: string;
        };
        Insert: {
          role_id: string;
          permission_id: string;
        };
        Update: {
          role_id?: string;
          permission_id?: string;
        };
      };
      companies: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          trading_name: string | null;
          cnpj: string | null;
          cnpj_root: string | null;
          state_registration: string | null;
          municipal_registration: string | null;
          company_type_id: string | null;
          industry: string | null;
          phone: string | null;
          email: string | null;
          website: string | null;
          linkedin_url: string | null;
          logo_url: string | null;
          address: Record<string, unknown> | null;
          size: string | null;
          is_active: boolean;
          status: 'active' | 'inactive' | 'suspended' | 'pending';
          metadata: Record<string, unknown>;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id?: string;
          name: string;
          trading_name?: string | null;
          cnpj?: string | null;
          cnpj_root?: string | null;
          state_registration?: string | null;
          municipal_registration?: string | null;
          company_type_id?: string | null;
          industry?: string | null;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          linkedin_url?: string | null;
          logo_url?: string | null;
          address?: Record<string, unknown> | null;
          size?: string | null;
          is_active?: boolean;
          status?: 'active' | 'inactive' | 'suspended' | 'pending';
          metadata?: Record<string, unknown>;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          tenant_id?: string;
          name?: string;
          trading_name?: string | null;
          cnpj?: string | null;
          cnpj_root?: string | null;
          state_registration?: string | null;
          municipal_registration?: string | null;
          company_type_id?: string | null;
          industry?: string | null;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          linkedin_url?: string | null;
          logo_url?: string | null;
          address?: Record<string, unknown> | null;
          size?: string | null;
          is_active?: boolean;
          status?: 'active' | 'inactive' | 'suspended' | 'pending';
          metadata?: Record<string, unknown>;
          created_by?: string | null;
          updated_at?: string;
        };
      };
      candidates: {
        Row: {
          id: string;
          person_id: string;
          tenant_id: string;
          headline: string | null;
          salary_expectation_min: number | null;
          salary_expectation_max: number | null;
          salary_type: 'range' | 'monthly' | 'negotiate' | null;
          availability: Record<string, unknown> | null;
          source: string | null;
          status: 'active' | 'inactive' | 'archived' | 'blacklisted';
          metadata: Record<string, unknown>;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          person_id: string;
          tenant_id: string;
          headline?: string | null;
          salary_expectation_min?: number | null;
          salary_expectation_max?: number | null;
          salary_type?: 'range' | 'monthly' | 'negotiate' | null;
          availability?: Record<string, unknown> | null;
          source?: string | null;
          status?: 'active' | 'inactive' | 'archived' | 'blacklisted';
          metadata?: Record<string, unknown>;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          person_id?: string;
          tenant_id?: string;
          headline?: string | null;
          salary_expectation_min?: number | null;
          salary_expectation_max?: number | null;
          salary_type?: 'range' | 'monthly' | 'negotiate' | null;
          availability?: Record<string, unknown> | null;
          source?: string | null;
          status?: 'active' | 'inactive' | 'archived' | 'blacklisted';
          metadata?: Record<string, unknown>;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      candidate_experiences: {
        Row: {
          id: string;
          candidate_id: string;
          company: string;
          position: string;
          start_date: string | null;
          end_date: string | null;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          company: string;
          position: string;
          start_date?: string | null;
          end_date?: string | null;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          company?: string;
          position?: string;
          start_date?: string | null;
          end_date?: string | null;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      candidate_education: {
        Row: {
          id: string;
          candidate_id: string;
          institution: string;
          course: string;
          degree: string | null;
          start_date: string | null;
          end_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          institution: string;
          course: string;
          degree?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          institution?: string;
          course?: string;
          degree?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      candidate_courses: {
        Row: {
          id: string;
          candidate_id: string;
          name: string;
          institution: string | null;
          hours: number | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          name: string;
          institution?: string | null;
          hours?: number | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          name?: string;
          institution?: string | null;
          hours?: number | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      candidate_languages: {
        Row: {
          id: string;
          candidate_id: string;
          language: string;
          level: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          language: string;
          level: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          language?: string;
          level?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      candidate_documents: {
        Row: {
          id: string;
          tenant_id: string;
          candidate_id: string;
          document_type: string;
          file_name: string;
          storage_path: string;
          mime_type: string | null;
          size: number | null;
          uploaded_at: string;
          actor_person_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          candidate_id: string;
          document_type: string;
          file_name: string;
          storage_path: string;
          mime_type?: string | null;
          size?: number | null;
          uploaded_at?: string;
          actor_person_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          candidate_id?: string;
          document_type?: string;
          file_name?: string;
          storage_path?: string;
          mime_type?: string | null;
          size?: number | null;
          uploaded_at?: string;
          actor_person_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      candidate_skills: {
        Row: {
          id: string;
          candidate_id: string;
          skill_id: string | null;
          name: string;
          level: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          skill_id?: string | null;
          name: string;
          level?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          skill_id?: string | null;
          name?: string;
          level?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      candidate_profile_views: {
        Row: {
          id: string;
          candidate_id: string;
          viewer_id: string | null;
          viewed_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          viewer_id?: string | null;
          viewed_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          viewer_id?: string | null;
          viewed_at?: string;
        };
      };
      talent_pool_memberships: {
        Row: {
          id: string;
          candidate_id: string;
          tenant_id: string;
          status: 'active' | 'paused' | 'removed';
          source:
            | 'direct_signup'
            | 'application_rejected'
            | 'recruiter_invitation'
            | 'import'
            | 'campaign';
          consent_status: 'granted' | 'revoked' | 'expired';
          consented_at: string;
          consent_source: string | null;
          consent_version: string | null;
          joined_at: string;
          removed_at: string | null;
          removal_reason: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
          created_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          tenant_id: string;
          status?: 'active' | 'paused' | 'removed';
          source:
            | 'direct_signup'
            | 'application_rejected'
            | 'recruiter_invitation'
            | 'import'
            | 'campaign';
          consent_status?: 'granted' | 'revoked' | 'expired';
          consented_at?: string;
          consent_source?: string | null;
          consent_version?: string | null;
          joined_at?: string;
          removed_at?: string | null;
          removal_reason?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          created_by?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          tenant_id?: string;
          status?: 'active' | 'paused' | 'removed';
          source?:
            | 'direct_signup'
            | 'application_rejected'
            | 'recruiter_invitation'
            | 'import'
            | 'campaign';
          consent_status?: 'granted' | 'revoked' | 'expired';
          consented_at?: string;
          consent_source?: string | null;
          consent_version?: string | null;
          joined_at?: string;
          removed_at?: string | null;
          removal_reason?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
          created_by?: string | null;
          updated_at?: string;
        };
      };
      candidate_preferences: {
        Row: {
          id: string;
          candidate_id: string;
          desired_roles: string[] | null;
          desired_locations: string[] | null;
          salary_min: number | null;
          salary_max: number | null;
          contract_types: string[] | null;
          shifts: string[] | null;
          work_modes: string[] | null;
          max_distance_km: number | null;
          available_from: string | null;
          matching_enabled: boolean;
          receive_match_alerts: boolean;
          last_match_at: string | null;
          last_match_version: string | null;
          preferences_version: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          candidate_id: string;
          desired_roles?: string[] | null;
          desired_locations?: string[] | null;
          salary_min?: number | null;
          salary_max?: number | null;
          contract_types?: string[] | null;
          shifts?: string[] | null;
          work_modes?: string[] | null;
          max_distance_km?: number | null;
          available_from?: string | null;
          matching_enabled?: boolean;
          receive_match_alerts?: boolean;
          last_match_at?: string | null;
          last_match_version?: string | null;
          preferences_version?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          candidate_id?: string;
          desired_roles?: string[] | null;
          desired_locations?: string[] | null;
          salary_min?: number | null;
          salary_max?: number | null;
          contract_types?: string[] | null;
          shifts?: string[] | null;
          work_modes?: string[] | null;
          max_distance_km?: number | null;
          available_from?: string | null;
          matching_enabled?: boolean;
          receive_match_alerts?: boolean;
          last_match_at?: string | null;
          last_match_version?: string | null;
          preferences_version?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      job_matches: {
        Row: {
          id: string;
          tenant_id: string;
          candidate_id: string;
          demand_id: string;
          score: number | null;
          status: string;
          created_at: string;
          updated_at: string;
          job_id: string | null;
          match_details: Record<string, unknown>;
          notified_at: string | null;
          applied_at: string | null;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          candidate_id: string;
          demand_id: string;
          score?: number | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          job_id?: string | null;
          match_details?: Record<string, unknown>;
          notified_at?: string | null;
          applied_at?: string | null;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          candidate_id?: string;
          demand_id?: string;
          score?: number | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          job_id?: string | null;
          match_details?: Record<string, unknown>;
          notified_at?: string | null;
          applied_at?: string | null;
        };
      };
      skills: {
        Row: {
          id: string;
          tenant_id: string | null;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id?: string | null;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string | null;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      jobs: {
        Row: {
          id: string;
          tenant_id: string;
          company_relationship_id: string | null;
          title: string;
          slug: string;
          description: string | null;
          responsibilities: string | null;
          requirements: string | null;
          benefits: string | null;
          salary_min: number | null;
          salary_max: number | null;
          salary_type: string | null;
          contract_type: string | null;
          seniority: string | null;
          work_hours: string | null;
          work_mode: string | null;
          city: string | null;
          state: string | null;
          location_detail: string | null;
          status: 'draft' | 'published' | 'archived' | 'hired' | 'expired';
          views_count: number;
          applications_count: number;
          published_at: string | null;
          expires_at: string | null;
          metadata: Record<string, unknown>;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          company_relationship_id?: string | null;
          title: string;
          slug: string;
          description?: string | null;
          responsibilities?: string | null;
          requirements?: string | null;
          benefits?: string | null;
          salary_min?: number | null;
          salary_max?: number | null;
          salary_type?: string | null;
          contract_type?: string | null;
          seniority?: string | null;
          work_hours?: string | null;
          work_mode?: string | null;
          city?: string | null;
          state?: string | null;
          location_detail?: string | null;
          status?: 'draft' | 'published' | 'archived' | 'hired' | 'expired';
          views_count?: number;
          applications_count?: number;
          published_at?: string | null;
          expires_at?: string | null;
          metadata?: Record<string, unknown>;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          company_relationship_id?: string | null;
          title?: string;
          slug?: string;
          description?: string | null;
          responsibilities?: string | null;
          requirements?: string | null;
          benefits?: string | null;
          salary_min?: number | null;
          salary_max?: number | null;
          salary_type?: string | null;
          contract_type?: string | null;
          seniority?: string | null;
          work_hours?: string | null;
          work_mode?: string | null;
          city?: string | null;
          state?: string | null;
          location_detail?: string | null;
          status?: 'draft' | 'published' | 'archived' | 'hired' | 'expired';
          views_count?: number;
          applications_count?: number;
          published_at?: string | null;
          expires_at?: string | null;
          metadata?: Record<string, unknown>;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      applications: {
        Row: {
          id: string;
          tenant_id: string;
          job_id: string;
          candidate_id: string;
          profile_snapshot: Record<string, unknown> | null;
          match_score: number | null;
          match_details: Record<string, unknown> | null;
          source: string | null;
          current_stage:
            | 'submitted'
            | 'screening'
            | 'interview'
            | 'technical_interview'
            | 'presentation'
            | 'reference_check'
            | 'offer'
            | 'hired'
            | 'rejected'
            | 'withdrawn'
            | 'on_hold';
          notes: string | null;
          applied_at: string;
          updated_at: string;
          created_by: string | null;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          job_id: string;
          candidate_id: string;
          profile_snapshot?: Record<string, unknown> | null;
          match_score?: number | null;
          match_details?: Record<string, unknown> | null;
          source?: string | null;
          current_stage?:
            | 'submitted'
            | 'screening'
            | 'interview'
            | 'technical_interview'
            | 'presentation'
            | 'reference_check'
            | 'offer'
            | 'hired'
            | 'rejected'
            | 'withdrawn'
            | 'on_hold';
          notes?: string | null;
          applied_at?: string;
          updated_at?: string;
          created_by?: string | null;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          job_id?: string;
          candidate_id?: string;
          profile_snapshot?: Record<string, unknown> | null;
          match_score?: number | null;
          match_details?: Record<string, unknown> | null;
          source?: string | null;
          current_stage?:
            | 'submitted'
            | 'screening'
            | 'interview'
            | 'technical_interview'
            | 'presentation'
            | 'reference_check'
            | 'offer'
            | 'hired'
            | 'rejected'
            | 'withdrawn'
            | 'on_hold';
          notes?: string | null;
          applied_at?: string;
          updated_at?: string;
          created_by?: string | null;
        };
      };
      application_status_history: {
        Row: {
          id: string;
          application_id: string;
          stage:
            | 'submitted'
            | 'screening'
            | 'interview'
            | 'technical_interview'
            | 'presentation'
            | 'reference_check'
            | 'offer'
            | 'hired'
            | 'rejected'
            | 'withdrawn'
            | 'on_hold';
          previous_stage: string | null;
          next_stage: string | null;
          changed_by: string | null;
          reason: string | null;
          changed_at: string;
        };
        Insert: {
          id?: string;
          application_id: string;
          stage:
            | 'submitted'
            | 'screening'
            | 'interview'
            | 'technical_interview'
            | 'presentation'
            | 'reference_check'
            | 'offer'
            | 'hired'
            | 'rejected'
            | 'withdrawn'
            | 'on_hold';
          previous_stage?: string | null;
          next_stage?: string | null;
          changed_by?: string | null;
          reason?: string | null;
          changed_at?: string;
        };
        Update: {
          id?: string;
          application_id?: string;
          stage?:
            | 'submitted'
            | 'screening'
            | 'interview'
            | 'technical_interview'
            | 'presentation'
            | 'reference_check'
            | 'offer'
            | 'hired'
            | 'rejected'
            | 'withdrawn'
            | 'on_hold';
          previous_stage?: string | null;
          next_stage?: string | null;
          changed_by?: string | null;
          reason?: string | null;
          changed_at?: string;
        };
      };
      application_profile_snapshots: {
        Row: {
          id: string;
          application_id: string;
          snapshot_data: Record<string, unknown>;
          captured_at: string;
        };
        Insert: {
          id?: string;
          application_id: string;
          snapshot_data?: Record<string, unknown>;
          captured_at?: string;
        };
        Update: {
          id?: string;
          application_id?: string;
          snapshot_data?: Record<string, unknown>;
          captured_at?: string;
        };
      };
      leads: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          email: string;
          phone: string | null;
          service_id: string | null;
          status: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
          message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          email: string;
          phone?: string | null;
          service_id?: string | null;
          status?: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
          message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          service_id?: string | null;
          status?: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
          message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      services: {
        Row: {
          id: string;
          tenant_id: string;
          slug: string;
          name: string;
          category: string | null;
          short_description: string | null;
          description: string | null;
          card_image_url: string | null;
          hero_image_url: string | null;
          hero_title: string | null;
          hero_subtitle: string | null;
          icon: string | null;
          benefits: string[] | null;
          process_steps: unknown;
          cta_title: string | null;
          cta_description: string | null;
          cta_button_text: string | null;
          cta_button_url: string | null;
          seo_title: string | null;
          seo_description: string | null;
          seo_keywords: string[] | null;
          status: 'draft' | 'published' | 'archived';
          published_at: string | null;
          display_order: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          slug: string;
          name: string;
          category?: string | null;
          short_description?: string | null;
          description?: string | null;
          card_image_url?: string | null;
          hero_image_url?: string | null;
          hero_title?: string | null;
          hero_subtitle?: string | null;
          icon?: string | null;
          benefits?: string[] | null;
          process_steps?: unknown;
          cta_title?: string | null;
          cta_description?: string | null;
          cta_button_text?: string | null;
          cta_button_url?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          seo_keywords?: string[] | null;
          status?: 'draft' | 'published' | 'archived';
          published_at?: string | null;
          display_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          slug?: string;
          name?: string;
          category?: string | null;
          short_description?: string | null;
          description?: string | null;
          card_image_url?: string | null;
          hero_image_url?: string | null;
          hero_title?: string | null;
          hero_subtitle?: string | null;
          icon?: string | null;
          benefits?: string[] | null;
          process_steps?: unknown;
          cta_title?: string | null;
          cta_description?: string | null;
          cta_button_text?: string | null;
          cta_button_url?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          seo_keywords?: string[] | null;
          status?: 'draft' | 'published' | 'archived';
          published_at?: string | null;
          display_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      company_services: {
        Row: {
          id: string;
          tenant_id: string;
          company_id: string;
          service_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          company_id: string;
          service_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          company_id?: string;
          service_id?: string | null;
          updated_at?: string;
        };
      };
      contracts: {
        Row: {
          id: string;
          tenant_id: string;
          company_id: string;
          title: string;
          description: string | null;
          value: number | null;
          status: string | null;
          start_date: string | null;
          end_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          company_id: string;
          title: string;
          description?: string | null;
          value?: number | null;
          status?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          company_id?: string;
          title?: string;
          description?: string | null;
          value?: number | null;
          status?: string | null;
          start_date?: string | null;
          end_date?: string | null;
          updated_at?: string;
        };
      };
      suppliers: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          slug: string;
          document: string | null;
          products: string | null;
          representative: string | null;
          phone: string | null;
          email: string | null;
          catalog: string | null;
          documents: string | null;
          status: 'active' | 'inactive';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          slug: string;
          document?: string | null;
          products?: string | null;
          representative?: string | null;
          phone?: string | null;
          email?: string | null;
          catalog?: string | null;
          documents?: string | null;
          status?: 'active' | 'inactive';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          slug?: string;
          document?: string | null;
          products?: string | null;
          representative?: string | null;
          phone?: string | null;
          email?: string | null;
          catalog?: string | null;
          documents?: string | null;
          status?: 'active' | 'inactive';
          created_at?: string;
          updated_at?: string;
        };
      };
      partners: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          slug: string;
          document: string | null;
          area: string | null;
          city: string | null;
          state: string | null;
          status: 'pending' | 'approved' | 'rejected';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          slug: string;
          document?: string | null;
          area?: string | null;
          city?: string | null;
          state?: string | null;
          status?: 'pending' | 'approved' | 'rejected';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          slug?: string;
          document?: string | null;
          area?: string | null;
          city?: string | null;
          state?: string | null;
          status?: 'pending' | 'approved' | 'rejected';
          created_at?: string;
          updated_at?: string;
        };
      };
      budget_requests: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          company: string;
          cnpj: string;
          city: string | null;
          state: string | null;
          email: string;
          phone: string;
          whatsapp: string | null;
          service_id: string | null;
          posts: number;
          message: string | null;
          status: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          company: string;
          cnpj: string;
          city?: string | null;
          state?: string | null;
          email: string;
          phone: string;
          whatsapp?: string | null;
          service_id?: string | null;
          posts?: number;
          message?: string | null;
          status?: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          company?: string;
          cnpj?: string;
          city?: string | null;
          state?: string | null;
          email?: string;
          phone?: string;
          whatsapp?: string | null;
          service_id?: string | null;
          posts?: number;
          message?: string | null;
          status?: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
          created_at?: string;
          updated_at?: string;
        };
      };
      recruitment_processes: {
        Row: {
          id: string;
          tenant_id: string;
          job_id: string | null;
          title: string;
          description: string | null;
          status: 'open' | 'closed' | 'draft';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          job_id?: string | null;
          title: string;
          description?: string | null;
          status?: 'open' | 'closed' | 'draft';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          job_id?: string | null;
          title?: string;
          description?: string | null;
          status?: 'open' | 'closed' | 'draft';
          created_at?: string;
          updated_at?: string;
        };
      };
      recruitment_stages: {
        Row: {
          id: string;
          tenant_id: string;
          recruitment_process_id: string;
          name: string;
          description: string | null;
          status: 'active' | 'inactive' | 'completed' | 'skipped';
          order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          recruitment_process_id: string;
          name: string;
          description?: string | null;
          status?: 'active' | 'inactive' | 'completed' | 'skipped';
          order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          recruitment_process_id?: string;
          name?: string;
          description?: string | null;
          status?: 'active' | 'inactive' | 'completed' | 'skipped';
          order?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      employees: {
        Row: {
          id: string;
          tenant_id: string;
          employee_code: string;
          hire_date: string;
          termination_date: string | null;
          salary: number | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          employee_code: string;
          hire_date: string;
          termination_date?: string | null;
          salary?: number | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          employee_code?: string;
          hire_date?: string;
          termination_date?: string | null;
          salary?: number | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      employee_documents: {
        Row: {
          id: string;
          employee_id: string;
          document_type: string;
          file_url: string;
          issue_date: string | null;
          expiry_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          document_type: string;
          file_url: string;
          issue_date?: string | null;
          expiry_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          document_type?: string;
          file_url?: string;
          issue_date?: string | null;
          expiry_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      employee_positions: {
        Row: {
          id: string;
          employee_id: string;
          position_id: string;
          start_date: string;
          end_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          position_id: string;
          start_date: string;
          end_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          position_id?: string;
          start_date?: string;
          end_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      employee_contracts: {
        Row: {
          id: string;
          employee_id: string;
          contract_type: string;
          start_date: string;
          end_date: string | null;
          salary: number | null;
          file_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          contract_type: string;
          start_date: string;
          end_date?: string | null;
          salary?: number | null;
          file_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          contract_type?: string;
          start_date?: string;
          end_date?: string | null;
          salary?: number | null;
          file_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      employee_status_history: {
        Row: {
          id: string;
          employee_id: string;
          status: string;
          start_date: string;
          end_date: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          status: string;
          start_date: string;
          end_date?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          employee_id?: string;
          status?: string;
          start_date?: string;
          end_date?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      departments: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          description: string | null;
          parent_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          description?: string | null;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          description?: string | null;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      positions: {
        Row: {
          id: string;
          tenant_id: string;
          title: string;
          description: string | null;
          department_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          title: string;
          description?: string | null;
          department_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          title?: string;
          description?: string | null;
          department_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      service_orders: {
        Row: {
          id: string;
          tenant_id: string;
          company_relationship_id: string | null;
          title: string;
          description: string | null;
          status:
            | 'pending'
            | 'scheduled'
            | 'in_progress'
            | 'on_hold'
            | 'completed'
            | 'cancelled';
          scheduled_at: string | null;
          completed_at: string | null;
          quantity: number | null;
          value: number | null;
          period_start: string | null;
          period_end: string | null;
          location: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          company_relationship_id?: string | null;
          title: string;
          description?: string | null;
          status?:
            | 'pending'
            | 'scheduled'
            | 'in_progress'
            | 'on_hold'
            | 'completed'
            | 'cancelled';
          scheduled_at?: string | null;
          completed_at?: string | null;
          quantity?: number | null;
          value?: number | null;
          period_start?: string | null;
          period_end?: string | null;
          location?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          company_relationship_id?: string | null;
          title?: string;
          description?: string | null;
          status?:
            | 'pending'
            | 'scheduled'
            | 'in_progress'
            | 'on_hold'
            | 'completed'
            | 'cancelled';
          scheduled_at?: string | null;
          completed_at?: string | null;
          quantity?: number | null;
          value?: number | null;
          period_start?: string | null;
          period_end?: string | null;
          location?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
      };
      service_order_items: {
        Row: {
          id: string;
          tenant_id: string;
          service_order_id: string;
          description: string;
          quantity: number | null;
          unit_value: number | null;
          total_value: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          service_order_id: string;
          description: string;
          quantity?: number | null;
          unit_value?: number | null;
          total_value?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          service_order_id?: string;
          description?: string;
          quantity?: number | null;
          unit_value?: number | null;
          total_value?: number | null;
          updated_at?: string;
        };
      };
      service_order_status_history: {
        Row: {
          id: string;
          tenant_id: string;
          service_order_id: string;
          from_status: string | null;
          to_status: string;
          changed_by: string | null;
          changed_at: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          service_order_id: string;
          from_status?: string | null;
          to_status: string;
          changed_by?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          service_order_id?: string;
          from_status?: string | null;
          to_status?: string;
          changed_by?: string | null;
          notes?: string | null;
        };
      };
      work_orders: {
        Row: {
          id: string;
          tenant_id: string;
          service_order_id: string | null;
          title: string;
          description: string | null;
          status:
            | 'pending'
            | 'scheduled'
            | 'in_progress'
            | 'on_hold'
            | 'completed'
            | 'cancelled';
          priority: 'baixa' | 'media' | 'alta' | 'critica';
          scheduled_at: string | null;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          service_order_id?: string | null;
          title: string;
          description?: string | null;
          status?:
            | 'pending'
            | 'scheduled'
            | 'in_progress'
            | 'on_hold'
            | 'completed'
            | 'cancelled';
          priority?: 'baixa' | 'media' | 'alta' | 'critica';
          scheduled_at?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          service_order_id?: string | null;
          title?: string;
          description?: string | null;
          status?:
            | 'pending'
            | 'scheduled'
            | 'in_progress'
            | 'on_hold'
            | 'completed'
            | 'cancelled';
          priority?: 'baixa' | 'media' | 'alta' | 'critica';
          scheduled_at?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          updated_at?: string;
        };
      };
      work_order_assignments: {
        Row: {
          id: string;
          tenant_id: string;
          work_order_id: string;
          person_id: string;
          role: string | null;
          assigned_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          work_order_id: string;
          person_id: string;
          role?: string | null;
          assigned_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          work_order_id?: string;
          person_id?: string;
          role?: string | null;
        };
      };
      service_acceptances: {
        Row: {
          id: string;
          tenant_id: string;
          service_order_id: string;
          accepted_by: string | null;
          accepted_at: string | null;
          signature_url: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          service_order_id: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          signature_url?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          service_order_id?: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          signature_url?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
      };
      service_executions: {
        Row: {
          id: string;
          tenant_id: string;
          service_order_id: string;
          executed_by: string | null;
          notes: string | null;
          started_at: string;
          finished_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          service_order_id: string;
          executed_by?: string | null;
          notes?: string | null;
          started_at: string;
          finished_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          service_order_id?: string;
          executed_by?: string | null;
          notes?: string | null;
          started_at?: string;
          finished_at?: string | null;
          updated_at?: string;
        };
      };
      service_occurrences: {
        Row: {
          id: string;
          tenant_id: string;
          service_order_id: string;
          title: string;
          description: string | null;
          type: string | null;
          severity: 'baixa' | 'media' | 'alta' | 'critica';
          reported_by: string | null;
          reported_at: string;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          service_order_id: string;
          title: string;
          description?: string | null;
          type?: string | null;
          severity?: 'baixa' | 'media' | 'alta' | 'critica';
          reported_by?: string | null;
          reported_at?: string;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          service_order_id?: string;
          title?: string;
          description?: string | null;
          type?: string | null;
          severity?: 'baixa' | 'media' | 'alta' | 'critica';
          reported_by?: string | null;
          reported_at?: string;
          resolved_at?: string | null;
          updated_at?: string;
        };
      };
      service_attachments: {
        Row: {
          id: string;
          tenant_id: string;
          entity_type: string;
          entity_id: string;
          file_url: string;
          file_name: string | null;
          file_size: number | null;
          mime_type: string | null;
          purpose: string | null;
          uploaded_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          entity_type: string;
          entity_id: string;
          file_url: string;
          file_name?: string | null;
          file_size?: number | null;
          mime_type?: string | null;
          purpose?: string | null;
          uploaded_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          entity_type?: string;
          entity_id?: string;
          file_url?: string;
          file_name?: string | null;
          file_size?: number | null;
          mime_type?: string | null;
          purpose?: string | null;
          uploaded_by?: string | null;
        };
      };
      customer_ratings: {
        Row: {
          id: string;
          tenant_id: string;
          service_order_id: string;
          rating: number;
          comment: string | null;
          rated_by: string | null;
          rated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          service_order_id: string;
          rating: number;
          comment?: string | null;
          rated_by?: string | null;
          rated_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          service_order_id?: string;
          rating?: number;
          comment?: string | null;
          rated_by?: string | null;
          updated_at?: string;
        };
      };
      financial_transactions: {
        Row: {
          id: string;
          tenant_id: string;
          description: string;
          category: string | null;
          type: 'income' | 'expense';
          amount: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          description: string;
          category?: string | null;
          type: 'income' | 'expense';
          amount: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          description?: string;
          category?: string | null;
          type?: 'income' | 'expense';
          amount?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      stock_movements: {
        Row: {
          id: string;
          tenant_id: string;
          product_id: string;
          quantity: number;
          movement_type: 'in' | 'out' | 'adjustment';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          product_id: string;
          quantity: number;
          movement_type: 'in' | 'out' | 'adjustment';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          product_id?: string;
          quantity?: number;
          movement_type?: 'in' | 'out' | 'adjustment';
          created_at?: string;
          updated_at?: string;
        };
      };
      support_tickets: {
        Row: {
          id: string;
          tenant_id: string;
          title: string;
          description: string | null;
          status: 'open' | 'in_progress' | 'resolved' | 'closed';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          title: string;
          description?: string | null;
          status?: 'open' | 'in_progress' | 'resolved' | 'closed';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          title?: string;
          description?: string | null;
          status?: 'open' | 'in_progress' | 'resolved' | 'closed';
          created_at?: string;
          updated_at?: string;
        };
      };
      report_definitions: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      tenant_settings: {
        Row: {
          id: string;
          tenant_id: string;
          key: string;
          value: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          key: string;
          value: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          key?: string;
          value?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      first_login_state: {
        Row: {
          person_id: string;
          must_change_password: boolean;
          terms_version: string | null;
          privacy_version: string | null;
          lgpd_consent_version: string | null;
          first_login_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          person_id: string;
          must_change_password?: boolean;
          terms_version?: string | null;
          privacy_version?: string | null;
          lgpd_consent_version?: string | null;
          first_login_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          person_id?: string;
          must_change_password?: boolean;
          terms_version?: string | null;
          privacy_version?: string | null;
          lgpd_consent_version?: string | null;
          first_login_completed?: boolean;
          welcome_completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      media_assets: {
        Row: {
          id: string;
          tenant_id: string;
          entity_type: string;
          entity_id: string;
          purpose: string;
          bucket_id: string;
          storage_path: string;
          file_url: string;
          file_name: string;
          mime_type: string;
          width: number | null;
          height: number | null;
          is_primary: boolean;
          sort_order: number;
          alt_text: string | null;
          created_at: string;
          updated_at: string;
          metadata: Record<string, unknown>;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          entity_type: string;
          entity_id: string;
          purpose?: string;
          bucket_id?: string;
          storage_path?: string;
          file_url?: string;
          file_name?: string;
          mime_type?: string;
          width?: number | null;
          height?: number | null;
          is_primary?: boolean;
          sort_order?: number;
          alt_text?: string | null;
          created_at?: string;
          updated_at?: string;
          metadata?: Record<string, unknown>;
        };
        Update: {
          tenant_id?: string;
          entity_type?: string;
          entity_id?: string;
          purpose?: string;
          bucket_id?: string;
          storage_path?: string;
          file_url?: string;
          file_name?: string;
          mime_type?: string;
          width?: number | null;
          height?: number | null;
          is_primary?: boolean;
          sort_order?: number;
          alt_text?: string | null;
          metadata?: Record<string, unknown>;
        };
      };
      legal_acceptances: {
        Row: {
          id: string;
          person_id: string;
          tenant_id: string;
          document_type: string;
          document_version: string;
          accepted_at: string;
          ip: string | null;
          user_agent: string | null;
          metadata: Record<string, unknown>;
        };
        Insert: {
          id?: string;
          person_id: string;
          tenant_id: string;
          document_type: string;
          document_version: string;
          accepted_at?: string;
          ip?: string | null;
          user_agent?: string | null;
          metadata?: Record<string, unknown>;
        };
        Update: {
          id?: string;
          person_id?: string;
          tenant_id?: string;
          document_type?: string;
          document_version?: string;
          accepted_at?: string;
          ip?: string | null;
          user_agent?: string | null;
          metadata?: Record<string, unknown>;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      person_status: 'active' | 'inactive' | 'pending';
      tenant_status: 'active' | 'inactive' | 'pending';
      company_status: 'active' | 'inactive' | 'pending';
      candidate_status: 'active' | 'inactive' | 'archived' | 'blacklisted';
      job_status: 'draft' | 'published' | 'archived' | 'hired' | 'expired';
      contract_type:
        'clt' | 'internship' | 'temporary' | 'freelance' | 'contracted' | 'cd';
      work_mode: 'onsite' | 'hybrid' | 'remote';
      application_status:
        | 'submitted'
        | 'screening'
        | 'interview'
        | 'technical_interview'
        | 'presentation'
        | 'reference_check'
        | 'offer'
        | 'hired'
        | 'rejected'
        | 'withdrawn'
        | 'on_hold';
      lead_status: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
      service_category: 'rh' | 'facilities' | 'terceirizacao' | 'candidato';
      service_status: 'active' | 'inactive';
      supplier_status: 'active' | 'inactive';
      partner_status: 'pending' | 'approved' | 'rejected';
      budget_status: 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
      talent_pool_status: 'active' | 'paused' | 'removed';
      talent_pool_source:
        | 'direct_signup'
        | 'application_rejected'
        | 'recruiter_invitation'
        | 'import'
        | 'campaign';
      consent_status: 'granted' | 'revoked' | 'expired';
    };
  };
}
