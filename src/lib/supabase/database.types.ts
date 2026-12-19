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
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];
