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
          owner_id: string;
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
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];
export type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
