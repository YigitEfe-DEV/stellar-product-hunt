// Database types for the Supabase clients. Written to match
// supabase/migrations; regenerate after schema changes with:
//   npx supabase gen types typescript --project-id <project-ref> > src/lib/supabase/database.types.ts
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string | null;
          avatar_url: string | null;
          bio: string | null;
          website_url: string | null;
          github_url: string | null;
          role: "member" | "admin";
          is_ambassador: boolean;
          created_at: string;
          updated_at: string;
        };
        // Rows are created by the on_auth_user_created trigger, not the API.
        Insert: {
          id: string;
          username: string;
          display_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          website_url?: string | null;
          github_url?: string | null;
          role?: "member" | "admin";
          is_ambassador?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        // Only these columns are granted to the authenticated role.
        Update: {
          username?: string;
          display_name?: string | null;
          bio?: string | null;
          website_url?: string | null;
          github_url?: string | null;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          // Null for directory (seed) listings; see the directory_listings migration.
          owner_id: string | null;
          slug: string;
          name: string;
          short_description: string;
          description: string | null;
          category: string;
          status: string;
          tags: string[];
          stellar_technologies: string[];
          website_url: string | null;
          github_url: string | null;
          demo_url: string | null;
          team: Json;
          logo_url: string | null;
          logo_alt: string | null;
          cover_url: string | null;
          cover_alt: string | null;
          is_featured: boolean;
          vote_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          owner_id: string;
          slug: string;
          name: string;
          short_description: string;
          description?: string | null;
          category: string;
          status: string;
          tags?: string[];
          stellar_technologies?: string[];
          website_url?: string | null;
          github_url?: string | null;
          demo_url?: string | null;
          team: Json;
          logo_url?: string | null;
          logo_alt?: string | null;
          cover_url?: string | null;
          cover_alt?: string | null;
        };
        Update: {
          slug?: string;
          name?: string;
          short_description?: string;
          description?: string | null;
          category?: string;
          status?: string;
          tags?: string[];
          stellar_technologies?: string[];
          website_url?: string | null;
          github_url?: string | null;
          demo_url?: string | null;
          team?: Json;
          logo_url?: string | null;
          logo_alt?: string | null;
          cover_url?: string | null;
          cover_alt?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "projects_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      project_votes: {
        Row: {
          project_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          project_id: string;
          user_id: string;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: "project_votes_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      project_comments: {
        Row: {
          id: string;
          project_id: string;
          author_id: string;
          body: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          project_id: string;
          author_id: string;
          body: string;
        };
        Update: {
          body?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_comments_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ambassador_applications: {
        Row: {
          id: string;
          user_id: string;
          status: "pending" | "approved" | "rejected";
          contribution_summary: string;
          proof_url: string;
          stellar_profile_url: string | null;
          region: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          reviewer_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          contribution_summary: string;
          proof_url: string;
          stellar_profile_url?: string | null;
          region?: string | null;
        };
        Update: {
          status?: "approved" | "rejected";
          reviewer_notes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "ambassador_applications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ambassador_applications_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      get_recent_vote_counts: {
        Args: { window_days?: number };
        Returns: { project_id: string; recent_votes: number }[];
      };
      admin_set_project_featured: {
        Args: { target_project_id: string; featured: boolean };
        Returns: boolean;
      };
      admin_set_ambassador_status: {
        Args: { target_user_id: string; ambassador: boolean };
        Returns: boolean;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];
export type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
