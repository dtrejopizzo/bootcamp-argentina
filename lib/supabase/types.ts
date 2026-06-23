export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type Database = {
  public: {
    Tables: {
      bootcamp_editions: {
        Row: {
          id: string
          name: string
          edition_number: number
          status: "draft" | "active" | "completed"
          start_date: string
          description: string | null
          current_week: number
          current_sprint_week: number
          phase: string
          report_deadline: string
          voting_deadline: string
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["bootcamp_editions"]["Row"], "created_at">
        Update: Partial<Database["public"]["Tables"]["bootcamp_editions"]["Insert"]>
      }
      users: {
        Row: {
          id: string
          username: string
          email: string
          role: "student" | "admin"
          name: string
          age: number | null
          gender: "M" | "F" | null
          phone: string | null
          province: string | null
          city: string | null
          school: string | null
          country: string
          score: number
          streak: number
          level: string
          joined_at: string
          agent_id: string | null
          team_id: string | null
          is_solo_founder: boolean
          project_id: string | null
          onboarding_completed: boolean
          onboarding_step: "profile" | "role" | "done" | null
          problem_statement: string | null
          last_login: string
          days_inactive: number
          login_streak: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["users"]["Row"], "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>
      }
      teams: {
        Row: {
          id: string
          name: string
          edition_id: string
          leader_id: string
          project_id: string | null
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["teams"]["Row"], "created_at">
        Update: Partial<Database["public"]["Tables"]["teams"]["Insert"]>
      }
      team_members: {
        Row: {
          id: string
          team_id: string
          user_id: string
          joined_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["team_members"]["Row"], "joined_at">
        Update: Partial<Database["public"]["Tables"]["team_members"]["Insert"]>
      }
      projects: {
        Row: {
          id: string
          user_id: string | null
          team_id: string | null
          edition_id: string
          name: string
          problem_statement: string
          solution_idea: string | null
          target_audience: string | null
          project_url: string | null
          github_url: string | null
          pitch_video_url: string | null
          status: "active" | "closed" | "community"
          is_public: boolean
          total_votes_received: number
          community_edition: string | null
          created_at: string
          closed_at: string | null
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["projects"]["Row"], "created_at" | "updated_at" | "total_votes_received">
        Update: Partial<Database["public"]["Tables"]["projects"]["Insert"]>
      }
      weekly_updates: {
        Row: {
          id: string
          project_id: string
          user_id: string
          sprint_week: number
          building: string
          planned: string[]
          accomplished: string[]
          next_goals: string[]
          feedback: string | null
          project_url: string | null
          submitted_at: string
          is_early_submission: boolean
          update_count: number
          votes_received: number
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["weekly_updates"]["Row"], "created_at" | "votes_received">
        Update: Partial<Database["public"]["Tables"]["weekly_updates"]["Insert"]>
      }
      votes: {
        Row: {
          id: string
          voter_id: string
          update_id: string
          rating: number
          comment: string | null
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["votes"]["Row"], "id" | "created_at">
        Update: Partial<Database["public"]["Tables"]["votes"]["Insert"]>
      }
      voting_sessions: {
        Row: {
          id: string
          user_id: string
          edition_id: string
          sprint_week: number
          assigned_update_ids: string[]
          completed_update_ids: string[]
          is_completed: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["voting_sessions"]["Row"], "id" | "created_at" | "updated_at" | "is_completed" | "completed_update_ids">
        Update: Partial<Database["public"]["Tables"]["voting_sessions"]["Insert"]>
      }
      agents: {
        Row: {
          id: string
          user_id: string
          animal: string
          color: string
          name: string
          emoji: string
          weekly_focus: string
          last_checkin: string
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["agents"]["Row"], "created_at">
        Update: Partial<Database["public"]["Tables"]["agents"]["Insert"]>
      }
      agent_messages: {
        Row: {
          id: string
          agent_id: string
          role: "agent" | "user"
          content: string
          type: "checkin" | "alert" | "celebration" | "guidance" | "user"
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["agent_messages"]["Row"], "id" | "created_at">
        Update: Partial<Database["public"]["Tables"]["agent_messages"]["Insert"]>
      }
      classes: {
        Row: {
          id: string
          edition_id: string
          title: string
          description: string | null
          instructor: string
          week: number
          date: string
          time: string
          category: "entrepreneurship" | "technology" | "soft-skills" | "communication"
          duration: number
          meet_link: string
          recording_drive_id: string | null
          recording_url: string | null
          ai_summary: string | null
          presentation_url: string | null
          status: "upcoming" | "live" | "completed"
          week_focus: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["classes"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["classes"]["Insert"]>
      }
      class_attachments: {
        Row: {
          id: string
          class_id: string
          name: string
          url: string
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["class_attachments"]["Row"], "id" | "created_at">
        Update: Partial<Database["public"]["Tables"]["class_attachments"]["Insert"]>
      }
      class_notes: {
        Row: {
          id: string
          class_id: string
          title: string
          content: string | null
          links: Json | null
          order: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["class_notes"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["class_notes"]["Insert"]>
      }
      score_events: {
        Row: {
          id: string
          user_id: string
          type: string
          amount: number
          metadata: Json | null
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["score_events"]["Row"], "id" | "created_at">
        Update: never
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          title: string
          body: string
          read: boolean
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["notifications"]["Row"], "id" | "created_at" | "read">
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>
      }
      conversations: {
        Row: {
          id: string
          participant_ids: string[]
          is_agent_chat: boolean
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["conversations"]["Row"], "id" | "created_at">
        Update: Partial<Database["public"]["Tables"]["conversations"]["Insert"]>
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          content: string
          flagged: boolean
          created_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["messages"]["Row"], "id" | "created_at" | "flagged">
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>
      }
      team_invitations: {
        Row: {
          id: string
          team_id: string
          from_user_id: string
          to_user_id: string
          status: "pending" | "accepted" | "rejected" | "cancelled"
          created_at: string
          responded_at: string | null
        }
        Insert: Omit<Database["public"]["Tables"]["team_invitations"]["Row"], "id" | "created_at" | "status" | "responded_at"> & {
          status?: "pending" | "accepted" | "rejected" | "cancelled"
        }
        Update: Partial<Database["public"]["Tables"]["team_invitations"]["Row"]>
      }
    }
    Views: {
      leaderboard: {
        Row: {
          id: string
          name: string
          score: number
          level: string
          is_solo_founder: boolean
          team_id: string | null
          project_id: string | null
          login_streak: number
        }
      }
    }
    Functions: {
      award_points: {
        Args: { p_user_id: string; p_type: string; p_amount: number; p_metadata?: Json }
        Returns: void
      }
    }
  }
}

// Convenience row types
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"]

export type DBUser             = Tables<"users">
export type DBBootcampEdition  = Tables<"bootcamp_editions">
export type DBTeam             = Tables<"teams">
export type DBProject          = Tables<"projects">
export type DBWeeklyUpdate     = Tables<"weekly_updates">
export type DBVote             = Tables<"votes">
export type DBAgent            = Tables<"agents">
export type DBAgentMessage     = Tables<"agent_messages">
export type DBClass            = Tables<"classes">
export type DBScoreEvent       = Tables<"score_events">
export type DBNotification     = Tables<"notifications">
export type DBConversation     = Tables<"conversations">
export type DBMessage          = Tables<"messages">
export type DBTeamInvitation   = Tables<"team_invitations">
