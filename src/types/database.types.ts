export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProjectStatus = 'backlog' | 'active' | 'paused' | 'completed';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type CategoryType = 'income' | 'expense';
export type ProfileThemePreference =
  | 'light'
  | 'dark'
  | 'system'
  | 'default'
  | 'stone'
  | 'monsoon-garden'
  | 'monsoon-night'
  | 'monsoon'
  | 'crimson-cream'
  | 'crimson-dark'
  | 'crimson-light'
  | 'spatial-glass'
  | 'risograph'
  | 'nordic'
  | 'nordic-ceramic'
  | 'tui'
  | 'terminal'
  | 'tactile';
export type AssignmentStatus =
  | 'not_started'
  | 'in_progress'
  | 'submission_pending'
  | 'submitted'
  | 'graded';

export interface Database {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          slug: string;
          description: string | null;
          status: ProjectStatus;
          start_date: string | null;
          target_date: string | null;
          priority: number;
          budget: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          slug: string;
          description?: string | null;
          status?: ProjectStatus;
          start_date?: string | null;
          target_date?: string | null;
          priority?: number;
          budget?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          slug?: string;
          description?: string | null;
          status?: ProjectStatus;
          start_date?: string | null;
          target_date?: string | null;
          priority?: number;
          budget?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          title: string;
          description: string | null;
          is_completed: boolean;
          in_progress?: boolean;
          estimated_minutes?: number | null;
          due_date: string | null;
          priority: number;
          sort_order: number;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          title: string;
          description?: string | null;
          is_completed?: boolean;
          in_progress?: boolean;
          estimated_minutes?: number | null;
          due_date?: string | null;
          priority?: number;
          sort_order?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          project_id?: string | null;
          title?: string;
          description?: string | null;
          is_completed?: boolean;
          in_progress?: boolean;
          estimated_minutes?: number | null;
          due_date?: string | null;
          priority?: number;
          sort_order?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_project_id_fkey";
            columns: ["project_id"];
            referencedRelation: "projects";
            referencedColumns: ["id"];
          }
        ];
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: CategoryType;
          color: string | null;
          monthly_budget: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type: CategoryType;
          color?: string | null;
          monthly_budget?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          type?: CategoryType;
          color?: string | null;
          monthly_budget?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          category_id: string | null;
          amount: number;
          type: TransactionType;
          description: string;
          date: string;
          payee_or_source: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          category_id?: string | null;
          amount: number;
          type: TransactionType;
          description: string;
          date?: string;
          payee_or_source?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          project_id?: string | null;
          category_id?: string | null;
          amount?: number;
          type?: TransactionType;
          description?: string;
          date?: string;
          payee_or_source?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_project_id_fkey";
            columns: ["project_id"];
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_category_id_fkey";
            columns: ["category_id"];
            referencedRelation: "categories";
            referencedColumns: ["id"];
          }
        ];
      };
      notes: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          title: string;
          content: string;
          tags: Json;
          is_pinned: boolean;
          is_archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          title?: string;
          content?: string;
          tags?: Json;
          is_pinned?: boolean;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          project_id?: string | null;
          title?: string;
          content?: string;
          tags?: Json;
          is_pinned?: boolean;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notes_project_id_fkey";
            columns: ["project_id"];
            referencedRelation: "projects";
            referencedColumns: ["id"];
          }
        ];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url?: string | null;
          theme_preference: ProfileThemePreference;
          currency_symbol: string;
          monthly_allowance_goal?: number;
          monthly_allowance_target: number;
          timezone?: string | null;
          daily_focus_goal_minutes?: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          theme_preference?: ProfileThemePreference;
          currency_symbol?: string;
          monthly_allowance_goal?: number;
          monthly_allowance_target?: number;
          timezone?: string | null;
          daily_focus_goal_minutes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          theme_preference?: ProfileThemePreference;
          currency_symbol?: string;
          monthly_allowance_goal?: number;
          monthly_allowance_target?: number;
          timezone?: string | null;
          daily_focus_goal_minutes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      assignments: {
        Row: {
          id: string;
          user_id: string;
          project_id: string | null;
          subject: string;
          title: string;
          due_date: string | null;
          estimated_minutes?: number | null;
          status: AssignmentStatus;
          marks_achieved: number | null;
          total_marks: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          subject: string;
          title: string;
          due_date?: string | null;
          estimated_minutes?: number | null;
          status?: AssignmentStatus;
          marks_achieved?: number | null;
          total_marks?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          project_id?: string | null;
          subject?: string;
          title?: string;
          due_date?: string | null;
          estimated_minutes?: number | null;
          status?: AssignmentStatus;
          marks_achieved?: number | null;
          total_marks?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      habit_logs: {
        Row: {
          id: string;
          habit_id: string;
          user_id: string | null;
          date: string;
          is_completed: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          habit_id: string;
          user_id?: string | null;
          date: string;
          is_completed?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          habit_id?: string;
          user_id?: string | null;
          date?: string;
          is_completed?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      focus_sessions: {
        Row: {
          id: string;
          user_id: string;
          client_session_id: string;
          task_id: string | null;
          project_id: string | null;
          duration_seconds: number;
          started_at: string;
          ended_at: string;
          mode: 'pomodoro' | 'short-break' | 'long-break' | 'stopwatch' | 'deep-work';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          client_session_id: string;
          task_id?: string | null;
          project_id?: string | null;
          duration_seconds: number;
          started_at: string;
          ended_at: string;
          mode: 'pomodoro' | 'short-break' | 'long-break' | 'stopwatch' | 'deep-work';
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          client_session_id?: string;
          task_id?: string | null;
          project_id?: string | null;
          duration_seconds?: number;
          started_at?: string;
          ended_at?: string;
          mode?: 'pomodoro' | 'short-break' | 'long-break' | 'stopwatch' | 'deep-work';
          created_at?: string;
        };
        Relationships: [];
      };
      daily_check_ins: {
        Row: {
          id: string;
          user_id: string;
          check_in_date: string;
          mood: 'exhausted' | 'tough' | 'neutral' | 'good' | 'great';
          reflection_text: string | null;
          finished_task_titles: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          check_in_date: string;
          mood: 'exhausted' | 'tough' | 'neutral' | 'good' | 'great';
          reflection_text?: string | null;
          finished_task_titles?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          check_in_date?: string;
          mood?: 'exhausted' | 'tough' | 'neutral' | 'good' | 'great';
          reflection_text?: string | null;
          finished_task_titles?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      streak_freeze_logs: {
        Row: {
          id: string;
          user_id: string;
          freeze_date: string;
          used_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          freeze_date: string;
          used_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          freeze_date?: string;
          used_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: void;
      };
      promote_to_project: {
        Args: {
          p_note_id: string;
          p_title: string;
          p_slug: string;
          p_description: string | null;
          p_priority: number;
          p_budget: number;
          p_initial_tasks: { title: string }[];
        };
        Returns: {
          project_id: string;
          slug: string;
          tasks_created: number;
        };
      };
    };
    Enums: {
      assignment_status: AssignmentStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

// Convenience Type Helpers
export type Project = Database['public']['Tables']['projects']['Row'];
export type InsertProject = Database['public']['Tables']['projects']['Insert'];
export type UpdateProject = Database['public']['Tables']['projects']['Update'];

export type Task = Database['public']['Tables']['tasks']['Row'];
export type InsertTask = Database['public']['Tables']['tasks']['Insert'];
export type UpdateTask = Database['public']['Tables']['tasks']['Update'];

export type Category = Database['public']['Tables']['categories']['Row'];
export type InsertCategory = Database['public']['Tables']['categories']['Insert'];
export type UpdateCategory = Database['public']['Tables']['categories']['Update'];

export type Transaction = Database['public']['Tables']['transactions']['Row'];
export type InsertTransaction = Database['public']['Tables']['transactions']['Insert'];
export type UpdateTransaction = Database['public']['Tables']['transactions']['Update'];

export type Note = Database['public']['Tables']['notes']['Row'];
export type InsertNote = Database['public']['Tables']['notes']['Insert'];
export type UpdateNote = Database['public']['Tables']['notes']['Update'];

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type InsertProfile = Database['public']['Tables']['profiles']['Insert'];
export type UpdateProfile = Database['public']['Tables']['profiles']['Update'];

export type Assignment = Database['public']['Tables']['assignments']['Row'];
export type InsertAssignment = Database['public']['Tables']['assignments']['Insert'];
export type UpdateAssignment = Database['public']['Tables']['assignments']['Update'];

export type Habit = Database['public']['Tables']['habits']['Row'];
export type InsertHabit = Database['public']['Tables']['habits']['Insert'];
export type UpdateHabit = Database['public']['Tables']['habits']['Update'];

export type HabitLog = Database['public']['Tables']['habit_logs']['Row'];
export type InsertHabitLog = Database['public']['Tables']['habit_logs']['Insert'];
export type UpdateHabitLog = Database['public']['Tables']['habit_logs']['Update'];

export type FocusSessionRow = Database['public']['Tables']['focus_sessions']['Row'];
export type InsertFocusSessionRow = Database['public']['Tables']['focus_sessions']['Insert'];
export type UpdateFocusSessionRow = Database['public']['Tables']['focus_sessions']['Update'];

export type DailyCheckInRow = Database['public']['Tables']['daily_check_ins']['Row'];
export type InsertDailyCheckInRow = Database['public']['Tables']['daily_check_ins']['Insert'];
export type UpdateDailyCheckInRow = Database['public']['Tables']['daily_check_ins']['Update'];

export type StreakFreezeLogRow = Database['public']['Tables']['streak_freeze_logs']['Row'];
export type InsertStreakFreezeLogRow = Database['public']['Tables']['streak_freeze_logs']['Insert'];
export type UpdateStreakFreezeLogRow = Database['public']['Tables']['streak_freeze_logs']['Update'];
