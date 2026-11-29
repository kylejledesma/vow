export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      announcement_teams: {
        Row: {
          announcement_id: string;
          id: string;
          team_id: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          announcement_id: string;
          id?: string;
          team_id: string;
          wedding_id: string;
        };
        Update: {
          announcement_id?: string;
          id?: string;
          team_id?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "announcement_teams_announcement_id_fkey";
            columns: ["announcement_id"];
            isOneToOne: false;
            referencedRelation: "announcements";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "announcement_teams_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "announcement_teams_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      announcements: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          notify: boolean;
          pinned: boolean;
          title: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body: string;
          created_at?: string;
          id?: string;
          notify?: boolean;
          pinned?: boolean;
          title: string;
          wedding_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          notify?: boolean;
          pinned?: boolean;
          title?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "announcements_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "announcements_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      channel_members: {
        Row: {
          channel_id: string;
          created_at: string;
          id: string;
          last_read_at: string | null;
          member_id: string;
          muted: boolean;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          created_at?: string;
          id?: string;
          last_read_at?: string | null;
          member_id: string;
          muted?: boolean;
          wedding_id: string;
        };
        Update: {
          channel_id?: string;
          created_at?: string;
          id?: string;
          last_read_at?: string | null;
          member_id?: string;
          muted?: boolean;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "channel_members_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "channel_members_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "channel_members_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      channels: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          name: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind?: string;
          name: string;
          wedding_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          name?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "channels_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      event_members: {
        Row: {
          event_id: string;
          id: string;
          member_id: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          id?: string;
          member_id: string;
          wedding_id: string;
        };
        Update: {
          event_id?: string;
          id?: string;
          member_id?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_members_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_members_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_members_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      event_teams: {
        Row: {
          event_id: string;
          id: string;
          team_id: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          id?: string;
          team_id: string;
          wedding_id: string;
        };
        Update: {
          event_id?: string;
          id?: string;
          team_id?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_teams_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_teams_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_teams_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: {
          created_at: string;
          day: string;
          id: string;
          lead_member_id: string | null;
          lead_name: string | null;
          place: string | null;
          start_time: string;
          title: string;
          visible_to_all: boolean;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          day: string;
          id?: string;
          lead_member_id?: string | null;
          lead_name?: string | null;
          place?: string | null;
          start_time: string;
          title: string;
          visible_to_all?: boolean;
          wedding_id: string;
        };
        Update: {
          created_at?: string;
          day?: string;
          id?: string;
          lead_member_id?: string | null;
          lead_name?: string | null;
          place?: string | null;
          start_time?: string;
          title?: string;
          visible_to_all?: boolean;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "events_lead_member_id_fkey";
            columns: ["lead_member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      invites: {
        Row: {
          accepted_member_id: string | null;
          created_at: string;
          created_by: string;
          expires_at: string;
          id: string;
          invitee_name: string;
          preset: NonNullable<Json>;
          revoked_at: string | null;
          role_title: string;
          token_hash: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_member_id?: string | null;
          created_at?: string;
          created_by: string;
          expires_at: string;
          id?: string;
          invitee_name: string;
          preset?: NonNullable<Json>;
          revoked_at?: string | null;
          role_title: string;
          token_hash: string;
          wedding_id: string;
        };
        Update: {
          accepted_member_id?: string | null;
          created_at?: string;
          created_by?: string;
          expires_at?: string;
          id?: string;
          invitee_name?: string;
          preset?: NonNullable<Json>;
          revoked_at?: string | null;
          role_title?: string;
          token_hash?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invites_accepted_member_id_fkey";
            columns: ["accepted_member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invites_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invites_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      members: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          is_admin: boolean;
          is_music_master: boolean;
          notif_prefs: NonNullable<Json>;
          phone: string | null;
          role_title: string;
          user_id: string | null;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name: string;
          id?: string;
          is_admin?: boolean;
          is_music_master?: boolean;
          notif_prefs?: NonNullable<Json>;
          phone?: string | null;
          role_title?: string;
          user_id?: string | null;
          wedding_id: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          is_admin?: boolean;
          is_music_master?: boolean;
          notif_prefs?: NonNullable<Json>;
          phone?: string | null;
          role_title?: string;
          user_id?: string | null;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "members_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          channel_id: string;
          created_at: string;
          id: string;
          member_id: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          channel_id: string;
          created_at?: string;
          id?: string;
          member_id: string;
          wedding_id: string;
        };
        Update: {
          body?: string;
          channel_id?: string;
          created_at?: string;
          id?: string;
          member_id?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      push_subscriptions: {
        Row: {
          created_at: string;
          endpoint: string;
          id: string;
          keys: NonNullable<Json>;
          member_id: string;
          user_agent: string | null;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          endpoint: string;
          id?: string;
          keys: NonNullable<Json>;
          member_id: string;
          user_agent?: string | null;
          wedding_id: string;
        };
        Update: {
          created_at?: string;
          endpoint?: string;
          id?: string;
          keys?: NonNullable<Json>;
          member_id?: string;
          user_agent?: string | null;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "push_subscriptions_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      songs: {
        Row: {
          artist: string | null;
          created_at: string;
          id: string;
          status: string;
          suggested_by: string;
          title: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          artist?: string | null;
          created_at?: string;
          id?: string;
          status?: string;
          suggested_by: string;
          title: string;
          wedding_id: string;
        };
        Update: {
          artist?: string | null;
          created_at?: string;
          id?: string;
          status?: string;
          suggested_by?: string;
          title?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "songs_suggested_by_fkey";
            columns: ["suggested_by"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "songs_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          assignee_id: string | null;
          created_at: string;
          created_by: string;
          done: boolean;
          done_at: string | null;
          due_date: string | null;
          id: string;
          title: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          assignee_id?: string | null;
          created_at?: string;
          created_by: string;
          done?: boolean;
          done_at?: string | null;
          due_date?: string | null;
          id?: string;
          title: string;
          wedding_id: string;
        };
        Update: {
          assignee_id?: string | null;
          created_at?: string;
          created_by?: string;
          done?: boolean;
          done_at?: string | null;
          due_date?: string | null;
          id?: string;
          title?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey";
            columns: ["assignee_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      team_members: {
        Row: {
          created_at: string;
          id: string;
          member_id: string;
          team_id: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          member_id: string;
          team_id: string;
          wedding_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          member_id?: string;
          team_id?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_members_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_members_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_members_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      teams: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          wedding_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "teams_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_pins: {
        Row: {
          created_at: string;
          id: string;
          lead_member_id: string | null;
          name: string;
          note: string | null;
          number: number;
          venue_id: string;
          wedding_id: string;
          x: number;
          y: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          lead_member_id?: string | null;
          name: string;
          note?: string | null;
          number: number;
          venue_id: string;
          wedding_id: string;
          x: number;
          y: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          lead_member_id?: string | null;
          name?: string;
          note?: string | null;
          number?: number;
          venue_id?: string;
          wedding_id?: string;
          x?: number;
          y?: number;
        };
        Relationships: [
          {
            foreignKeyName: "venue_pins_lead_member_id_fkey";
            columns: ["lead_member_id"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "venue_pins_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "venue_pins_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      venues: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          rendered_image_path: string | null;
          source_file_path: string | null;
          vector_svg: string | null;
          wedding_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          rendered_image_path?: string | null;
          source_file_path?: string | null;
          vector_svg?: string | null;
          wedding_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          rendered_image_path?: string | null;
          source_file_path?: string | null;
          vector_svg?: string | null;
          wedding_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venues_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
        ];
      };
      weddings: {
        Row: {
          couple_names: string;
          created_at: string;
          date: string;
          id: string;
          name: string;
          theme_accent: string;
          theme_background: string;
          theme_palette_key: string;
          timezone: string;
          venue_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          couple_names: string;
          created_at?: string;
          date: string;
          id?: string;
          name: string;
          theme_accent?: string;
          theme_background?: string;
          theme_palette_key?: string;
          timezone?: string;
          venue_name?: string | null;
        };
        Update: {
          couple_names?: string;
          created_at?: string;
          date?: string;
          id?: string;
          name?: string;
          theme_accent?: string;
          theme_background?: string;
          theme_palette_key?: string;
          timezone?: string;
          venue_name?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_invite: {
        Args: {
          p_channel_ids: string[];
          p_expires_days?: number;
          p_invitee_name: string;
          p_is_admin?: boolean;
          p_is_music_master?: boolean;
          p_role_title: string;
          p_team_ids: string[];
        };
        Returns: {
          id: string;
          token: string;
        }[];
      };
      create_wedding_with_admin: {
        Args: {
          p_couple_names: string;
          p_date: string;
          p_display_name: string;
          p_name: string;
          p_timezone: string;
          p_venue_name: string;
        };
        Returns: string;
      };
      get_invite_preview: {
        Args: { p_token: string };
        Returns: {
          channel_names: string[];
          couple_names: string;
          event_count: number;
          is_admin: boolean;
          is_music_master: boolean;
          reason: string;
          role_title: string;
          theme_accent: string;
          theme_background: string;
          valid: boolean;
          venue_name: string;
          wedding_date: string;
          wedding_name: string;
        }[];
      };
      is_admin_for: { Args: { p_wedding_id: string }; Returns: boolean };
      is_announcement_visible: { Args: { p_announcement_id: string }; Returns: boolean };
      is_event_visible: { Args: { p_event_id: string }; Returns: boolean };
      is_in_channel: { Args: { p_channel_id: string }; Returns: boolean };
      is_in_team: { Args: { p_team_id: string }; Returns: boolean };
      is_member_of_wedding: { Args: { p_wedding_id: string }; Returns: boolean };
      is_music_master_for: { Args: { p_wedding_id: string }; Returns: boolean };
      member_id_for: { Args: { p_wedding_id: string }; Returns: string };
      redeem_invite: {
        Args: { p_display_name: string; p_phone?: string; p_token: string };
        Returns: {
          member_id: string;
          wedding_id: string;
        }[];
      };
      revoke_invite: { Args: { p_invite_id: string }; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
