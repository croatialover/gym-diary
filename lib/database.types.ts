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
      profiles: {
        Row: {
          id: string;
          updated_at: string;
          display_name: string;
          guidance_completed: string[];
          weight_unit: "kg" | "lb";
        };
        Insert: {
          id: string;
          updated_at?: string;
          display_name?: string;
          guidance_completed?: string[];
          weight_unit?: "kg" | "lb";
        };
        Update: {
          id?: string;
          updated_at?: string;
          display_name?: string;
          guidance_completed?: string[];
          weight_unit?: "kg" | "lb";
        };
        Relationships: [];
      };
      exercises: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string;
          exercise_type: "compound" | "isolation" | "calisthenic";
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          category: string;
          exercise_type: "compound" | "isolation" | "calisthenic";
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          category?: string;
          exercise_type?: "compound" | "isolation" | "calisthenic";
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      workout_logs: {
        Row: {
          id: string;
          user_id: string;
          exercise_id: string;
          weight: number;
          reps: number;
          sets: number;
          date: string;
          estimated_1rm: number;
          created_at: string;
          workout_session_id: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          exercise_id: string;
          weight: number;
          reps: number;
          sets?: number;
          date?: string;
          estimated_1rm: number;
          created_at?: string;
          workout_session_id?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          exercise_id?: string;
          weight?: number;
          reps?: number;
          sets?: number;
          date?: string;
          estimated_1rm?: number;
          created_at?: string;
          workout_session_id?: string | null;
        };
        Relationships: [];
      };
      workout_sessions: {
        Row: {
          id: string;
          user_id: string;
          plan_day_id: string | null;
          plan_day_name: string;
          status: string;
          started_at: string;
          finished_at: string | null;
          duration_seconds: number | null;
          rest_timer_enabled: boolean;
          rest_seconds: number;
          draft_state: Json;
          total_sets: number | null;
          total_volume_kg: number | null;
          workout_date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_day_id?: string | null;
          plan_day_name: string;
          status?: string;
          started_at?: string;
          finished_at?: string | null;
          duration_seconds?: number | null;
          rest_timer_enabled?: boolean;
          rest_seconds?: number;
          draft_state?: Json;
          total_sets?: number | null;
          total_volume_kg?: number | null;
          workout_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan_day_id?: string | null;
          plan_day_name?: string;
          status?: string;
          started_at?: string;
          finished_at?: string | null;
          duration_seconds?: number | null;
          rest_timer_enabled?: boolean;
          rest_seconds?: number;
          draft_state?: Json;
          total_sets?: number | null;
          total_volume_kg?: number | null;
          workout_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      training_plans: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      plan_days: {
        Row: {
          id: string;
          plan_id: string;
          name: string;
          focus_muscles: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          plan_id: string;
          name: string;
          focus_muscles?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          plan_id?: string;
          name?: string;
          focus_muscles?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      plan_day_exercises: {
        Row: {
          id: string;
          plan_day_id: string;
          exercise_id: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          plan_day_id: string;
          exercise_id: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          plan_day_id?: string;
          exercise_id?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
