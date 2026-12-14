/**
 * Generated from the Supabase project with `supabase gen types typescript`
 * and trimmed to what the app calls: the RPCs, the enums and profiles (read by
 * middleware for the role). Regenerate after a schema change:
 *   npx supabase gen types typescript --project-id <project-ref> --schema public > lib/supabase/database.types.ts
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type NoArgs = Record<PropertyKey, never>

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1'
  }
  public: {
    Tables: {
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          last_active_at: string | null
          role: Database['public']['Enums']['app_role']
          short_name: string | null
          title: string | null
        }
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          last_active_at?: string | null
          role?: Database['public']['Enums']['app_role']
          short_name?: string | null
          title?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          last_active_at?: string | null
          role?: Database['public']['Enums']['app_role']
          short_name?: string | null
          title?: string | null
        }
        Relationships: []
      }
      // Read-only here: the grader fetches a submission's attached file
      // through these, under the caller's own row-level security.
      submissions: {
        Row: { id: string; file_id: string | null }
        Insert: { [_ in never]: never }
        Update: { [_ in never]: never }
        Relationships: []
      }
      uploads: {
        Row: { id: string; name: string; mime_type: string; object_path: string; size_kb: number; status: string }
        Insert: { [_ in never]: never }
        Update: { [_ in never]: never }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      admin_assign_trainer: { Args: { p_cohort: string; p_email: string }; Returns: Json }
      admin_cohorts: { Args: NoArgs; Returns: Json }
      admin_create_cohort: { Args: { p_name: string; p_source: string; p_starts_on: string }; Returns: Json }
      admin_rubrics: { Args: NoArgs; Returns: Json }
      admin_save_rubric_criterion: {
        Args: {
          p_track: string | null; p_id: string | null; p_key: string; p_label: string; p_weight: number; p_max_score: number
          p_required_evidence: string; p_pass_at: number; p_rules: Json; p_active: boolean
        }
        Returns: Json
      }
      admin_material: { Args: { p_track: string }; Returns: Json }
      admin_save_material: {
        Args: { p_track: string; p_id: string | null; p_week: number | null; p_title: string; p_body: string; p_active: boolean }
        Returns: Json
      }
      admin_save_reference: { Args: { p_track: string; p_week: number; p_task_position: number; p_body: string }; Returns: Json }
      admin_grading_runs: { Args: { p_limit?: number }; Returns: Json }
      trainer_grading_context: { Args: { p_id: string }; Returns: Json }
      trainer_save_grading_run: { Args: { p_id: string; p_run: Json }; Returns: Json }
      me_feedback_context: { Args: NoArgs; Returns: Json }
      me_save_feedback_run: { Args: { p_conversation: string; p_run: Json }; Returns: Json }
      admin_insights: { Args: NoArgs; Returns: Json }
      admin_overview: { Args: NoArgs; Returns: Json }
      admin_sessions: { Args: NoArgs; Returns: Json }
      admin_payments: { Args: NoArgs; Returns: Json }
      admin_shell: { Args: NoArgs; Returns: Json }
      assess_analysis: { Args: { p_visitor: string }; Returns: Json }
      assess_answer: {
        Args: { p_question_id: string; p_text: string; p_unsure?: boolean; p_visitor: string }
        Returns: Json
      }
      assess_back: { Args: { p_visitor: string }; Returns: Json }
      assess_book: { Args: { p_slot_id: string; p_visitor: string }; Returns: Json }
      assess_booking: { Args: { p_day_id?: string; p_visitor: string }; Returns: Json }
      assess_question: { Args: { p_visitor: string }; Returns: Json }
      assess_result: { Args: { p_visitor: string }; Returns: Json }
      assess_start: { Args: { p_files?: Json; p_story: string; p_visitor: string }; Returns: Json }
      me_assessment: { Args: NoArgs; Returns: Json }
      me_assessment_answers: { Args: { p_answers: Json }; Returns: Json }
      me_assistant: { Args: NoArgs; Returns: Json }
      me_assistant_ask: { Args: { p_conversation: string; p_decision: string; p_text: string }; Returns: Json }
      me_dashboard: { Args: NoArgs; Returns: Json }
      me_peers: { Args: NoArgs; Returns: Json }
      me_sessions: { Args: NoArgs; Returns: Json }
      me_step_progress: { Args: { p_delta: number; p_step: string }; Returns: Json }
      me_shell: { Args: NoArgs; Returns: Json }
      me_submissions: { Args: NoArgs; Returns: Json }
      me_submit_task: {
        Args: { p_body?: string; p_file_id?: string; p_summary: string; p_task_id: string }
        Returns: Json
      }
      me_submit_version: { Args: { p_file_id?: string; p_summary: string; p_task_id: string }; Returns: Json }
      me_tasks: { Args: { p_task?: string }; Returns: Json }
      me_update_name: { Args: { p_full_name: string }; Returns: Json }
      staff_set_session_link: { Args: { p_session: string; p_url: string }; Returns: Json }
      trainer_assistant: { Args: NoArgs; Returns: Json }
      trainer_cohort: { Args: { p_cohort?: string }; Returns: Json }
      trainer_save_rubric: { Args: { p_id: string; p_scores: Json }; Returns: Json }
      trainer_grade: { Args: { p_id: string; p_note: string; p_return?: boolean; p_score: number }; Returns: Json }
      trainer_grade_view: { Args: { p_id: string }; Returns: Json }
      trainer_queue: { Args: NoArgs; Returns: Json }
      trainer_shell: { Args: NoArgs; Returns: Json }
      trainer_submission: { Args: { p_id: string }; Returns: Json }
      upload_confirm: { Args: { p_id: string; p_visitor?: string }; Returns: Json }
      upload_pending: { Args: { p_id: string; p_visitor?: string }; Returns: Json }
      upload_reserve: {
        Args: { p_mime: string; p_name: string; p_size_kb: number; p_visitor?: string }
        Returns: Json
      }
    }
    Enums: {
      ai_state: 'open' | 'capped'
      app_role: 'student' | 'trainer' | 'admin'
      submission_state: 'draft' | 'reviewing' | 'returned' | 'graded'
      upload_status: 'pending' | 'stored'
    }
    CompositeTypes: { [_ in never]: never }
  }
}

export type RpcName = keyof Database['public']['Functions']
export type RpcArgs<N extends RpcName> = Database['public']['Functions'][N]['Args']
export type AppRole = Database['public']['Enums']['app_role']
