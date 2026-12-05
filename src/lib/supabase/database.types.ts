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
      conversations: {
        Row: {
          created_at: string;
          id: string;
          last_message_at: string | null;
          member_id: string;
          trainer_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          last_message_at?: string | null;
          member_id: string;
          trainer_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          last_message_at?: string | null;
          member_id?: string;
          trainer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_trainer_id_fkey";
            columns: ["trainer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      intake_responses: {
        Row: {
          created_at: string;
          days_per_week: number | null;
          equipment: string[];
          experience: Database["public"]["Enums"]["experience_level"];
          goals: string[];
          health_acknowledged_at: string | null;
          injuries: string | null;
          member_id: string;
          notes: string | null;
          pregnant_or_postpartum: boolean;
          session_minutes: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          days_per_week?: number | null;
          equipment?: string[];
          experience?: Database["public"]["Enums"]["experience_level"];
          goals?: string[];
          health_acknowledged_at?: string | null;
          injuries?: string | null;
          member_id: string;
          notes?: string | null;
          pregnant_or_postpartum?: boolean;
          session_minutes?: number | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          days_per_week?: number | null;
          equipment?: string[];
          experience?: Database["public"]["Enums"]["experience_level"];
          goals?: string[];
          health_acknowledged_at?: string | null;
          injuries?: string | null;
          member_id?: string;
          notes?: string | null;
          pregnant_or_postpartum?: boolean;
          session_minutes?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "intake_responses_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          conversation_id: string;
          created_at: string;
          id: string;
          notified_at: string | null;
          read_at: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          conversation_id: string;
          created_at?: string;
          id?: string;
          notified_at?: string | null;
          read_at?: string | null;
          sender_id: string;
        };
        Update: {
          body?: string;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          notified_at?: string | null;
          read_at?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          assigned_trainer_id: string | null;
          avatar_url: string | null;
          created_at: string;
          full_name: string | null;
          id: string;
          onboarded_at: string | null;
          role: Database["public"]["Enums"]["user_role"];
          suggested_trainer_id: string | null;
          tier: Database["public"]["Enums"]["access_tier"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_trainer_id?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id: string;
          onboarded_at?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          suggested_trainer_id?: string | null;
          tier?: Database["public"]["Enums"]["access_tier"];
          updated_at?: string;
        };
        Update: {
          assigned_trainer_id?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          onboarded_at?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          suggested_trainer_id?: string | null;
          tier?: Database["public"]["Enums"]["access_tier"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_assigned_trainer_id_fkey";
            columns: ["assigned_trainer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profiles_suggested_trainer_id_fkey";
            columns: ["suggested_trainer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      program_day_workouts: {
        Row: {
          position: number;
          program_day_id: string;
          workout_id: string;
        };
        ComputedFields: never;
        Insert: {
          position?: number;
          program_day_id: string;
          workout_id: string;
        };
        Update: {
          position?: number;
          program_day_id?: string;
          workout_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "program_day_workouts_program_day_id_fkey";
            columns: ["program_day_id"];
            isOneToOne: false;
            referencedRelation: "program_days";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_day_workouts_workout_id_fkey";
            columns: ["workout_id"];
            isOneToOne: false;
            referencedRelation: "workouts";
            referencedColumns: ["id"];
          },
        ];
      };
      program_days: {
        Row: {
          day_number: number;
          id: string;
          is_rest_day: boolean;
          notes: string | null;
          program_id: string;
          title: string;
          week_number: number;
        };
        ComputedFields: never;
        Insert: {
          day_number: number;
          id?: string;
          is_rest_day?: boolean;
          notes?: string | null;
          program_id: string;
          title: string;
          week_number: number;
        };
        Update: {
          day_number?: number;
          id?: string;
          is_rest_day?: boolean;
          notes?: string | null;
          program_id?: string;
          title?: string;
          week_number?: number;
        };
        Relationships: [
          {
            foreignKeyName: "program_days_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      program_enrollments: {
        Row: {
          completed_at: string | null;
          created_at: string;
          id: string;
          member_id: string;
          program_id: string;
          started_on: string;
          status: Database["public"]["Enums"]["enrollment_status"];
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          member_id: string;
          program_id: string;
          started_on?: string;
          status?: Database["public"]["Enums"]["enrollment_status"];
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          member_id?: string;
          program_id?: string;
          started_on?: string;
          status?: Database["public"]["Enums"]["enrollment_status"];
        };
        Relationships: [
          {
            foreignKeyName: "program_enrollments_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_enrollments_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
        ];
      };
      programs: {
        Row: {
          cover_image_url: string | null;
          created_at: string;
          description: string | null;
          difficulty: Database["public"]["Enums"]["experience_level"];
          duration_weeks: number;
          id: string;
          is_published: boolean;
          published_at: string | null;
          required_tier: Database["public"]["Enums"]["access_tier"];
          slug: string;
          title: string;
          trainer_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cover_image_url?: string | null;
          created_at?: string;
          description?: string | null;
          difficulty?: Database["public"]["Enums"]["experience_level"];
          duration_weeks: number;
          id?: string;
          is_published?: boolean;
          published_at?: string | null;
          required_tier?: Database["public"]["Enums"]["access_tier"];
          slug: string;
          title: string;
          trainer_id: string;
          updated_at?: string;
        };
        Update: {
          cover_image_url?: string | null;
          created_at?: string;
          description?: string | null;
          difficulty?: Database["public"]["Enums"]["experience_level"];
          duration_weeks?: number;
          id?: string;
          is_published?: boolean;
          published_at?: string | null;
          required_tier?: Database["public"]["Enums"]["access_tier"];
          slug?: string;
          title?: string;
          trainer_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "programs_trainer_id_fkey";
            columns: ["trainer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tags: {
        Row: {
          category: Database["public"]["Enums"]["tag_category"];
          id: string;
          label: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          category: Database["public"]["Enums"]["tag_category"];
          id?: string;
          label: string;
          slug: string;
        };
        Update: {
          category?: Database["public"]["Enums"]["tag_category"];
          id?: string;
          label?: string;
          slug?: string;
        };
        Relationships: [];
      };
      trainer_profiles: {
        Row: {
          accepting_members: boolean;
          bio: string | null;
          certifications: string[];
          created_at: string;
          display_name: string;
          photo_url: string | null;
          profile_id: string;
          specialties: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          accepting_members?: boolean;
          bio?: string | null;
          certifications?: string[];
          created_at?: string;
          display_name: string;
          photo_url?: string | null;
          profile_id: string;
          specialties?: string[];
          updated_at?: string;
        };
        Update: {
          accepting_members?: boolean;
          bio?: string | null;
          certifications?: string[];
          created_at?: string;
          display_name?: string;
          photo_url?: string | null;
          profile_id?: string;
          specialties?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "trainer_profiles_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_logs: {
        Row: {
          completed_at: string;
          created_at: string;
          duration_minutes: number | null;
          effort: number | null;
          id: string;
          member_id: string;
          notes: string | null;
          program_day_id: string | null;
          workout_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string;
          created_at?: string;
          duration_minutes?: number | null;
          effort?: number | null;
          id?: string;
          member_id: string;
          notes?: string | null;
          program_day_id?: string | null;
          workout_id?: string | null;
        };
        Update: {
          completed_at?: string;
          created_at?: string;
          duration_minutes?: number | null;
          effort?: number | null;
          id?: string;
          member_id?: string;
          notes?: string | null;
          program_day_id?: string | null;
          workout_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "workout_logs_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_logs_program_day_id_fkey";
            columns: ["program_day_id"];
            isOneToOne: false;
            referencedRelation: "program_days";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_logs_workout_id_fkey";
            columns: ["workout_id"];
            isOneToOne: false;
            referencedRelation: "workouts";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_tags: {
        Row: {
          tag_id: string;
          workout_id: string;
        };
        ComputedFields: never;
        Insert: {
          tag_id: string;
          workout_id: string;
        };
        Update: {
          tag_id?: string;
          workout_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_tags_workout_id_fkey";
            columns: ["workout_id"];
            isOneToOne: false;
            referencedRelation: "workouts";
            referencedColumns: ["id"];
          },
        ];
      };
      workouts: {
        Row: {
          created_at: string;
          description: string | null;
          difficulty: Database["public"]["Enums"]["experience_level"];
          duration_minutes: number | null;
          id: string;
          is_published: boolean;
          mux_asset_id: string | null;
          mux_playback_id: string | null;
          mux_upload_id: string | null;
          published_at: string | null;
          required_tier: Database["public"]["Enums"]["access_tier"];
          thumbnail_url: string | null;
          title: string;
          trainer_id: string;
          updated_at: string;
          video_status: Database["public"]["Enums"]["video_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          difficulty?: Database["public"]["Enums"]["experience_level"];
          duration_minutes?: number | null;
          id?: string;
          is_published?: boolean;
          mux_asset_id?: string | null;
          mux_playback_id?: string | null;
          mux_upload_id?: string | null;
          published_at?: string | null;
          required_tier?: Database["public"]["Enums"]["access_tier"];
          thumbnail_url?: string | null;
          title: string;
          trainer_id: string;
          updated_at?: string;
          video_status?: Database["public"]["Enums"]["video_status"];
        };
        Update: {
          created_at?: string;
          description?: string | null;
          difficulty?: Database["public"]["Enums"]["experience_level"];
          duration_minutes?: number | null;
          id?: string;
          is_published?: boolean;
          mux_asset_id?: string | null;
          mux_playback_id?: string | null;
          mux_upload_id?: string | null;
          published_at?: string | null;
          required_tier?: Database["public"]["Enums"]["access_tier"];
          thumbnail_url?: string | null;
          title?: string;
          trainer_id?: string;
          updated_at?: string;
          video_status?: Database["public"]["Enums"]["video_status"];
        };
        Relationships: [
          {
            foreignKeyName: "workouts_trainer_id_fkey";
            columns: ["trainer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["user_role"];
      };
      current_streak: { Args: { tz?: string }; Returns: number };
      has_tier: {
        Args: { required: Database["public"]["Enums"]["access_tier"] };
        Returns: boolean;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_conversation_participant: {
        Args: { conversation: string };
        Returns: boolean;
      };
      is_my_member: { Args: { member: string }; Returns: boolean };
      is_my_trainer: { Args: { trainer: string }; Returns: boolean };
      is_trainer: { Args: Record<PropertyKey, never>; Returns: boolean };
      mark_conversation_read: {
        Args: { conversation: string };
        Returns: undefined;
      };
      matchable_trainers: {
        Args: Record<PropertyKey, never>;
        Returns: {
          bio: string;
          certifications: string[];
          display_name: string;
          member_count: number;
          photo_url: string;
          specialties: string[];
          trainer_id: string;
        }[];
      };
    };
    Enums: {
      access_tier: "free" | "programs" | "coaching";
      enrollment_status: "active" | "completed" | "abandoned";
      experience_level: "beginner" | "intermediate" | "advanced";
      tag_category: "goal" | "equipment" | "body_area" | "workout_type";
      user_role: "member" | "trainer" | "admin";
      video_status: "none" | "uploading" | "processing" | "ready" | "errored";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      access_tier: ["free", "programs", "coaching"],
      enrollment_status: ["active", "completed", "abandoned"],
      experience_level: ["beginner", "intermediate", "advanced"],
      tag_category: ["goal", "equipment", "body_area", "workout_type"],
      user_role: ["member", "trainer", "admin"],
      video_status: ["none", "uploading", "processing", "ready", "errored"],
    },
  },
} as const;
