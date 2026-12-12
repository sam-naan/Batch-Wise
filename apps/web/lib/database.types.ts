// Generated from the hosted schema with `supabase gen types typescript` (project qmxnojqnpeqokafitkyd).
// Regenerate after every migration: npm run types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: { PostgrestVersion: '14.18' }
  public: {
    Tables: {
      answer_outdated_flags: {
        Row: {answer_id: number; created_at: string; user_id: string }
        Insert: {answer_id: number; created_at?: string; user_id: string }
        Update: {answer_id?: number; created_at?: string; user_id?: string }
        Relationships: [{ foreignKeyName: 'answer_outdated_flags_answer_id_fkey'; columns: ['answer_id']; isOneToOne: false; referencedRelation: 'answers'; referencedColumns: ['id'] }, { foreignKeyName: 'answer_outdated_flags_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }]
      }
      answer_votes: {
        Row: {answer_id: number; created_at: string; voter_id: string }
        Insert: {answer_id: number; created_at?: string; voter_id: string }
        Update: {answer_id?: number; created_at?: string; voter_id?: string }
        Relationships: [{ foreignKeyName: 'answer_votes_answer_id_fkey'; columns: ['answer_id']; isOneToOne: false; referencedRelation: 'answers'; referencedColumns: ['id'] }, { foreignKeyName: 'answer_votes_voter_id_fkey'; columns: ['voter_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }]
      }
      answers: {
        Row: {ai_assisted: boolean; author_id: string; body: string; college_id: number; created_at: string; deleted_at: string | null; id: number; is_accepted: boolean; is_faculty_verified: boolean; is_hidden: boolean; outdated_count: number; question_id: number; updated_at: string; upvotes: number }
        Insert: {ai_assisted?: boolean; author_id?: string; body: string; college_id?: number; created_at?: string; deleted_at?: string | null; id?: never; is_accepted?: boolean; is_faculty_verified?: boolean; is_hidden?: boolean; outdated_count?: number; question_id: number; updated_at?: string; upvotes?: number }
        Update: {ai_assisted?: boolean; author_id?: string; body?: string; college_id?: number; created_at?: string; deleted_at?: string | null; id?: never; is_accepted?: boolean; is_faculty_verified?: boolean; is_hidden?: boolean; outdated_count?: number; question_id?: number; updated_at?: string; upvotes?: number }
        Relationships: [{ foreignKeyName: 'answers_author_id_fkey'; columns: ['author_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'answers_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }, { foreignKeyName: 'answers_question_id_fkey'; columns: ['question_id']; isOneToOne: false; referencedRelation: 'questions'; referencedColumns: ['id'] }]
      }
      audit_log: {
        Row: {action: string; actor_id: string | null; college_id: number | null; created_at: string; id: number; meta: Json; target: string | null }
        Insert: {action: string; actor_id?: string | null; college_id?: number | null; created_at?: string; id?: never; meta?: Json; target?: string | null }
        Update: {action?: string; actor_id?: string | null; college_id?: number | null; created_at?: string; id?: never; meta?: Json; target?: string | null }
        Relationships: [{ foreignKeyName: 'audit_log_actor_id_fkey'; columns: ['actor_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'audit_log_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }]
      }
      colleges: {
        Row: {created_at: string; email_domain: string | null; id: number; name: string; roll_pattern: string | null; settings: Json; slug: string }
        Insert: {created_at?: string; email_domain?: string | null; id?: never; name: string; roll_pattern?: string | null; settings?: Json; slug: string }
        Update: {created_at?: string; email_domain?: string | null; id?: never; name?: string; roll_pattern?: string | null; settings?: Json; slug?: string }
        Relationships: []
      }
      connections: {
        Row: {addressee_id: string; created_at: string; id: number; requester_id: string; responded_at: string | null; status: string }
        Insert: {addressee_id: string; created_at?: string; id?: never; requester_id: string; responded_at?: string | null; status?: string }
        Update: {addressee_id?: string; created_at?: string; id?: never; requester_id?: string; responded_at?: string | null; status?: string }
        Relationships: [{ foreignKeyName: 'connections_addressee_id_fkey'; columns: ['addressee_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'connections_requester_id_fkey'; columns: ['requester_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }]
      }
      departments: {
        Row: {code: string; college_id: number; id: number; name: string }
        Insert: {code: string; college_id: number; id?: never; name: string }
        Update: {code?: string; college_id?: number; id?: never; name?: string }
        Relationships: [{ foreignKeyName: 'departments_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }]
      }
      notifications: {
        Row: {created_at: string; id: number; payload: Json; read_at: string | null; type: string; user_id: string }
        Insert: {created_at?: string; id?: never; payload?: Json; read_at?: string | null; type: string; user_id: string }
        Update: {created_at?: string; id?: never; payload?: Json; read_at?: string | null; type?: string; user_id?: string }
        Relationships: [{ foreignKeyName: 'notifications_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }]
      }
      opportunities: {
        Row: {apply_url: string | null; author_id: string; body: string | null; college_id: number; created_at: string; deadline: string | null; department_id: number | null; expires_at: string; id: number; is_hidden: boolean; title: string; type: Database['public']['Enums']['opp_type'] }
        Insert: {apply_url?: string | null; author_id?: string; body?: string | null; college_id?: number; created_at?: string; deadline?: string | null; department_id?: number | null; expires_at?: string; id?: never; is_hidden?: boolean; title: string; type: Database['public']['Enums']['opp_type'] }
        Update: {apply_url?: string | null; author_id?: string; body?: string | null; college_id?: number; created_at?: string; deadline?: string | null; department_id?: number | null; expires_at?: string; id?: never; is_hidden?: boolean; title?: string; type?: Database['public']['Enums']['opp_type'] }
        Relationships: [{ foreignKeyName: 'opportunities_author_id_fkey'; columns: ['author_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'opportunities_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }, { foreignKeyName: 'opportunities_department_id_fkey'; columns: ['department_id']; isOneToOne: false; referencedRelation: 'departments'; referencedColumns: ['id'] }]
      }
      point_events: {
        Row: {actor_id: string | null; answer_id: number | null; college_id: number; created_at: string; id: number; kind: string; points: number; profile_id: string; semester_key: string; source_kind: string | null }
        Insert: {actor_id?: string | null; answer_id?: number | null; college_id: number; created_at?: string; id?: never; kind: string; points: number; profile_id: string; semester_key: string; source_kind?: string | null }
        Update: {actor_id?: string | null; answer_id?: number | null; college_id?: number; created_at?: string; id?: never; kind?: string; points?: number; profile_id?: string; semester_key?: string; source_kind?: string | null }
        Relationships: [{ foreignKeyName: 'point_events_actor_id_fkey'; columns: ['actor_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'point_events_answer_id_fkey'; columns: ['answer_id']; isOneToOne: false; referencedRelation: 'answers'; referencedColumns: ['id'] }, { foreignKeyName: 'point_events_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }, { foreignKeyName: 'point_events_profile_id_fkey'; columns: ['profile_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }]
      }
      profile_subjects: {
        Row: {can_help: boolean; profile_id: string; subject_id: number }
        Insert: {can_help?: boolean; profile_id: string; subject_id: number }
        Update: {can_help?: boolean; profile_id?: string; subject_id?: number }
        Relationships: [{ foreignKeyName: 'profile_subjects_profile_id_fkey'; columns: ['profile_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'profile_subjects_subject_id_fkey'; columns: ['subject_id']; isOneToOne: false; referencedRelation: 'subjects'; referencedColumns: ['id'] }]
      }
      profiles: {
        Row: {avatar_path: string | null; bio: string | null; college_id: number; created_at: string; department_id: number | null; display_name: string; id: string; join_year: number; last_active_at: string; public_roll_no: string | null; restricted_until: string | null; role: Database['public']['Enums']['app_role']; roll_no: string; roster_id: number | null; show_roll_no: boolean; updated_at: string }
        Insert: {avatar_path?: string | null; bio?: string | null; college_id: number; created_at?: string; department_id?: number | null; display_name: string; id: string; join_year: number; last_active_at?: string; public_roll_no?: string | null; restricted_until?: string | null; role?: Database['public']['Enums']['app_role']; roll_no: string; roster_id?: number | null; show_roll_no?: boolean; updated_at?: string }
        Update: {avatar_path?: string | null; bio?: string | null; college_id?: number; created_at?: string; department_id?: number | null; display_name?: string; id?: string; join_year?: number; last_active_at?: string; public_roll_no?: string | null; restricted_until?: string | null; role?: Database['public']['Enums']['app_role']; roll_no?: string; roster_id?: number | null; show_roll_no?: boolean; updated_at?: string }
        Relationships: [{ foreignKeyName: 'profiles_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }, { foreignKeyName: 'profiles_department_id_fkey'; columns: ['department_id']; isOneToOne: false; referencedRelation: 'departments'; referencedColumns: ['id'] }, { foreignKeyName: 'profiles_roster_id_fkey'; columns: ['roster_id']; isOneToOne: true; referencedRelation: 'roster'; referencedColumns: ['id'] }]
      }
      question_routes: {
        Row: {created_at: string; mentor_id: string; notified_at: string | null; question_id: number; score: number }
        Insert: {created_at?: string; mentor_id: string; notified_at?: string | null; question_id: number; score: number }
        Update: {created_at?: string; mentor_id?: string; notified_at?: string | null; question_id?: number; score?: number }
        Relationships: [{ foreignKeyName: 'question_routes_mentor_id_fkey'; columns: ['mentor_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'question_routes_question_id_fkey'; columns: ['question_id']; isOneToOne: false; referencedRelation: 'questions'; referencedColumns: ['id'] }]
      }
      questions: {
        Row: {accepted_answer_id: number | null; answer_count: number; author_id: string; body: string | null; college_id: number; created_at: string; deleted_at: string | null; embedding: string | null; id: number; is_anonymous: boolean; is_hidden: boolean; public_author_id: string | null; search: unknown; semester: number | null; status: Database['public']['Enums']['question_status']; subject_id: number | null; title: string; updated_at: string; view_count: number }
        Insert: {accepted_answer_id?: number | null; answer_count?: number; author_id?: string; body?: string | null; college_id?: number; created_at?: string; deleted_at?: string | null; embedding?: string | null; id?: never; is_anonymous?: boolean; is_hidden?: boolean; public_author_id?: string | null; search?: unknown; semester?: number | null; status?: Database['public']['Enums']['question_status']; subject_id?: number | null; title: string; updated_at?: string; view_count?: number }
        Update: {accepted_answer_id?: number | null; answer_count?: number; author_id?: string; body?: string | null; college_id?: number; created_at?: string; deleted_at?: string | null; embedding?: string | null; id?: never; is_anonymous?: boolean; is_hidden?: boolean; public_author_id?: string | null; search?: unknown; semester?: number | null; status?: Database['public']['Enums']['question_status']; subject_id?: number | null; title?: string; updated_at?: string; view_count?: number }
        Relationships: [{ foreignKeyName: 'questions_accepted_answer_fk'; columns: ['accepted_answer_id']; isOneToOne: false; referencedRelation: 'answers'; referencedColumns: ['id'] }, { foreignKeyName: 'questions_author_id_fkey'; columns: ['author_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'questions_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }, { foreignKeyName: 'questions_public_author_id_fkey'; columns: ['public_author_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'questions_subject_id_fkey'; columns: ['subject_id']; isOneToOne: false; referencedRelation: 'subjects'; referencedColumns: ['id'] }]
      }
      reports: {
        Row: {college_id: number; created_at: string; details: string | null; id: number; reason: string; reporter_id: string; reviewed_at: string | null; reviewed_by: string | null; status: Database['public']['Enums']['report_status']; target_id: string; target_type: string }
        Insert: {college_id: number; created_at?: string; details?: string | null; id?: never; reason: string; reporter_id: string; reviewed_at?: string | null; reviewed_by?: string | null; status?: Database['public']['Enums']['report_status']; target_id: string; target_type: string }
        Update: {college_id?: number; created_at?: string; details?: string | null; id?: never; reason?: string; reporter_id?: string; reviewed_at?: string | null; reviewed_by?: string | null; status?: Database['public']['Enums']['report_status']; target_id?: string; target_type?: string }
        Relationships: [{ foreignKeyName: 'reports_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }, { foreignKeyName: 'reports_reporter_id_fkey'; columns: ['reporter_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }, { foreignKeyName: 'reports_reviewed_by_fkey'; columns: ['reviewed_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] }]
      }
      roster: {
        Row: {activated_at: string | null; college_email: string | null; college_id: number; created_at: string; department_id: number | null; full_name: string; id: number; join_year: number; roll_no: string; status: string }
        Insert: {activated_at?: string | null; college_email?: string | null; college_id: number; created_at?: string; department_id?: number | null; full_name: string; id?: never; join_year: number; roll_no: string; status?: string }
        Update: {activated_at?: string | null; college_email?: string | null; college_id?: number; created_at?: string; department_id?: number | null; full_name?: string; id?: never; join_year?: number; roll_no?: string; status?: string }
        Relationships: [{ foreignKeyName: 'roster_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }, { foreignKeyName: 'roster_department_id_fkey'; columns: ['department_id']; isOneToOne: false; referencedRelation: 'departments'; referencedColumns: ['id'] }]
      }
      subjects: {
        Row: {code: string | null; college_id: number; department_id: number | null; id: number; kind: string; name: string; semester: number | null }
        Insert: {code?: string | null; college_id: number; department_id?: number | null; id?: never; kind?: string; name: string; semester?: number | null }
        Update: {code?: string | null; college_id?: number; department_id?: number | null; id?: never; kind?: string; name?: string; semester?: number | null }
        Relationships: [{ foreignKeyName: 'subjects_college_id_fkey'; columns: ['college_id']; isOneToOne: false; referencedRelation: 'colleges'; referencedColumns: ['id'] }, { foreignKeyName: 'subjects_department_id_fkey'; columns: ['department_id']; isOneToOne: false; referencedRelation: 'departments'; referencedColumns: ['id'] }]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      accept_answer: { Args: { p_answer_id: number }; Returns: Json }
      delete_answer: { Args: { p_answer_id: number }; Returns: undefined }
      delete_question: { Args: { p_question_id: number }; Returns: undefined }
      faculty_verify: { Args: { p_answer_id: number; p_on: boolean }; Returns: undefined }
      flag_outdated: { Args: { p_answer_id: number; p_on: boolean }; Returns: Json }
      get_admin_stats: { Args: never; Returns: Json }
      get_for_you: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          answer_count: number
          created_at: string
          id: number
          is_anonymous: boolean
          routed: boolean
          score: number
          semester: number
          status: Database['public']['Enums']['question_status']
          subject_id: number
          title: string
        }[]
      }
      get_leaderboard: {
        Args: { p_department_id?: number; p_join_year?: number; p_limit?: number; p_scope?: string }
        Returns: {
          accepted_count: number
          avatar_path: string
          department_code: string
          display_name: string
          is_me: boolean
          join_year: number
          points: number
          profile_id: string
          rank: number
          role: Database['public']['Enums']['app_role']
        }[]
      }
      get_connection_state: { Args: { p_profile: string }; Returns: string }
      manage_connection: { Args: { p_profile: string; p_action: string }; Returns: string }
      connection_count: { Args: { p_profile: string }; Returns: number }
      list_connections: {
        Args: never
        Returns: {
          avatar_path: string | null
          created_at: string
          department_name: string | null
          display_name: string
          join_year: number
          profile_id: string
          relation: string
          role: Database['public']['Enums']['app_role']
        }[]
      }
      get_my_profile: { Args: never; Returns: Json }
      get_profile_stats: { Args: { p_profile: string }; Returns: Json }
      get_report_queue: {
        Args: never
        Returns: {
          author_id: string
          author_join_year: number
          author_name: string
          author_restricted_until: string
          author_roll_no: string
          content_body: string
          content_title: string
          details: string[]
          first_reported_at: string
          is_hidden: boolean
          question_id: number
          reasons: string[]
          report_count: number
          target_id: string
          target_type: string
          urgent: boolean
        }[]
      }
      get_roster_page: {
        Args: { p_limit?: number; p_search?: string }
        Returns: {
          activated_at: string
          college_email: string
          created_at: string
          department_code: string
          full_name: string
          id: number
          join_year: number
          roll_no: string
          status: string
        }[]
      }
      import_roster: { Args: { p_rows: Json }; Returns: Json }
      is_my_question: { Args: { p_question_id: number }; Returns: boolean }
      match_questions: {
        Args: { exclude_id?: number; match_count?: number; query_embedding: string; query_text?: string }
        Returns: {
          answer_count: number
          id: number
          similarity: number
          status: Database['public']['Enums']['question_status']
          title: string
        }[]
      }
      moderate: {
        Args: { p_action: string; p_note?: string; p_target_id: string; p_target_type: string }
        Returns: undefined
      }
      report_content: {
        Args: { p_details?: string; p_reason: string; p_target_id: string; p_target_type: string }
        Returns: number
      }
      search_questions: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_q?: string
          p_semester?: number
          p_status?: string
          p_subject_id?: number
          p_year?: number
        }
        Returns: {
          answer_count: number
          created_at: string
          excerpt: string
          id: number
          is_anonymous: boolean
          public_author_id: string
          rank: number
          semester: number
          status: Database['public']['Enums']['question_status']
          subject_id: number
          title: string
        }[]
      }
      set_user_role: {
        Args: { p_profile: string; p_role: Database['public']['Enums']['app_role'] }
        Returns: undefined
      }
      vote_answer: { Args: { p_answer_id: number; p_on: boolean }; Returns: Json }
    }
    Enums: {
      app_role: 'student' | 'alumni' | 'moderator' | 'faculty' | 'dept_admin' | 'college_admin' | 'super_admin'
      opp_type:
        | 'internship_referral'
        | 'hackathon_team'
        | 'club_recruitment'
        | 'project_help'
        | 'event_volunteers'
        | 'other'
      question_status: 'open' | 'solved' | 'closed'
      report_status: 'open' | 'actioned' | 'dismissed'
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type PublicSchema = Database['public']
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update']
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T]
export type Functions<T extends keyof PublicSchema['Functions']> = PublicSchema['Functions'][T]
