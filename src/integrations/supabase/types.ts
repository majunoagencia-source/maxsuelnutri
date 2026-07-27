export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          activity_date: string
          activity_type: string
          calories_burned: number | null
          created_at: string
          duration_minutes: number | null
          id: string
          user_id: string
        }
        Insert: {
          activity_date?: string
          activity_type?: string
          calories_burned?: number | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          user_id: string
        }
        Update: {
          activity_date?: string
          activity_type?: string
          calories_burned?: number | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      agenda_events: {
        Row: {
          color: string | null
          completed: boolean
          created_at: string
          description: string | null
          end_time: string
          id: string
          reminder_minutes: number | null
          start_time: string
          tag_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          color?: string | null
          completed?: boolean
          created_at?: string
          description?: string | null
          end_time: string
          id?: string
          reminder_minutes?: number | null
          start_time: string
          tag_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          color?: string | null
          completed?: boolean
          created_at?: string
          description?: string | null
          end_time?: string
          id?: string
          reminder_minutes?: number | null
          start_time?: string
          tag_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_events_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "agenda_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      agenda_finances: {
        Row: {
          amount: number
          created_at: string
          entry_date: string
          id: string
          observation: string | null
          source: string | null
          title: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          entry_date?: string
          id?: string
          observation?: string | null
          source?: string | null
          title: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          entry_date?: string
          id?: string
          observation?: string | null
          source?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      agenda_focus: {
        Row: {
          completed: boolean
          created_at: string
          focus_date: string
          id: string
          priority: number | null
          title: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          created_at?: string
          focus_date?: string
          id?: string
          priority?: number | null
          title: string
          user_id: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          focus_date?: string
          id?: string
          priority?: number | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      agenda_goals: {
        Row: {
          completed: boolean
          created_at: string
          deadline: string | null
          id: string
          tag_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          created_at?: string
          deadline?: string | null
          id?: string
          tag_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          completed?: boolean
          created_at?: string
          deadline?: string | null
          id?: string
          tag_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_goals_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "agenda_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      agenda_settings: {
        Row: {
          church_tithing_percent: number
          personal_tithing_percent: number
          updated_at: string
          user_id: string
        }
        Insert: {
          church_tithing_percent?: number
          personal_tithing_percent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          church_tithing_percent?: number
          personal_tithing_percent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      agenda_tags: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          user_id: string
        }
        Insert: {
          color: string
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          active: boolean
          announcement_type: string
          content: string
          created_at: string
          expires_at: string | null
          id: string
          priority: number
          title: string
        }
        Insert: {
          active?: boolean
          announcement_type?: string
          content?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          priority?: number
          title: string
        }
        Update: {
          active?: boolean
          announcement_type?: string
          content?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          priority?: number
          title?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      banners: {
        Row: {
          active: boolean
          created_at: string
          id: string
          image_url: string
          link_text: string | null
          link_url: string | null
          position: number
          subtitle: string | null
          title: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          image_url: string
          link_text?: string | null
          link_url?: string | null
          position?: number
          subtitle?: string | null
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          image_url?: string
          link_text?: string | null
          link_url?: string | null
          position?: number
          subtitle?: string | null
          title?: string
        }
        Relationships: []
      }
      body_measurements: {
        Row: {
          arm_cm: number | null
          chest_cm: number | null
          created_at: string
          hip_cm: number | null
          id: string
          measurement_date: string
          thigh_cm: number | null
          user_id: string
          waist_cm: number | null
        }
        Insert: {
          arm_cm?: number | null
          chest_cm?: number | null
          created_at?: string
          hip_cm?: number | null
          id?: string
          measurement_date?: string
          thigh_cm?: number | null
          user_id: string
          waist_cm?: number | null
        }
        Update: {
          arm_cm?: number | null
          chest_cm?: number | null
          created_at?: string
          hip_cm?: number | null
          id?: string
          measurement_date?: string
          thigh_cm?: number | null
          user_id?: string
          waist_cm?: number | null
        }
        Relationships: []
      }
      challenge_participants: {
        Row: {
          challenge_id: string
          completed: boolean
          id: string
          joined_at: string
          progress: number
          user_id: string
        }
        Insert: {
          challenge_id: string
          completed?: boolean
          id?: string
          joined_at?: string
          progress?: number
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed?: boolean
          id?: string
          joined_at?: string
          progress?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_participants_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenges: {
        Row: {
          active: boolean
          challenge_type: string
          created_at: string
          description: string | null
          duration_days: number
          goal_value: number
          icon: string | null
          id: string
          title: string
        }
        Insert: {
          active?: boolean
          challenge_type: string
          created_at?: string
          description?: string | null
          duration_days?: number
          goal_value?: number
          icon?: string | null
          id?: string
          title: string
        }
        Update: {
          active?: boolean
          challenge_type?: string
          created_at?: string
          description?: string | null
          duration_days?: number
          goal_value?: number
          icon?: string | null
          id?: string
          title?: string
        }
        Relationships: []
      }
      chef_profiles: {
        Row: {
          approved: boolean
          avatar_url: string | null
          bio: string | null
          city: string | null
          cover_url: string | null
          created_at: string
          display_name: string
          facebook: string | null
          featured: boolean
          id: string
          instagram: string | null
          phone: string | null
          portfolio: string | null
          specialty: string | null
          tagline: string | null
          tiktok: string | null
          twitter: string | null
          user_id: string
          website: string | null
          youtube: string | null
        }
        Insert: {
          approved?: boolean
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          cover_url?: string | null
          created_at?: string
          display_name: string
          facebook?: string | null
          featured?: boolean
          id?: string
          instagram?: string | null
          phone?: string | null
          portfolio?: string | null
          specialty?: string | null
          tagline?: string | null
          tiktok?: string | null
          twitter?: string | null
          user_id: string
          website?: string | null
          youtube?: string | null
        }
        Update: {
          approved?: boolean
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          cover_url?: string | null
          created_at?: string
          display_name?: string
          facebook?: string | null
          featured?: boolean
          id?: string
          instagram?: string | null
          phone?: string | null
          portfolio?: string | null
          specialty?: string | null
          tagline?: string | null
          tiktok?: string | null
          twitter?: string | null
          user_id?: string
          website?: string | null
          youtube?: string | null
        }
        Relationships: []
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          activity_type: string
          author_avatar: string | null
          author_name: string | null
          content: string
          created_at: string
          featured: boolean
          id: string
          image_url: string | null
          metadata: Json | null
          pinned: boolean
          post_type: string
          report_count: number
          status: string
          user_id: string
          visibility: string
        }
        Insert: {
          activity_type: string
          author_avatar?: string | null
          author_name?: string | null
          content: string
          created_at?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          metadata?: Json | null
          pinned?: boolean
          post_type?: string
          report_count?: number
          status?: string
          user_id: string
          visibility?: string
        }
        Update: {
          activity_type?: string
          author_avatar?: string | null
          author_name?: string | null
          content?: string
          created_at?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          metadata?: Json | null
          pinned?: boolean
          post_type?: string
          report_count?: number
          status?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      course_favorites: {
        Row: {
          course_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_favorites_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category: string | null
          cover_image: string | null
          cover_position: string
          cover_vertical_url: string | null
          cover_wide_type: string
          cover_wide_url: string | null
          created_at: string
          currency: string | null
          description: string | null
          featured: boolean | null
          full_description: string | null
          id: string
          instructor_id: string | null
          instructor_name: string | null
          level: string | null
          overlay_gradient_strength: number
          overlay_opacity: number
          position: number
          price: number | null
          published: boolean
          short_description: string | null
          slug: string | null
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          cover_image?: string | null
          cover_position?: string
          cover_vertical_url?: string | null
          cover_wide_type?: string
          cover_wide_url?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          featured?: boolean | null
          full_description?: string | null
          id?: string
          instructor_id?: string | null
          instructor_name?: string | null
          level?: string | null
          overlay_gradient_strength?: number
          overlay_opacity?: number
          position?: number
          price?: number | null
          published?: boolean
          short_description?: string | null
          slug?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          cover_image?: string | null
          cover_position?: string
          cover_vertical_url?: string | null
          cover_wide_type?: string
          cover_wide_url?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          featured?: boolean | null
          full_description?: string | null
          id?: string
          instructor_id?: string | null
          instructor_name?: string | null
          level?: string | null
          overlay_gradient_strength?: number
          overlay_opacity?: number
          position?: number
          price?: number | null
          published?: boolean
          short_description?: string | null
          slug?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      daily_logs: {
        Row: {
          created_at: string
          fasting_hours: number | null
          id: string
          log_date: string
          notes: string | null
          sleep_hours: number | null
          user_id: string
          water_ml: number | null
          weight: number | null
        }
        Insert: {
          created_at?: string
          fasting_hours?: number | null
          id?: string
          log_date?: string
          notes?: string | null
          sleep_hours?: number | null
          user_id: string
          water_ml?: number | null
          weight?: number | null
        }
        Update: {
          created_at?: string
          fasting_hours?: number | null
          id?: string
          log_date?: string
          notes?: string | null
          sleep_hours?: number | null
          user_id?: string
          water_ml?: number | null
          weight?: number | null
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          course_id: string
          created_at: string
          id: string
          status: string | null
          user_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          status?: string | null
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      fasting_sessions: {
        Row: {
          created_at: string
          ended_at: string | null
          goal_hours: number
          id: string
          paused_at: string | null
          started_at: string
          status: string
          total_paused_seconds: number
          user_id: string
        }
        Insert: {
          created_at?: string
          ended_at?: string | null
          goal_hours?: number
          id?: string
          paused_at?: string | null
          started_at?: string
          status?: string
          total_paused_seconds?: number
          user_id: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          goal_hours?: number
          id?: string
          paused_at?: string | null
          started_at?: string
          status?: string
          total_paused_seconds?: number
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      food_requests: {
        Row: {
          admin_notes: string | null
          ai_calories_per_100g: number | null
          ai_carbs_per_100g: number | null
          ai_category: string | null
          ai_fat_per_100g: number | null
          ai_fiber_per_100g: number | null
          ai_glycemic_impact: string | null
          ai_processing_level: string | null
          ai_protein_per_100g: number | null
          created_at: string
          food_name: string
          id: string
          preparation: string | null
          reviewed_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          ai_calories_per_100g?: number | null
          ai_carbs_per_100g?: number | null
          ai_category?: string | null
          ai_fat_per_100g?: number | null
          ai_fiber_per_100g?: number | null
          ai_glycemic_impact?: string | null
          ai_processing_level?: string | null
          ai_protein_per_100g?: number | null
          created_at?: string
          food_name: string
          id?: string
          preparation?: string | null
          reviewed_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          ai_calories_per_100g?: number | null
          ai_carbs_per_100g?: number | null
          ai_category?: string | null
          ai_fat_per_100g?: number | null
          ai_fiber_per_100g?: number | null
          ai_glycemic_impact?: string | null
          ai_processing_level?: string | null
          ai_protein_per_100g?: number | null
          created_at?: string
          food_name?: string
          id?: string
          preparation?: string | null
          reviewed_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      foods: {
        Row: {
          base_portion_g: number
          calories_per_100g: number
          carbs_per_100g: number
          category: string
          confidence_score: number
          created_at: string
          fat_per_100g: number
          fiber_per_100g: number
          food_type: string
          glycemic_impact: string
          id: string
          name: string
          processing_level: string
          protein_per_100g: number
          source: string
          tags: string[] | null
          updated_at: string
        }
        Insert: {
          base_portion_g?: number
          calories_per_100g?: number
          carbs_per_100g?: number
          category?: string
          confidence_score?: number
          created_at?: string
          fat_per_100g?: number
          fiber_per_100g?: number
          food_type?: string
          glycemic_impact?: string
          id?: string
          name: string
          processing_level?: string
          protein_per_100g?: number
          source?: string
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          base_portion_g?: number
          calories_per_100g?: number
          carbs_per_100g?: number
          category?: string
          confidence_score?: number
          created_at?: string
          fat_per_100g?: number
          fiber_per_100g?: number
          food_type?: string
          glycemic_impact?: string
          id?: string
          name?: string
          processing_level?: string
          protein_per_100g?: number
          source?: string
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      instructors: {
        Row: {
          approved: boolean | null
          avatar_url: string | null
          bio: string | null
          cover_url: string | null
          created_at: string
          featured: boolean | null
          id: string
          name: string
          related_chef_id: string | null
          specialty: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          approved?: boolean | null
          avatar_url?: string | null
          bio?: string | null
          cover_url?: string | null
          created_at?: string
          featured?: boolean | null
          id?: string
          name: string
          related_chef_id?: string | null
          specialty?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          approved?: boolean | null
          avatar_url?: string | null
          bio?: string | null
          cover_url?: string | null
          created_at?: string
          featured?: boolean | null
          id?: string
          name?: string
          related_chef_id?: string | null
          specialty?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      jobs: {
        Row: {
          category: string
          company: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          expires_at: string | null
          featured: boolean
          id: string
          job_type: string
          location: string | null
          published: boolean
          requirements: string | null
          salary_range: string | null
          title: string
        }
        Insert: {
          category?: string
          company: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          featured?: boolean
          id?: string
          job_type?: string
          location?: string | null
          published?: boolean
          requirements?: string | null
          salary_range?: string | null
          title: string
        }
        Update: {
          category?: string
          company?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          featured?: boolean
          id?: string
          job_type?: string
          location?: string | null
          published?: boolean
          requirements?: string | null
          salary_range?: string | null
          title?: string
        }
        Relationships: []
      }
      lesson_comments: {
        Row: {
          comment_text: string
          created_at: string
          id: string
          lesson_id: string
          user_id: string
        }
        Insert: {
          comment_text: string
          created_at?: string
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          comment_text?: string
          created_at?: string
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_comments_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_likes: {
        Row: {
          created_at: string
          id: string
          lesson_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_likes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_materials: {
        Row: {
          created_at: string
          file_name: string
          file_size: number | null
          file_url: string
          id: string
          lesson_id: string
        }
        Insert: {
          created_at?: string
          file_name: string
          file_size?: number | null
          file_url: string
          id?: string
          lesson_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_url?: string
          id?: string
          lesson_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_materials_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          id: string
          lesson_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          completed?: boolean
          completed_at?: string | null
          id?: string
          lesson_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          id?: string
          lesson_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_ratings: {
        Row: {
          id: string
          lesson_id: string
          rating: number
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          lesson_id: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          lesson_id?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_ratings_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          is_preview: boolean
          module_id: string | null
          position: number
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string | null
          video_provider: string
          video_url: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_preview?: boolean
          module_id?: string | null
          position?: number
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
          video_provider?: string
          video_url?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_preview?: boolean
          module_id?: string | null
          position?: number
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
          video_provider?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          calories: number | null
          carbs: number | null
          created_at: string
          description: string | null
          fat: number | null
          fiber: number | null
          glycemic_impact: string | null
          id: string
          meal_date: string
          meal_time: string | null
          meal_type: string
          notes: string | null
          photo_url: string | null
          processing_level: string | null
          protein: number | null
          quantity: string | null
          user_id: string
        }
        Insert: {
          calories?: number | null
          carbs?: number | null
          created_at?: string
          description?: string | null
          fat?: number | null
          fiber?: number | null
          glycemic_impact?: string | null
          id?: string
          meal_date?: string
          meal_time?: string | null
          meal_type?: string
          notes?: string | null
          photo_url?: string | null
          processing_level?: string | null
          protein?: number | null
          quantity?: string | null
          user_id: string
        }
        Update: {
          calories?: number | null
          carbs?: number | null
          created_at?: string
          description?: string | null
          fat?: number | null
          fiber?: number | null
          glycemic_impact?: string | null
          id?: string
          meal_date?: string
          meal_time?: string | null
          meal_type?: string
          notes?: string | null
          photo_url?: string | null
          processing_level?: string | null
          protein?: number | null
          quantity?: string | null
          user_id?: string
        }
        Relationships: []
      }
      news: {
        Row: {
          category: string
          content: string | null
          created_at: string
          excerpt: string | null
          featured: boolean
          id: string
          image_url: string | null
          published: boolean
          slug: string | null
          source: string | null
          title: string
          views: number
        }
        Insert: {
          category?: string
          content?: string | null
          created_at?: string
          excerpt?: string | null
          featured?: boolean
          id?: string
          image_url?: string | null
          published?: boolean
          slug?: string | null
          source?: string | null
          title: string
          views?: number
        }
        Update: {
          category?: string
          content?: string | null
          created_at?: string
          excerpt?: string | null
          featured?: boolean
          id?: string
          image_url?: string | null
          published?: boolean
          slug?: string | null
          source?: string | null
          title?: string
          views?: number
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          active: boolean
          email: string
          id: string
          name: string | null
          subscribed_at: string
        }
        Insert: {
          active?: boolean
          email: string
          id?: string
          name?: string | null
          subscribed_at?: string
        }
        Update: {
          active?: boolean
          email?: string
          id?: string
          name?: string | null
          subscribed_at?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_comment_id: string | null
          post_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction_type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string | null
          category: string
          chef_id: string | null
          content: string | null
          created_at: string
          editorial_category: string | null
          excerpt: string | null
          featured: boolean
          id: string
          image_url: string | null
          published: boolean
          reading_time_minutes: number | null
          related_chef_id: string | null
          slug: string | null
          status: string
          tags: string[] | null
          title: string
          updated_at: string
          views: number
        }
        Insert: {
          author_id?: string | null
          category?: string
          chef_id?: string | null
          content?: string | null
          created_at?: string
          editorial_category?: string | null
          excerpt?: string | null
          featured?: boolean
          id?: string
          image_url?: string | null
          published?: boolean
          reading_time_minutes?: number | null
          related_chef_id?: string | null
          slug?: string | null
          status?: string
          tags?: string[] | null
          title: string
          updated_at?: string
          views?: number
        }
        Update: {
          author_id?: string | null
          category?: string
          chef_id?: string | null
          content?: string | null
          created_at?: string
          editorial_category?: string | null
          excerpt?: string | null
          featured?: boolean
          id?: string
          image_url?: string | null
          published?: boolean
          reading_time_minutes?: number | null
          related_chef_id?: string | null
          slug?: string | null
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "posts_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chef_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          activity_level: string | null
          age: number | null
          avatar_url: string | null
          can_add_foods: boolean
          community_visibility: string
          created_at: string
          current_weight: number | null
          goal_weight: number | null
          height_cm: number | null
          id: string
          main_goal: string | null
          name: string
          plan_type: string
          sex: string | null
          status: string
        }
        Insert: {
          active?: boolean
          activity_level?: string | null
          age?: number | null
          avatar_url?: string | null
          can_add_foods?: boolean
          community_visibility?: string
          created_at?: string
          current_weight?: number | null
          goal_weight?: number | null
          height_cm?: number | null
          id: string
          main_goal?: string | null
          name?: string
          plan_type?: string
          sex?: string | null
          status?: string
        }
        Update: {
          active?: boolean
          activity_level?: string | null
          age?: number | null
          avatar_url?: string | null
          can_add_foods?: boolean
          community_visibility?: string
          created_at?: string
          current_weight?: number | null
          goal_weight?: number | null
          height_cm?: number | null
          id?: string
          main_goal?: string | null
          name?: string
          plan_type?: string
          sex?: string | null
          status?: string
        }
        Relationships: []
      }
      progress_photos: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          photo_date: string
          photo_type: string
          photo_url: string
          user_id: string
          weight_at_time: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          photo_date?: string
          photo_type?: string
          photo_url: string
          user_id: string
          weight_at_time?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          photo_date?: string
          photo_type?: string
          photo_url?: string
          user_id?: string
          weight_at_time?: number | null
        }
        Relationships: []
      }
      recipe_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          recipe_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          recipe_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          recipe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_comments_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_ingredients: {
        Row: {
          id: string
          name: string
          position: number
          quantity: number
          recipe_id: string
          unit: string
        }
        Insert: {
          id?: string
          name: string
          position?: number
          quantity?: number
          recipe_id: string
          unit?: string
        }
        Update: {
          id?: string
          name?: string
          position?: number
          quantity?: number
          recipe_id?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_likes: {
        Row: {
          created_at: string
          id: string
          recipe_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          recipe_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          recipe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_likes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_saves: {
        Row: {
          created_at: string
          id: string
          recipe_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          recipe_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          recipe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_saves_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_steps: {
        Row: {
          id: string
          instruction: string
          recipe_id: string
          step_number: number
        }
        Insert: {
          id?: string
          instruction: string
          recipe_id: string
          step_number?: number
        }
        Update: {
          id?: string
          instruction?: string
          recipe_id?: string
          step_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "recipe_steps_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          calories_per_serving: number | null
          carbs_per_serving: number | null
          category: string
          chef_id: string | null
          chef_tip: string | null
          created_at: string
          description: string | null
          difficulty: string
          fat_per_serving: number | null
          goal: string
          id: string
          image_url: string | null
          is_premium: boolean
          pinned: boolean
          prep_time_minutes: number
          protein_per_serving: number | null
          published: boolean
          servings: number
          sponsored: boolean
          status: string
          title: string
          video_url: string | null
        }
        Insert: {
          calories_per_serving?: number | null
          carbs_per_serving?: number | null
          category?: string
          chef_id?: string | null
          chef_tip?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string
          fat_per_serving?: number | null
          goal?: string
          id?: string
          image_url?: string | null
          is_premium?: boolean
          pinned?: boolean
          prep_time_minutes?: number
          protein_per_serving?: number | null
          published?: boolean
          servings?: number
          sponsored?: boolean
          status?: string
          title: string
          video_url?: string | null
        }
        Update: {
          calories_per_serving?: number | null
          carbs_per_serving?: number | null
          category?: string
          chef_id?: string | null
          chef_tip?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string
          fat_per_serving?: number | null
          goal?: string
          id?: string
          image_url?: string | null
          is_premium?: boolean
          pinned?: boolean
          prep_time_minutes?: number
          protein_per_serving?: number | null
          published?: boolean
          servings?: number
          sponsored?: boolean
          status?: string
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recipes_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chef_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_chefs: {
        Row: {
          chef_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          chef_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          chef_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_chefs_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chef_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_editorial_posts: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_editorial_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_posts: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      search_misses: {
        Row: {
          id: string
          resolved: boolean
          search_term: string
          searched_at: string
          user_id: string | null
        }
        Insert: {
          id?: string
          resolved?: boolean
          search_term: string
          searched_at?: string
          user_id?: string | null
        }
        Update: {
          id?: string
          resolved?: boolean
          search_term?: string
          searched_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      sleep_logs: {
        Row: {
          created_at: string
          duration_hours: number | null
          id: string
          quality: string
          sleep_date: string
          slept_at: string
          user_id: string
          woke_at: string
        }
        Insert: {
          created_at?: string
          duration_hours?: number | null
          id?: string
          quality?: string
          sleep_date?: string
          slept_at: string
          user_id: string
          woke_at: string
        }
        Update: {
          created_at?: string
          duration_hours?: number | null
          id?: string
          quality?: string
          sleep_date?: string
          slept_at?: string
          user_id?: string
          woke_at?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_description: string | null
          badge_icon: string
          badge_name: string
          earned_at: string
          id: string
          user_id: string
        }
        Insert: {
          badge_description?: string | null
          badge_icon?: string
          badge_name: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_description?: string | null
          badge_icon?: string
          badge_name?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_foods: {
        Row: {
          admin_notes: string | null
          base_portion_g: number
          calories_per_100g: number
          carbs_per_100g: number
          category: string
          confidence_score: number
          created_at: string
          fat_per_100g: number
          fiber_per_100g: number
          food_type: string
          id: string
          label_photo_url: string | null
          name: string
          portion_description: string | null
          protein_per_100g: number
          reviewed_at: string | null
          reviewed_by: string | null
          source: string
          status: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          base_portion_g?: number
          calories_per_100g?: number
          carbs_per_100g?: number
          category?: string
          confidence_score?: number
          created_at?: string
          fat_per_100g?: number
          fiber_per_100g?: number
          food_type?: string
          id?: string
          label_photo_url?: string | null
          name: string
          portion_description?: string | null
          protein_per_100g?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          status?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          base_portion_g?: number
          calories_per_100g?: number
          carbs_per_100g?: number
          category?: string
          confidence_score?: number
          created_at?: string
          fat_per_100g?: number
          fiber_per_100g?: number
          food_type?: string
          id?: string
          label_photo_url?: string | null
          name?: string
          portion_description?: string | null
          protein_per_100g?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      user_recipe_ingredients: {
        Row: {
          created_at: string
          food_id: string | null
          food_name: string
          id: string
          quantity_g: number
          recipe_id: string
          user_food_id: string | null
        }
        Insert: {
          created_at?: string
          food_id?: string | null
          food_name?: string
          id?: string
          quantity_g?: number
          recipe_id: string
          user_food_id?: string | null
        }
        Update: {
          created_at?: string
          food_id?: string | null
          food_name?: string
          id?: string
          quantity_g?: number
          recipe_id?: string
          user_food_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_recipe_ingredients_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "user_recipes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_recipe_ingredients_user_food_id_fkey"
            columns: ["user_food_id"]
            isOneToOne: false
            referencedRelation: "user_foods"
            referencedColumns: ["id"]
          },
        ]
      }
      user_recipes: {
        Row: {
          calories_per_serving: number
          carbs_per_serving: number
          confidence_score: number
          created_at: string
          fat_per_serving: number
          fiber_per_serving: number
          id: string
          name: string
          notes: string | null
          photo_url: string | null
          protein_per_serving: number
          servings: number
          status: string
          total_weight_g: number
          user_id: string
        }
        Insert: {
          calories_per_serving?: number
          carbs_per_serving?: number
          confidence_score?: number
          created_at?: string
          fat_per_serving?: number
          fiber_per_serving?: number
          id?: string
          name: string
          notes?: string | null
          photo_url?: string | null
          protein_per_serving?: number
          servings?: number
          status?: string
          total_weight_g?: number
          user_id: string
        }
        Update: {
          calories_per_serving?: number
          carbs_per_serving?: number
          confidence_score?: number
          created_at?: string
          fat_per_serving?: number
          fiber_per_serving?: number
          id?: string
          name?: string
          notes?: string | null
          photo_url?: string | null
          protein_per_serving?: number
          servings?: number
          status?: string
          total_weight_g?: number
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workout_blocks: {
        Row: {
          activity_type: string
          block_order: number
          calories_burned: number
          created_at: string
          duration_seconds: number
          id: string
          intensity: string
          session_id: string
        }
        Insert: {
          activity_type?: string
          block_order?: number
          calories_burned?: number
          created_at?: string
          duration_seconds?: number
          id?: string
          intensity?: string
          session_id: string
        }
        Update: {
          activity_type?: string
          block_order?: number
          calories_burned?: number
          created_at?: string
          duration_seconds?: number
          id?: string
          intensity?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_blocks_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          community_post_id: string | null
          created_at: string
          ended_at: string | null
          id: string
          notes: string | null
          photo_url: string | null
          started_at: string
          status: string
          total_calories: number
          total_duration_seconds: number
          user_id: string
          workout_date: string
          workout_type: string
        }
        Insert: {
          community_post_id?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          notes?: string | null
          photo_url?: string | null
          started_at?: string
          status?: string
          total_calories?: number
          total_duration_seconds?: number
          user_id: string
          workout_date?: string
          workout_type?: string
        }
        Update: {
          community_post_id?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          notes?: string | null
          photo_url?: string | null
          started_at?: string
          status?: string
          total_calories?: number
          total_duration_seconds?: number
          user_id?: string
          workout_date?: string
          workout_type?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      seed_default_agenda_tags: {
        Args: { target_user_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "student"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "student"],
    },
  },
} as const
