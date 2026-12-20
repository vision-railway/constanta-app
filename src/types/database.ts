export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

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
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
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
      collection_stars: {
        Row: {
          collection_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          collection_id: string;
          created_at?: string;
          user_id?: string;
        };
        Update: {
          collection_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collection_stars_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
        ];
      };
      collection_symbols: {
        Row: {
          added_at: string;
          collection_id: string;
          position: number;
          symbol_id: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          added_at?: string;
          collection_id: string;
          position?: number;
          symbol_id: string;
          workspace_id: string;
        };
        Update: {
          added_at?: string;
          collection_id?: string;
          position?: number;
          symbol_id?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collection_symbols_collection_fkey";
            columns: ["workspace_id", "collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "collection_symbols_symbol_fkey";
            columns: ["workspace_id", "symbol_id"];
            isOneToOne: false;
            referencedRelation: "symbols";
            referencedColumns: ["workspace_id", "id"];
          },
        ];
      };
      collections: {
        Row: {
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          description: string;
          forked_from: string | null;
          id: string;
          is_official: boolean;
          name: string;
          published_at: string | null;
          published_by: string | null;
          slug: string;
          updated_at: string;
          visibility: Database["public"]["Enums"]["collection_visibility"];
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          description?: string;
          forked_from?: string | null;
          id?: string;
          is_official?: boolean;
          name: string;
          published_at?: string | null;
          published_by?: string | null;
          slug: string;
          updated_at?: string;
          visibility?: Database["public"]["Enums"]["collection_visibility"];
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          description?: string;
          forked_from?: string | null;
          id?: string;
          is_official?: boolean;
          name?: string;
          published_at?: string | null;
          published_by?: string | null;
          slug?: string;
          updated_at?: string;
          visibility?: Database["public"]["Enums"]["collection_visibility"];
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collections_forked_from_fkey";
            columns: ["forked_from"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "collections_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          default_view: string;
          id: string;
          locale: string;
          theme: string;
          updated_at: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          default_view?: string;
          id: string;
          locale?: string;
          theme?: string;
          updated_at?: string;
          username: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          default_view?: string;
          id?: string;
          locale?: string;
          theme?: string;
          updated_at?: string;
          username?: string;
        };
        Relationships: [];
      };
      sections: {
        Row: {
          color: string | null;
          created_at: string;
          id: string;
          name: string;
          position: number;
          slug: string;
          updated_at: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          position?: number;
          slug: string;
          updated_at?: string;
          workspace_id: string;
        };
        Update: {
          color?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          position?: number;
          slug?: string;
          updated_at?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sections_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      symbol_tags: {
        Row: {
          symbol_id: string;
          tag_id: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          symbol_id: string;
          tag_id: string;
          workspace_id: string;
        };
        Update: {
          symbol_id?: string;
          tag_id?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "symbol_tags_symbol_fkey";
            columns: ["workspace_id", "symbol_id"];
            isOneToOne: false;
            referencedRelation: "symbols";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "symbol_tags_tag_fkey";
            columns: ["workspace_id", "tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["workspace_id", "id"];
          },
        ];
      };
      symbols: {
        Row: {
          aliases: string[];
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          id: string;
          kind: Database["public"]["Enums"]["symbol_kind"] | null;
          latex: string;
          metadata: NonNullable<Json>;
          name: string;
          notes_md: string;
          origin_symbol_id: string | null;
          section_id: string | null;
          unit: string | null;
          updated_at: string;
          value: string | null;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          aliases?: string[];
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["symbol_kind"] | null;
          latex: string;
          metadata?: NonNullable<Json>;
          name: string;
          notes_md?: string;
          origin_symbol_id?: string | null;
          section_id?: string | null;
          unit?: string | null;
          updated_at?: string;
          value?: string | null;
          workspace_id: string;
        };
        Update: {
          aliases?: string[];
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["symbol_kind"] | null;
          latex?: string;
          metadata?: NonNullable<Json>;
          name?: string;
          notes_md?: string;
          origin_symbol_id?: string | null;
          section_id?: string | null;
          unit?: string | null;
          updated_at?: string;
          value?: string | null;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "symbols_origin_symbol_id_fkey";
            columns: ["origin_symbol_id"];
            isOneToOne: false;
            referencedRelation: "symbols";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "symbols_section_fkey";
            columns: ["workspace_id", "section_id"];
            isOneToOne: false;
            referencedRelation: "sections";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "symbols_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      tags: {
        Row: {
          color: string | null;
          created_at: string;
          id: string;
          name: string;
          slug: string;
          updated_at: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
          updated_at?: string;
          workspace_id: string;
        };
        Update: {
          color?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tags_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      workspace_invites: {
        Row: {
          created_at: string;
          id: string;
          invited_by: string | null;
          invitee_id: string;
          role: Database["public"]["Enums"]["member_role"];
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          invited_by?: string | null;
          invitee_id: string;
          role?: Database["public"]["Enums"]["member_role"];
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          invited_by?: string | null;
          invitee_id?: string;
          role?: Database["public"]["Enums"]["member_role"];
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_invites_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workspace_invites_invitee_id_fkey";
            columns: ["invitee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workspace_invites_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      workspace_members: {
        Row: {
          created_at: string;
          role: Database["public"]["Enums"]["member_role"];
          user_id: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id: string;
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          role?: Database["public"]["Enums"]["member_role"];
          user_id?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      workspaces: {
        Row: {
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          editors_can_publish: boolean;
          id: string;
          is_official: boolean;
          is_personal: boolean;
          katex_macros: string;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          editors_can_publish?: boolean;
          id?: string;
          is_official?: boolean;
          is_personal?: boolean;
          katex_macros?: string;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          editors_can_publish?: boolean;
          id?: string;
          is_official?: boolean;
          is_personal?: boolean;
          katex_macros?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_workspace_invite: {
        Args: { p_invite_id: string };
        Returns: string;
      };
      delete_workspace: {
        Args: { p_workspace_id: string };
        Returns: undefined;
      };
      fork_collection: {
        Args: { p_collection_id: string; p_target_workspace_id: string };
        Returns: string;
      };
      import_public_symbol: {
        Args: {
          p_collection_ids?: string[];
          p_section_id?: string;
          p_symbol_id: string;
        };
        Returns: string;
      };
      search_workspace_symbols: {
        Args: {
          p_dir?: string;
          p_kinds?: string[];
          p_kinds_none?: boolean;
          p_limit?: number;
          p_offset?: number;
          p_q?: string;
          p_sections?: string[];
          p_sections_none?: boolean;
          p_sort?: string;
          p_tags?: string[];
          p_tags_all?: boolean;
          p_tags_none?: boolean;
          p_workspace_id: string;
        };
        Returns: Json;
      };
      set_symbol_collections: {
        Args: { p_collection_ids?: string[]; p_symbol_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      collection_visibility: "private" | "public";
      member_role: "owner" | "editor" | "viewer";
      symbol_kind:
        | "constant"
        | "variable"
        | "label"
        | "operator"
        | "unit"
        | "other";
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      collection_visibility: ["private", "public"],
      member_role: ["owner", "editor", "viewer"],
      symbol_kind: [
        "constant",
        "variable",
        "label",
        "operator",
        "unit",
        "other",
      ],
    },
  },
} as const;
