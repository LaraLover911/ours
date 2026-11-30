
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activity_events": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"ref_id": string | null,"summary": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"ref_id"?: string | null,"summary": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"ref_id"?: string | null,"summary"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_events_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_log": {
                  Row: {
                    "action": string,"admin_id": string | null,"created_at": string,"detail": NonNullable<Json>,"id": number,"target_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"admin_id"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"admin_id"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"target_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_log_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_log_target_id_fkey"
      columns: ["target_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"affection_pings": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"reacted_at": string | null,"reaction": string | null,"recipient_id": string,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"reacted_at"?: string | null,"reaction"?: string | null,"recipient_id": string,"sender_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"reacted_at"?: string | null,"reaction"?: string | null,"recipient_id"?: string,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "affection_pings_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "affection_pings_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"announcements": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"emoji": string | null,"id": string,"until": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"emoji"?: string | null,"id"?: string,"until": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"emoji"?: string | null,"id"?: string,"until"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"calendar_events": {
                  Row: {
                    "all_day": boolean,"color": string,"created_at": string,"created_by": string,"ends_at": string | null,"id": string,"location": string | null,"note": string | null,"starts_at": string,"title": string,"updated_at": string,"watch_item_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "all_day"?: boolean,"color"?: string,"created_at"?: string,"created_by"?: string,"ends_at"?: string | null,"id"?: string,"location"?: string | null,"note"?: string | null,"starts_at": string,"title": string,"updated_at"?: string,"watch_item_id"?: string | null
                  }
                  Update: {
                    "all_day"?: boolean,"color"?: string,"created_at"?: string,"created_by"?: string,"ends_at"?: string | null,"id"?: string,"location"?: string | null,"note"?: string | null,"starts_at"?: string,"title"?: string,"updated_at"?: string,"watch_item_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "calendar_events_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calendar_events_watch_item_id_fkey"
      columns: ["watch_item_id"]
isOneToOne: false
      referencedRelation: "watch_items"
      referencedColumns: ["id"]
    }
                  ]
                },"calls": {
                  Row: {
                    "accepted_at": string | null,"callee_id": string,"caller_id": string,"connected_at": string | null,"created_at": string,"end_reason": string | null,"ended_at": string | null,"id": string,"kind": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"callee_id": string,"caller_id"?: string,"connected_at"?: string | null,"created_at"?: string,"end_reason"?: string | null,"ended_at"?: string | null,"id": string,"kind": string,"status"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"callee_id"?: string,"caller_id"?: string,"connected_at"?: string | null,"created_at"?: string,"end_reason"?: string | null,"ended_at"?: string | null,"id"?: string,"kind"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calls_callee_id_fkey"
      columns: ["callee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calls_caller_id_fkey"
      columns: ["caller_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"challenge_done": {
                  Row: {
                    "challenge_id": number,"created_at": string,"day": string,"note": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge_id": number,"created_at"?: string,"day"?: string,"note"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "challenge_id"?: number,"created_at"?: string,"day"?: string,"note"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenge_done_challenge_id_fkey"
      columns: ["challenge_id"]
isOneToOne: false
      referencedRelation: "challenges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_done_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"challenges": {
                  Row: {
                    "body": string,"category": string,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"category": string,"id": number
                  }
                  Update: {
                    "body"?: string,"category"?: string,"id"?: number
                  }
                  Relationships: [
                    
                  ]
                },"clip_likes": {
                  Row: {
                    "clip_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clip_id": string,"created_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "clip_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clip_likes_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clip_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"clips": {
                  Row: {
                    "author_id": string,"caption": string | null,"created_at": string,"duration": number | null,"height": number | null,"id": string,"place": string | null,"recorded_at": string | null,"video_path": string,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"caption"?: string | null,"created_at"?: string,"duration"?: number | null,"height"?: number | null,"id"?: string,"place"?: string | null,"recorded_at"?: string | null,"video_path": string,"width"?: number | null
                  }
                  Update: {
                    "author_id"?: string,"caption"?: string | null,"created_at"?: string,"duration"?: number | null,"height"?: number | null,"id"?: string,"place"?: string | null,"recorded_at"?: string | null,"video_path"?: string,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clips_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"compliments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"is_favorite": boolean,"recipient_id": string,"shown_on": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"is_favorite"?: boolean,"recipient_id": string,"shown_on"?: string | null
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"is_favorite"?: boolean,"recipient_id"?: string,"shown_on"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "compliments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "compliments_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"conversation_reads": {
                  Row: {
                    "conversation_id": string,"last_read_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_id": string,"last_read_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "conversation_id"?: string,"last_read_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversation_reads_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_reads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "created_at": string,"created_by": string | null,"emoji": string | null,"id": string,"is_default": boolean,"last_message_at": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"emoji"?: string | null,"id"?: string,"is_default"?: boolean,"last_message_at"?: string | null,"title": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"emoji"?: string | null,"id"?: string,"is_default"?: boolean,"last_message_at"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"countdowns": {
                  Row: {
                    "created_at": string,"created_by": string,"emoji": string,"id": string,"notify": boolean,"target_at": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"emoji"?: string,"id"?: string,"notify"?: boolean,"target_at": string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"emoji"?: string,"id"?: string,"notify"?: boolean,"target_at"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "countdowns_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"couple_reminders": {
                  Row: {
                    "created_at": string,"day": string,"id": number,"kind": string,"ref": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"id"?: never,"kind": string,"ref": string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"id"?: never,"kind"?: string,"ref"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"couple_settings": {
                  Row: {
                    "background_image": string | null,"hero_image": string | null,"home_message": string | null,"home_message_by": string | null,"id": number,"spotify_playlist_url": string | null,"start_date": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "background_image"?: string | null,"hero_image"?: string | null,"home_message"?: string | null,"home_message_by"?: string | null,"id"?: number,"spotify_playlist_url"?: string | null,"start_date"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "background_image"?: string | null,"hero_image"?: string | null,"home_message"?: string | null,"home_message_by"?: string | null,"id"?: number,"spotify_playlist_url"?: string | null,"start_date"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "couple_settings_home_message_by_fkey"
      columns: ["home_message_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "couple_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_photos": {
                  Row: {
                    "caption": string | null,"created_at": string,"day": string,"id": string,"path": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"created_at"?: string,"day"?: string,"id"?: string,"path": string,"user_id"?: string
                  }
                  Update: {
                    "caption"?: string | null,"created_at"?: string,"day"?: string,"id"?: string,"path"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_photos_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_questions": {
                  Row: {
                    "added_by": string | null,"created_at": string,"id": number,"question": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string | null,"created_at"?: string,"id"?: never,"question": string
                  }
                  Update: {
                    "added_by"?: string | null,"created_at"?: string,"id"?: never,"question"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_questions_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"date_ideas": {
                  Row: {
                    "budget": number | null,"category": string,"completed_at": string | null,"created_at": string,"created_by": string,"description": string | null,"duration": string | null,"id": string,"is_favorite": boolean,"link": string | null,"location": string | null,"planned_for": string | null,"reminder": boolean,"setting": string | null,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "budget"?: number | null,"category"?: string,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string,"description"?: string | null,"duration"?: string | null,"id"?: string,"is_favorite"?: boolean,"link"?: string | null,"location"?: string | null,"planned_for"?: string | null,"reminder"?: boolean,"setting"?: string | null,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "budget"?: number | null,"category"?: string,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string,"description"?: string | null,"duration"?: string | null,"id"?: string,"is_favorite"?: boolean,"link"?: string | null,"location"?: string | null,"planned_for"?: string | null,"reminder"?: boolean,"setting"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "date_ideas_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"date_votes": {
                  Row: {
                    "created_at": string,"idea_id": string,"user_id": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"idea_id": string,"user_id"?: string,"value": number
                  }
                  Update: {
                    "created_at"?: string,"idea_id"?: string,"user_id"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "date_votes_idea_id_fkey"
      columns: ["idea_id"]
isOneToOne: false
      referencedRelation: "date_ideas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "date_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"device_sessions": {
                  Row: {
                    "app_version": string | null,"battery_charging": boolean | null,"battery_level": number | null,"browser": string | null,"browser_version": string | null,"connection": string | null,"created_at": string,"device_type": string,"ended_at": string | null,"id": string,"last_heartbeat_at": string,"name": string,"os": string | null,"os_version": string | null,"pwa": boolean | null,"screen": string | null,"share": NonNullable<Json>,"user_id": string,"viewport": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "app_version"?: string | null,"battery_charging"?: boolean | null,"battery_level"?: number | null,"browser"?: string | null,"browser_version"?: string | null,"connection"?: string | null,"created_at"?: string,"device_type"?: string,"ended_at"?: string | null,"id": string,"last_heartbeat_at"?: string,"name"?: string,"os"?: string | null,"os_version"?: string | null,"pwa"?: boolean | null,"screen"?: string | null,"share"?: NonNullable<Json>,"user_id"?: string,"viewport"?: string | null
                  }
                  Update: {
                    "app_version"?: string | null,"battery_charging"?: boolean | null,"battery_level"?: number | null,"browser"?: string | null,"browser_version"?: string | null,"connection"?: string | null,"created_at"?: string,"device_type"?: string,"ended_at"?: string | null,"id"?: string,"last_heartbeat_at"?: string,"name"?: string,"os"?: string | null,"os_version"?: string | null,"pwa"?: boolean | null,"screen"?: string | null,"share"?: NonNullable<Json>,"user_id"?: string,"viewport"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "device_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"diary_comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"entry_id": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"entry_id": string,"id"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"entry_id"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "diary_comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "diary_comments_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "diary_entries"
      referencedColumns: ["id"]
    }
                  ]
                },"diary_entries": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"entry_at": string,"id": string,"image_paths": (string)[],"mood": string | null,"title": string | null,"updated_at": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"entry_at"?: string,"id"?: string,"image_paths"?: (string)[],"mood"?: string | null,"title"?: string | null,"updated_at"?: string,"visibility"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"entry_at"?: string,"id"?: string,"image_paths"?: (string)[],"mood"?: string | null,"title"?: string | null,"updated_at"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "diary_entries_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"game_content": {
                  Row: {
                    "body": NonNullable<Json>,"id": number,"kind": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": NonNullable<Json>,"id"?: never,"kind": string
                  }
                  Update: {
                    "body"?: NonNullable<Json>,"id"?: never,"kind"?: string
                  }
                  Relationships: [
                    
                  ]
                },"game_moves": {
                  Row: {
                    "created_at": string,"id": number,"move": NonNullable<Json>,"player": string,"room_id": string,"seq": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"move": NonNullable<Json>,"player": string,"room_id": string,"seq": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"move"?: NonNullable<Json>,"player"?: string,"room_id"?: string,"seq"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_moves_player_fkey"
      columns: ["player"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_moves_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "game_rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"game_responses": {
                  Row: {
                    "created_at": string,"game": string,"prompt_key": string,"user_id": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"game": string,"prompt_key": string,"user_id"?: string,"value": string
                  }
                  Update: {
                    "created_at"?: string,"game"?: string,"prompt_key"?: string,"user_id"?: string,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_responses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"game_rooms": {
                  Row: {
                    "created_at": string,"created_by": string,"finished_at": string | null,"game": string,"guest_id": string,"id": string,"rematch_of": string | null,"result": string | null,"started_at": string | null,"state": NonNullable<Json>,"status": string,"turn": string | null,"updated_at": string,"version": number,"winner": string | null,"gm_end_by_score": {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            } | null,"gm_init": {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            } | null
                  }
                  ComputedFields: "gm_end_by_score" | "gm_init"
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"finished_at"?: string | null,"game": string,"guest_id": string,"id"?: string,"rematch_of"?: string | null,"result"?: string | null,"started_at"?: string | null,"state"?: NonNullable<Json>,"status"?: string,"turn"?: string | null,"updated_at"?: string,"version"?: number,"winner"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"finished_at"?: string | null,"game"?: string,"guest_id"?: string,"id"?: string,"rematch_of"?: string | null,"result"?: string | null,"started_at"?: string | null,"state"?: NonNullable<Json>,"status"?: string,"turn"?: string | null,"updated_at"?: string,"version"?: number,"winner"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_rooms_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_rooms_guest_id_fkey"
      columns: ["guest_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_rooms_rematch_of_fkey"
      columns: ["rematch_of"]
isOneToOne: false
      referencedRelation: "game_rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"game_scores": {
                  Row: {
                    "created_at": string,"game": string,"id": string,"score": number,"total": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"game": string,"id"?: string,"score": number,"total": number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"game"?: string,"id"?: string,"score"?: number,"total"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_scores_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"game_secrets": {
                  Row: {
                    "data": NonNullable<Json>,"room_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "data"?: NonNullable<Json>,"room_id": string
                  }
                  Update: {
                    "data"?: NonNullable<Json>,"room_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_secrets_room_id_fkey"
      columns: ["room_id"]
isOneToOne: true
      referencedRelation: "game_rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"goal_steps": {
                  Row: {
                    "created_at": string,"created_by": string,"done_at": string | null,"done_by": string | null,"goal_id": string,"id": string,"sort": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"done_at"?: string | null,"done_by"?: string | null,"goal_id": string,"id"?: string,"sort"?: number,"title": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"done_at"?: string | null,"done_by"?: string | null,"goal_id"?: string,"id"?: string,"sort"?: number,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "goal_steps_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_steps_done_by_fkey"
      columns: ["done_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_steps_goal_id_fkey"
      columns: ["goal_id"]
isOneToOne: false
      referencedRelation: "goals"
      referencedColumns: ["id"]
    }
                  ]
                },"goals": {
                  Row: {
                    "created_at": string,"created_by": string,"description": string | null,"done_at": string | null,"emoji": string,"id": string,"target_date": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"description"?: string | null,"done_at"?: string | null,"emoji"?: string,"id"?: string,"target_date"?: string | null,"title": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"description"?: string | null,"done_at"?: string | null,"emoji"?: string,"id"?: string,"target_date"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "goals_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"inbox": {
                  Row: {
                    "actor_id": string | null,"area": string,"body": string | null,"created_at": string,"dedupe_key": string | null,"id": string,"kind": string,"push": boolean,"ref_id": string | null,"seen_at": string | null,"title": string,"url": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"area": string,"body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"kind"?: string,"push"?: boolean,"ref_id"?: string | null,"seen_at"?: string | null,"title": string,"url"?: string,"user_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"area"?: string,"body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"kind"?: string,"push"?: boolean,"ref_id"?: string | null,"seen_at"?: string | null,"title"?: string,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inbox_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inbox_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"integration_connections": {
                  Row: {
                    "account_label": string | null,"connected_at": string,"last_error": string | null,"provider": string,"scopes": (string)[],"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_label"?: string | null,"connected_at"?: string,"last_error"?: string | null,"provider": string,"scopes"?: (string)[],"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "account_label"?: string | null,"connected_at"?: string,"last_error"?: string | null,"provider"?: string,"scopes"?: (string)[],"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "integration_connections_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"integration_tokens": {
                  Row: {
                    "ciphertext": string,"expires_at": string | null,"provider": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ciphertext": string,"expires_at"?: string | null,"provider": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "ciphertext"?: string,"expires_at"?: string | null,"provider"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "integration_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "integration_tokens_user_id_provider_fkey"
      columns: ["user_id","provider"]
isOneToOne: true
      referencedRelation: "integration_connections"
      referencedColumns: ["user_id","provider"]
    }
                  ]
                },"invites": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"display_name": string,"email": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"display_name": string,"email": string,"role": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"display_name"?: string,"email"?: string,"role"?: string
                  }
                  Relationships: [
                    
                  ]
                },"listening_history": {
                  Row: {
                    "added_by": string | null,"artist": string | null,"dedication": string | null,"ended_at": string,"id": string,"listened_ms": number,"provider": string,"reason": string,"ref": string,"room_id": string | null,"started_at": string,"thumb": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string | null,"artist"?: string | null,"dedication"?: string | null,"ended_at"?: string,"id"?: string,"listened_ms"?: number,"provider": string,"reason": string,"ref": string,"room_id"?: string | null,"started_at": string,"thumb"?: string | null,"title": string
                  }
                  Update: {
                    "added_by"?: string | null,"artist"?: string | null,"dedication"?: string | null,"ended_at"?: string,"id"?: string,"listened_ms"?: number,"provider"?: string,"reason"?: string,"ref"?: string,"room_id"?: string | null,"started_at"?: string,"thumb"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "listening_history_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listening_history_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "listening_rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"listening_queue": {
                  Row: {
                    "added_by": string,"artist": string | null,"created_at": string,"dedication": string | null,"duration_ms": number | null,"id": string,"provider": string,"ref": string,"room_id": string,"sort": number,"thumb": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string,"artist"?: string | null,"created_at"?: string,"dedication"?: string | null,"duration_ms"?: number | null,"id"?: string,"provider": string,"ref": string,"room_id": string,"sort": number,"thumb"?: string | null,"title": string
                  }
                  Update: {
                    "added_by"?: string,"artist"?: string | null,"created_at"?: string,"dedication"?: string | null,"duration_ms"?: number | null,"id"?: string,"provider"?: string,"ref"?: string,"room_id"?: string,"sort"?: number,"thumb"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "listening_queue_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listening_queue_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "listening_rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"listening_room_members": {
                  Row: {
                    "joined_at": string,"last_seen_at": string,"room_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "joined_at"?: string,"last_seen_at"?: string,"room_id": string,"user_id": string
                  }
                  Update: {
                    "joined_at"?: string,"last_seen_at"?: string,"room_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "listening_room_members_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "listening_rooms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "listening_room_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"listening_rooms": {
                  Row: {
                    "base_at": string,"base_pos_ms": number,"created_at": string,"created_by": string,"current_item": string | null,"id": string,"name": string,"status": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "base_at"?: string,"base_pos_ms"?: number,"created_at"?: string,"created_by"?: string,"current_item"?: string | null,"id"?: string,"name"?: string,"status"?: string,"updated_at"?: string,"version"?: number
                  }
                  Update: {
                    "base_at"?: string,"base_pos_ms"?: number,"created_at"?: string,"created_by"?: string,"current_item"?: string | null,"id"?: string,"name"?: string,"status"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "listening_rooms_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"love_letters": {
                  Row: {
                    "author_id": string,"body": string,"category": string,"created_at": string,"id": string,"image_path": string | null,"open_at": string | null,"opened_at": string | null,"recipient_id": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"category": string,"created_at"?: string,"id"?: string,"image_path"?: string | null,"open_at"?: string | null,"opened_at"?: string | null,"recipient_id"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"category"?: string,"created_at"?: string,"id"?: string,"image_path"?: string | null,"open_at"?: string | null,"opened_at"?: string | null,"recipient_id"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "love_letters_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "love_letters_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"love_prefs": {
                  Row: {
                    "body": string,"category": string,"created_at": string,"id": string,"shared": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"category": string,"created_at"?: string,"id"?: string,"shared"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "body"?: string,"category"?: string,"created_at"?: string,"id"?: string,"shared"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "love_prefs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"member_rights": {
                  Row: {
                    "rights": NonNullable<Json>,"updated_at": string,"updated_by": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "rights"?: NonNullable<Json>,"updated_at"?: string,"updated_by"?: string | null,"user_id": string
                  }
                  Update: {
                    "rights"?: NonNullable<Json>,"updated_at"?: string,"updated_by"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_rights_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "member_rights_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"memories": {
                  Row: {
                    "category": string,"created_at": string,"created_by": string,"description": string | null,"happened_on": string | null,"id": string,"is_favorite": boolean,"location": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"created_by"?: string,"description"?: string | null,"happened_on"?: string | null,"id"?: string,"is_favorite"?: boolean,"location"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"created_by"?: string,"description"?: string | null,"happened_on"?: string | null,"id"?: string,"is_favorite"?: boolean,"location"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memories_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"memory_collection_items": {
                  Row: {
                    "added_at": string,"added_by": string,"collection_id": string,"memory_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"added_by"?: string,"collection_id": string,"memory_id": string
                  }
                  Update: {
                    "added_at"?: string,"added_by"?: string,"collection_id"?: string,"memory_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memory_collection_items_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memory_collection_items_collection_id_fkey"
      columns: ["collection_id"]
isOneToOne: false
      referencedRelation: "memory_collections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memory_collection_items_memory_id_fkey"
      columns: ["memory_id"]
isOneToOne: false
      referencedRelation: "memories"
      referencedColumns: ["id"]
    }
                  ]
                },"memory_collections": {
                  Row: {
                    "created_at": string,"created_by": string,"emoji": string | null,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"emoji"?: string | null,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"emoji"?: string | null,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memory_collections_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"memory_comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"memory_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"memory_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"memory_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memory_comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memory_comments_memory_id_fkey"
      columns: ["memory_id"]
isOneToOne: false
      referencedRelation: "memories"
      referencedColumns: ["id"]
    }
                  ]
                },"memory_media": {
                  Row: {
                    "created_at": string,"created_by": string,"height": number | null,"id": string,"kind": string,"memory_id": string,"path": string,"position": number,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"height"?: number | null,"id"?: string,"kind": string,"memory_id": string,"path": string,"position"?: number,"width"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"height"?: number | null,"id"?: string,"kind"?: string,"memory_id"?: string,"path"?: string,"position"?: number,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "memory_media_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memory_media_memory_id_fkey"
      columns: ["memory_id"]
isOneToOne: false
      referencedRelation: "memories"
      referencedColumns: ["id"]
    }
                  ]
                },"message_reactions": {
                  Row: {
                    "created_at": string,"emoji": string,"message_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"emoji": string,"message_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"emoji"?: string,"message_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_reactions_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"message_stars": {
                  Row: {
                    "created_at": string,"message_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"message_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"message_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_stars_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_stars_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "attachment_meta": NonNullable<Json>,"attachment_path": string | null,"body": string | null,"conversation_id": string,"created_at": string,"deleted_at": string | null,"edited_at": string | null,"id": string,"kind": string,"opened_at": string | null,"pinned_at": string | null,"pinned_by": string | null,"reply_to_id": string | null,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attachment_meta"?: NonNullable<Json>,"attachment_path"?: string | null,"body"?: string | null,"conversation_id": string,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: string,"kind"?: string,"opened_at"?: string | null,"pinned_at"?: string | null,"pinned_by"?: string | null,"reply_to_id"?: string | null,"sender_id"?: string
                  }
                  Update: {
                    "attachment_meta"?: NonNullable<Json>,"attachment_path"?: string | null,"body"?: string | null,"conversation_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: string,"kind"?: string,"opened_at"?: string | null,"pinned_at"?: string | null,"pinned_by"?: string | null,"reply_to_id"?: string | null,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_pinned_by_fkey"
      columns: ["pinned_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_reply_to_id_fkey"
      columns: ["reply_to_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moodboard_items": {
                  Row: {
                    "board": string,"body": string | null,"color": string | null,"created_at": string,"created_by": string,"credit": Json | null,"id": string,"kind": string,"path": string | null,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "board"?: string,"body"?: string | null,"color"?: string | null,"created_at"?: string,"created_by"?: string,"credit"?: Json | null,"id"?: string,"kind": string,"path"?: string | null,"url"?: string | null
                  }
                  Update: {
                    "board"?: string,"body"?: string | null,"color"?: string | null,"created_at"?: string,"created_by"?: string,"credit"?: Json | null,"id"?: string,"kind"?: string,"path"?: string | null,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "moodboard_items_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_prefs": {
                  Row: {
                    "affection_max": number,"categories": NonNullable<Json>,"previews": boolean,"quiet_calls": boolean,"quiet_from": string | null,"quiet_to": string | null,"reminders": NonNullable<Json>,"reminders_max": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "affection_max"?: number,"categories"?: NonNullable<Json>,"previews"?: boolean,"quiet_calls"?: boolean,"quiet_from"?: string | null,"quiet_to"?: string | null,"reminders"?: NonNullable<Json>,"reminders_max"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "affection_max"?: number,"categories"?: NonNullable<Json>,"previews"?: boolean,"quiet_calls"?: boolean,"quiet_from"?: string | null,"quiet_to"?: string | null,"reminders"?: NonNullable<Json>,"reminders_max"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_prefs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_achievements": {
                  Row: {
                    "key": string,"pet_id": string,"unlocked_at": string,"unlocked_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"pet_id": string,"unlocked_at"?: string,"unlocked_by"?: string | null
                  }
                  Update: {
                    "key"?: string,"pet_id"?: string,"unlocked_at"?: string,"unlocked_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_achievements_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_achievements_unlocked_by_fkey"
      columns: ["unlocked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_bond": {
                  Row: {
                    "pet_id": string,"points": number
                  }
                  ComputedFields: never
                  Insert: {
                    "pet_id": string,"points"?: number
                  }
                  Update: {
                    "pet_id"?: string,"points"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_bond_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: true
      referencedRelation: "pets"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_events": {
                  Row: {
                    "actor": string | null,"created_at": string,"data": NonNullable<Json>,"id": number,"kind": string,"pet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: never,"kind": string,"pet_id": string
                  }
                  Update: {
                    "actor"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: never,"kind"?: string,"pet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_events_actor_fkey"
      columns: ["actor"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_events_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_evolution": {
                  Row: {
                    "pet_id": string,"reached_at": string,"stage": number
                  }
                  ComputedFields: never
                  Insert: {
                    "pet_id": string,"reached_at"?: string,"stage": number
                  }
                  Update: {
                    "pet_id"?: string,"reached_at"?: string,"stage"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_evolution_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_furniture": {
                  Row: {
                    "id": string,"item_id": string,"pet_id": string,"placed_at": string,"placed_by": string | null,"room": string,"rot": number,"x": number,"z": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"item_id": string,"pet_id": string,"placed_at"?: string,"placed_by"?: string | null,"room": string,"rot"?: number,"x": number,"z": number
                  }
                  Update: {
                    "id"?: string,"item_id"?: string,"pet_id"?: string,"placed_at"?: string,"placed_by"?: string | null,"room"?: string,"rot"?: number,"x"?: number,"z"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_furniture_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "pet_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_furniture_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_furniture_placed_by_fkey"
      columns: ["placed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_garden": {
                  Row: {
                    "pet_id": string,"planted_at": string,"planted_by": string | null,"plot": number,"ready_at": string,"seed": string,"watered_at": string | null,"watered_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "pet_id": string,"planted_at"?: string,"planted_by"?: string | null,"plot": number,"ready_at": string,"seed": string,"watered_at"?: string | null,"watered_by"?: string | null
                  }
                  Update: {
                    "pet_id"?: string,"planted_at"?: string,"planted_by"?: string | null,"plot"?: number,"ready_at"?: string,"seed"?: string,"watered_at"?: string | null,"watered_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_garden_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_garden_planted_by_fkey"
      columns: ["planted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_garden_seed_fkey"
      columns: ["seed"]
isOneToOne: false
      referencedRelation: "pet_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_garden_watered_by_fkey"
      columns: ["watered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_house": {
                  Row: {
                    "floor": string,"pet_id": string,"room": string,"unlocked": boolean,"wall": string
                  }
                  ComputedFields: never
                  Insert: {
                    "floor"?: string,"pet_id": string,"room": string,"unlocked"?: boolean,"wall"?: string
                  }
                  Update: {
                    "floor"?: string,"pet_id"?: string,"room"?: string,"unlocked"?: boolean,"wall"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_house_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_inventory": {
                  Row: {
                    "item_id": string,"pet_id": string,"qty": number
                  }
                  ComputedFields: never
                  Insert: {
                    "item_id": string,"pet_id": string,"qty"?: number
                  }
                  Update: {
                    "item_id"?: string,"pet_id"?: string,"qty"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_inventory_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "pet_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_inventory_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_items": {
                  Row: {
                    "effect": NonNullable<Json>,"emoji": string,"id": string,"kind": string,"min_stage": number,"name": string,"price": number,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "effect"?: NonNullable<Json>,"emoji": string,"id": string,"kind": string,"min_stage"?: number,"name": string,"price": number,"sort"?: number
                  }
                  Update: {
                    "effect"?: NonNullable<Json>,"emoji"?: string,"id"?: string,"kind"?: string,"min_stage"?: number,"name"?: string,"price"?: number,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"pet_quests": {
                  Row: {
                    "claimed_at": string | null,"day": string,"goal": number,"progress": number,"quest": string,"reward": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string | null,"day": string,"goal": number,"progress"?: number,"quest": string,"reward": number,"user_id": string
                  }
                  Update: {
                    "claimed_at"?: string | null,"day"?: string,"goal"?: number,"progress"?: number,"quest"?: string,"reward"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_quests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_stats": {
                  Row: {
                    "clean": number,"energy": number,"hunger": number,"joy": number,"measured_at": string,"pet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clean"?: number,"energy"?: number,"hunger"?: number,"joy"?: number,"measured_at"?: string,"pet_id": string
                  }
                  Update: {
                    "clean"?: number,"energy"?: number,"hunger"?: number,"joy"?: number,"measured_at"?: string,"pet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_stats_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: true
      referencedRelation: "pets"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_story": {
                  Row: {
                    "chapter": number,"claimed_at": string,"claimed_by": string | null,"pet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter": number,"claimed_at"?: string,"claimed_by"?: string | null,"pet_id": string
                  }
                  Update: {
                    "chapter"?: number,"claimed_at"?: string,"claimed_by"?: string | null,"pet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_story_claimed_by_fkey"
      columns: ["claimed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_story_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    }
                  ]
                },"pet_trips": {
                  Row: {
                    "collected_at": string | null,"collected_by": string | null,"id": string,"loot": Json | null,"pet_id": string,"returns_at": string,"started_at": string,"started_by": string | null,"world": string
                  }
                  ComputedFields: never
                  Insert: {
                    "collected_at"?: string | null,"collected_by"?: string | null,"id"?: string,"loot"?: Json | null,"pet_id": string,"returns_at": string,"started_at"?: string,"started_by"?: string | null,"world": string
                  }
                  Update: {
                    "collected_at"?: string | null,"collected_by"?: string | null,"id"?: string,"loot"?: Json | null,"pet_id"?: string,"returns_at"?: string,"started_at"?: string,"started_by"?: string | null,"world"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pet_trips_collected_by_fkey"
      columns: ["collected_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_trips_pet_id_fkey"
      columns: ["pet_id"]
isOneToOne: false
      referencedRelation: "pets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pet_trips_started_by_fkey"
      columns: ["started_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pets": {
                  Row: {
                    "coins": number,"cosmetic": string | null,"created_at": string,"id": string,"last_cared_at": string,"name": string,"singleton": boolean,"sleeping": boolean,"stage": number,"updated_at": string,"version": number,"xp": number
                  }
                  ComputedFields: never
                  Insert: {
                    "coins"?: number,"cosmetic"?: string | null,"created_at"?: string,"id"?: string,"last_cared_at"?: string,"name"?: string,"singleton"?: boolean,"sleeping"?: boolean,"stage"?: number,"updated_at"?: string,"version"?: number,"xp"?: number
                  }
                  Update: {
                    "coins"?: number,"cosmetic"?: string | null,"created_at"?: string,"id"?: string,"last_cared_at"?: string,"name"?: string,"singleton"?: boolean,"sleeping"?: boolean,"stage"?: number,"updated_at"?: string,"version"?: number,"xp"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pets_cosmetic_fkey"
      columns: ["cosmetic"]
isOneToOne: false
      referencedRelation: "pet_items"
      referencedColumns: ["id"]
    }
                  ]
                },"places": {
                  Row: {
                    "country": string | null,"created_at": string,"created_by": string,"id": string,"kind": string,"lat": number,"lon": number,"memory_id": string | null,"name": string,"note": string | null,"visited_on": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "country"?: string | null,"created_at"?: string,"created_by"?: string,"id"?: string,"kind"?: string,"lat": number,"lon": number,"memory_id"?: string | null,"name": string,"note"?: string | null,"visited_on"?: string | null
                  }
                  Update: {
                    "country"?: string | null,"created_at"?: string,"created_by"?: string,"id"?: string,"kind"?: string,"lat"?: number,"lon"?: number,"memory_id"?: string | null,"name"?: string,"note"?: string | null,"visited_on"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "places_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_memory_id_fkey"
      columns: ["memory_id"]
isOneToOne: false
      referencedRelation: "memories"
      referencedColumns: ["id"]
    }
                  ]
                },"poll_votes": {
                  Row: {
                    "created_at": string,"message_id": string,"option": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"message_id": string,"option": number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"message_id"?: string,"option"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "poll_votes_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pops": {
                  Row: {
                    "body": string | null,"created_at": string,"id": string,"kind": string,"media_path": string | null,"recipient_id": string,"scream": boolean,"sender_id": string,"shown_at": string | null,"teaser": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"media_path"?: string | null,"recipient_id": string,"scream"?: boolean,"sender_id"?: string,"shown_at"?: string | null,"teaser"?: string | null
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"media_path"?: string | null,"recipient_id"?: string,"scream"?: boolean,"sender_id"?: string,"shown_at"?: string | null,"teaser"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pops_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pops_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "accent": string,"avatar_path": string | null,"bio": string | null,"created_at": string,"display_name": string,"id": string,"last_activity": string | null,"last_activity_at": string | null,"last_seen_at": string | null,"notify_messages": boolean,"read_receipts": boolean,"role": string,"share_activity": boolean,"share_activity_feed": boolean,"show_online": boolean,"theme": string,"today_thought": string | null,"today_thought_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accent"?: string,"avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name": string,"id": string,"last_activity"?: string | null,"last_activity_at"?: string | null,"last_seen_at"?: string | null,"notify_messages"?: boolean,"read_receipts"?: boolean,"role": string,"share_activity"?: boolean,"share_activity_feed"?: boolean,"show_online"?: boolean,"theme"?: string,"today_thought"?: string | null,"today_thought_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "accent"?: string,"avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"last_activity"?: string | null,"last_activity_at"?: string | null,"last_seen_at"?: string | null,"notify_messages"?: boolean,"read_receipts"?: boolean,"role"?: string,"share_activity"?: boolean,"share_activity_feed"?: boolean,"show_online"?: boolean,"theme"?: string,"today_thought"?: string | null,"today_thought_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_config": {
                  Row: {
                    "function_url": string | null,"id": number,"vapid_private": string | null,"vapid_public": string | null,"vapid_subject": string | null,"webhook_secret": string
                  }
                  ComputedFields: never
                  Insert: {
                    "function_url"?: string | null,"id"?: number,"vapid_private"?: string | null,"vapid_public"?: string | null,"vapid_subject"?: string | null,"webhook_secret"?: string
                  }
                  Update: {
                    "function_url"?: string | null,"id"?: number,"vapid_private"?: string | null,"vapid_public"?: string | null,"vapid_subject"?: string | null,"webhook_secret"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_log": {
                  Row: {
                    "created_at": string,"event_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_key": string
                  }
                  Update: {
                    "created_at"?: string,"event_key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"device_id": string | null,"endpoint": string,"failures": number,"id": string,"label": string | null,"last_error": string | null,"last_success_at": string | null,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"device_id"?: string | null,"endpoint": string,"failures"?: number,"id"?: string,"label"?: string | null,"last_error"?: string | null,"last_success_at"?: string | null,"p256dh": string,"user_id"?: string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"device_id"?: string | null,"endpoint"?: string,"failures"?: number,"id"?: string,"label"?: string | null,"last_error"?: string | null,"last_success_at"?: string | null,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"question_answers": {
                  Row: {
                    "answer": string,"created_at": string,"day": string,"id": string,"question_id": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"created_at"?: string,"day"?: string,"id"?: string,"question_id": number,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "answer"?: string,"created_at"?: string,"day"?: string,"id"?: string,"question_id"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "question_answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "daily_questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "question_answers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"question_schedule": {
                  Row: {
                    "day": string,"question_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"question_id": number
                  }
                  Update: {
                    "day"?: string,"question_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "question_schedule_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "daily_questions"
      referencedColumns: ["id"]
    }
                  ]
                },"scheduled_messages": {
                  Row: {
                    "body": string,"conversation_id": string,"created_at": string,"id": string,"send_at": string,"sender_id": string,"sent_message_id": string | null,"silent": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"conversation_id": string,"created_at"?: string,"id"?: string,"send_at": string,"sender_id"?: string,"sent_message_id"?: string | null,"silent"?: boolean
                  }
                  Update: {
                    "body"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"send_at"?: string,"sender_id"?: string,"sent_message_id"?: string | null,"silent"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "scheduled_messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scheduled_messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scheduled_messages_sent_message_id_fkey"
      columns: ["sent_message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    }
                  ]
                },"secret_attempts": {
                  Row: {
                    "at": string,"secret_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"secret_id": string,"user_id": string
                  }
                  Update: {
                    "at"?: string,"secret_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "secret_attempts_secret_id_fkey"
      columns: ["secret_id"]
isOneToOne: false
      referencedRelation: "secrets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "secret_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"secrets": {
                  Row: {
                    "author_id": string,"body": string | null,"code_hash": string,"created_at": string,"hint": string | null,"id": string,"kind": string,"media_path": string | null,"recipient_id": string,"title": string,"unlocked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body"?: string | null,"code_hash": string,"created_at"?: string,"hint"?: string | null,"id"?: string,"kind": string,"media_path"?: string | null,"recipient_id": string,"title": string,"unlocked_at"?: string | null
                  }
                  Update: {
                    "author_id"?: string,"body"?: string | null,"code_hash"?: string,"created_at"?: string,"hint"?: string | null,"id"?: string,"kind"?: string,"media_path"?: string | null,"recipient_id"?: string,"title"?: string,"unlocked_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "secrets_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "secrets_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"shared_notes": {
                  Row: {
                    "body": string,"color": string,"created_at": string,"created_by": string,"id": string,"pinned": boolean,"title": string,"updated_at": string,"updated_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"color"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"pinned"?: boolean,"title"?: string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Update: {
                    "body"?: string,"color"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"pinned"?: boolean,"title"?: string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "shared_notes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shared_notes_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"songs": {
                  Row: {
                    "added_by": string,"artist": string,"created_at": string,"dedication": string | null,"id": string,"title": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string,"artist": string,"created_at"?: string,"dedication"?: string | null,"id"?: string,"title": string,"url"?: string | null
                  }
                  Update: {
                    "added_by"?: string,"artist"?: string,"created_at"?: string,"dedication"?: string | null,"id"?: string,"title"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "songs_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"spotify_connections": {
                  Row: {
                    "connected_at": string,"display_name": string | null,"product": string | null,"spotify_user_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "connected_at"?: string,"display_name"?: string | null,"product"?: string | null,"spotify_user_id": string,"user_id": string
                  }
                  Update: {
                    "connected_at"?: string,"display_name"?: string | null,"product"?: string | null,"spotify_user_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "spotify_connections_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"surprises": {
                  Row: {
                    "archived_at": string | null,"author_id": string,"body": string,"created_at": string,"gift": string | null,"id": string,"image_path": string | null,"kind": string,"media_paths": (string)[],"notified_at": string | null,"opened_at": string | null,"recipient_id": string,"reveal": string,"reveal_at": string,"title": string,"voice_ms": number | null,"voice_path": string | null,"wrap": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"author_id"?: string,"body": string,"created_at"?: string,"gift"?: string | null,"id"?: string,"image_path"?: string | null,"kind"?: string,"media_paths"?: (string)[],"notified_at"?: string | null,"opened_at"?: string | null,"recipient_id": string,"reveal"?: string,"reveal_at"?: string,"title": string,"voice_ms"?: number | null,"voice_path"?: string | null,"wrap"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"author_id"?: string,"body"?: string,"created_at"?: string,"gift"?: string | null,"id"?: string,"image_path"?: string | null,"kind"?: string,"media_paths"?: (string)[],"notified_at"?: string | null,"opened_at"?: string | null,"recipient_id"?: string,"reveal"?: string,"reveal_at"?: string,"title"?: string,"voice_ms"?: number | null,"voice_path"?: string | null,"wrap"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "surprises_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "surprises_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"time_capsule_contents": {
                  Row: {
                    "body": string,"capsule_id": string,"media_paths": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"capsule_id": string,"media_paths"?: (string)[]
                  }
                  Update: {
                    "body"?: string,"capsule_id"?: string,"media_paths"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "time_capsule_contents_capsule_id_fkey"
      columns: ["capsule_id"]
isOneToOne: true
      referencedRelation: "time_capsules"
      referencedColumns: ["id"]
    }
                  ]
                },"time_capsules": {
                  Row: {
                    "author_id": string,"created_at": string,"id": string,"open_at": string,"opened_at": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"created_at"?: string,"id"?: string,"open_at": string,"opened_at"?: string | null,"title": string
                  }
                  Update: {
                    "author_id"?: string,"created_at"?: string,"id"?: string,"open_at"?: string,"opened_at"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "time_capsules_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"today_prefs": {
                  Row: {
                    "enabled": boolean,"hidden": (string)[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"hidden"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "enabled"?: boolean,"hidden"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "today_prefs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"uploads": {
                  Row: {
                    "area": string,"bucket": string,"created_at": string,"id": string,"mime_type": string,"owner_id": string,"path": string,"size_bytes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "area": string,"bucket"?: string,"created_at"?: string,"id"?: string,"mime_type": string,"owner_id"?: string,"path": string,"size_bytes": number
                  }
                  Update: {
                    "area"?: string,"bucket"?: string,"created_at"?: string,"id"?: string,"mime_type"?: string,"owner_id"?: string,"path"?: string,"size_bytes"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "uploads_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"voice_favorites": {
                  Row: {
                    "created_at": string,"note_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"note_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"note_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "voice_favorites_note_id_fkey"
      columns: ["note_id"]
isOneToOne: false
      referencedRelation: "voice_notes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "voice_favorites_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"voice_notes": {
                  Row: {
                    "author_id": string,"created_at": string,"duration_ms": number,"id": string,"listened_at": string | null,"path": string,"recipient_id": string | null,"template": string | null,"title": string | null,"waveform": (number)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"created_at"?: string,"duration_ms": number,"id"?: string,"listened_at"?: string | null,"path": string,"recipient_id"?: string | null,"template"?: string | null,"title"?: string | null,"waveform"?: (number)[]
                  }
                  Update: {
                    "author_id"?: string,"created_at"?: string,"duration_ms"?: number,"id"?: string,"listened_at"?: string | null,"path"?: string,"recipient_id"?: string | null,"template"?: string | null,"title"?: string | null,"waveform"?: (number)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "voice_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "voice_notes_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"watch_items": {
                  Row: {
                    "created_at": string,"created_by": string,"id": string,"kind": string,"link": string | null,"overview": string | null,"poster_url": string | null,"status": string,"title": string,"tmdb_id": string | null,"watched_at": string | null,"year": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"id"?: string,"kind"?: string,"link"?: string | null,"overview"?: string | null,"poster_url"?: string | null,"status"?: string,"title": string,"tmdb_id"?: string | null,"watched_at"?: string | null,"year"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"id"?: string,"kind"?: string,"link"?: string | null,"overview"?: string | null,"poster_url"?: string | null,"status"?: string,"title"?: string,"tmdb_id"?: string | null,"watched_at"?: string | null,"year"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "watch_items_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"watch_ratings": {
                  Row: {
                    "item_id": string,"stars": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "item_id": string,"stars": number,"user_id"?: string
                  }
                  Update: {
                    "item_id"?: string,"stars"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "watch_ratings_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "watch_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "watch_ratings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"watch_votes": {
                  Row: {
                    "created_at": string,"item_id": string,"user_id": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"item_id": string,"user_id"?: string,"value": number
                  }
                  Update: {
                    "created_at"?: string,"item_id"?: string,"user_id"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "watch_votes_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "watch_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "watch_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"weather_places": {
                  Row: {
                    "country": string | null,"lat": number,"lon": number,"name": string,"timezone": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "country"?: string | null,"lat": number,"lon": number,"name": string,"timezone"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "country"?: string | null,"lat"?: number,"lon"?: number,"name"?: string,"timezone"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "weather_places_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"wishlist_claims": {
                  Row: {
                    "claimed_at": string,"claimed_by": string,"item_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string,"claimed_by"?: string,"item_id": string
                  }
                  Update: {
                    "claimed_at"?: string,"claimed_by"?: string,"item_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wishlist_claims_claimed_by_fkey"
      columns: ["claimed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wishlist_claims_item_id_fkey"
      columns: ["item_id"]
isOneToOne: true
      referencedRelation: "wishlist_items"
      referencedColumns: ["id"]
    }
                  ]
                },"wishlist_items": {
                  Row: {
                    "created_at": string,"id": string,"link": string | null,"note": string | null,"owner_id": string,"price": string | null,"priority": number,"received_at": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"link"?: string | null,"note"?: string | null,"owner_id"?: string,"price"?: string | null,"priority"?: number,"received_at"?: string | null,"title": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"link"?: string | null,"note"?: string | null,"owner_id"?: string,"price"?: string | null,"priority"?: number,"received_at"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wishlist_items_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"wrapped_cards": {
                  Row: {
                    "card": string,"created_at": string,"id": string,"period": string,"saved_by": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "card": string,"created_at"?: string,"id"?: string,"period": string,"saved_by"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "card"?: string,"created_at"?: string,"id"?: string,"period"?: string,"saved_by"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "wrapped_cards_saved_by_fkey"
      columns: ["saved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_announce":
{ Args: { "p_body": string,"p_emoji"?: string,"p_hours"?: number,"p_push"?: boolean }; Returns: string
                           },
"admin_announce_end":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_guard":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"admin_note":
{ Args: { "p_action": string,"p_detail": Json,"p_target": string }; Returns: undefined
                           },
"admin_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_pet_care":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"admin_pet_grant":
{ Args: { "p_coins"?: number,"p_item"?: string,"p_qty"?: number,"p_xp"?: number }; Returns: Json
                           },
"admin_ping":
{ Args: { "p_title": string,"p_url"?: string }; Returns: boolean
                           },
"admin_set_question":
{ Args: { "p_day"?: string,"p_question": string }; Returns: number
                           },
"admin_set_right":
{ Args: { "p_allowed": boolean,"p_right": string,"p_user": string }; Returns: Json
                           },
"berlin_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"call_set_status":
{ Args: { "call_id": string,"next_status": string,"reason"?: string }; Returns: string
                           },
"can":
{ Args: { "p_right": string }; Returns: boolean
                           },
"capsule_create":
{ Args: { "p_body": string,"p_media"?: (string)[],"p_open_at": string,"p_title": string }; Returns: string
                           },
"capsule_mark_opened":
{ Args: { "p_id": string }; Returns: undefined
                           },
"challenge_complete":
{ Args: { "p_note"?: string }; Returns: undefined
                           },
"challenge_today":
{ Args: Record<PropertyKey, never>; Returns: {
              "body": string,
"category": string,
"id": number
            }
                          SetofOptions: {
        from: "*"
        to: "challenges"
        isOneToOne: true
        isSetofReturn: false
      } },
"chess_any_legal":
{ Args: { "b": string,"castling": string,"ep": number,"white": boolean }; Returns: boolean
                           },
"chess_apply":
{ Args: { "b": string,"ep": number,"fsq": number,"promo": string,"tsq": number }; Returns: string
                           },
"chess_attacked":
{ Args: { "b": string,"by_white": boolean,"sq": number }; Returns: boolean
                           },
"chess_legal":
{ Args: { "b": string,"castling": string,"ep": number,"fsq": number,"tsq": number,"white": boolean }; Returns: boolean
                           },
"chess_name":
{ Args: { "sq": number }; Returns: string
                           },
"chess_sq":
{ Args: { "b": string,"c": number,"r": number }; Returns: string
                           },
"chess_targets":
{ Args: { "b": string,"castling": string,"ep": number,"fsq": number }; Returns: (number)[]
                           },
"compliment_today":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"couple_daily":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"couple_wrapped":
{ Args: { "p_month"?: number,"p_year": number }; Returns: Json
                           },
"daily_photo_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "posted": boolean,"user_id": string
            }[]
                           },
"device_end":
{ Args: { "device_id": string }; Returns: undefined
                           },
"device_heartbeat":
{ Args: { "info": Json }; Returns: Json
                           },
"devices_overview":
{ Args: Record<PropertyKey, never>; Returns: {
              "app_version": string,"battery_charging": boolean,"battery_level": number,"browser": string,"browser_version": string,"connection": string,"created_at": string,"device_type": string,"id": string,"last_heartbeat_at": string,"mine": boolean,"name": string,"online": boolean,"os": string,"os_version": string,"pwa": boolean,"screen": string,"server_time": string,"share": Json,"user_id": string,"viewport": string
            }[]
                           },
"game_accept":
{ Args: { "p_room": string }; Returns: Json
                           },
"game_clock":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"game_counterpart":
{ Args: { "g": string }; Returns: string
                           },
"game_create":
{ Args: { "p_game": string,"p_rematch_of"?: string }; Returns: string
                           },
"game_leave":
{ Args: { "p_room": string }; Returns: Json
                           },
"game_move":
{ Args: { "p_move": Json,"p_room": string }; Returns: Json
                           },
"game_progress":
{ Args: Record<PropertyKey, never>; Returns: {
              "game": string,"prompt_key": string,"user_id": string
            }[]
                           },
"game_scoreboard":
{ Args: Record<PropertyKey, never>; Returns: {
              "draws": number,"game": string,"played": number,"user_id": string,"wins": number
            }[]
                           },
"gm_add_score":
{ Args: { "n"?: number,"s": Json,"uid": string }; Returns: Json
                           },
"gm_draw":
{ Args: { "content_kind": string,"n": number,"not_in"?: (number)[] }; Returns: Json
                           },
"gm_end":
{ Args: { "r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']>,"res": string,"who": string }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gm_end_by_score":
{ Args: { "r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "game_rooms"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gm_init":
{ Args: { "r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "game_rooms"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gm_int":
{ Args: { "k": string,"m": Json }; Returns: number
                           },
"gm_other":
{ Args: { "r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']>,"uid": string }; Returns: string
                           },
"gm_save":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: Json
                           },
"gm_submit":
{ Args: { "answer": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: Json
                           },
"gp_chess":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_connect4":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_datechallenge":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_guess":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_memory":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_quiz":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_reaction":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_thisorthat":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_tictactoe":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"gp_truthordare":
{ Args: { "m": Json,"me": string,"r": Omit<Database["public"]['Tables']["game_rooms"]['Row'], Database["public"]['Tables']["game_rooms"]['ComputedFields']> }; Returns: {
              "created_at": string,
"created_by": string,
"finished_at": string | null,
"game": string,
"guest_id": string,
"id": string,
"rematch_of": string | null,
"result": string | null,
"started_at": string | null,
"state": NonNullable<Json>,
"status": string,
"turn": string | null,
"updated_at": string,
"version": number,
"winner": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "game_rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"has_answered":
{ Args: { "q_day": string,"q_id": number }; Returns: boolean
                           },
"has_game_response":
{ Args: { "g": string,"k": string }; Returns: boolean
                           },
"inbox_add":
{ Args: { "p_actor": string,"p_area": string,"p_body"?: string,"p_dedupe"?: string,"p_kind": string,"p_push": boolean,"p_ref": string,"p_title": string,"p_url": string,"p_user": string }; Returns: boolean
                           },
"inbox_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "area": string,"unseen": number
            }[]
                           },
"inbox_seen":
{ Args: { "p_area"?: string }; Returns: number
                           },
"integration_mark":
{ Args: { "p_error": string,"p_provider": string,"p_status": string }; Returns: undefined
                           },
"integration_save":
{ Args: { "p_ciphertext": string,"p_expires_at": string,"p_label": string,"p_provider": string,"p_scopes": (string)[] }; Returns: undefined
                           },
"integration_token":
{ Args: { "p_provider": string }; Returns: {
              "ciphertext": string,"expires_at": string
            }[]
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_member":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"listen_add":
{ Args: { "p_artist": string,"p_dedication": string,"p_duration_ms": number,"p_provider": string,"p_ref": string,"p_room": string,"p_thumb": string,"p_title": string }; Returns: string
                           },
"listen_control":
{ Args: { "p_action": string,"p_expect"?: string,"p_item"?: string,"p_pos_ms"?: number,"p_room": string }; Returns: Json
                           },
"listen_create":
{ Args: { "p_name"?: string }; Returns: string
                           },
"listen_move":
{ Args: { "p_dir": number,"p_item": string }; Returns: undefined
                           },
"listen_pos":
{ Args: { "dur": number,"r": Omit<Database["public"]['Tables']["listening_rooms"]['Row'], Database["public"]['Tables']["listening_rooms"]['ComputedFields']> }; Returns: number
                           },
"listen_remove":
{ Args: { "p_item": string }; Returns: undefined
                           },
"listen_set_duration":
{ Args: { "p_item": string,"p_ms": number }; Returns: undefined
                           },
"listen_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"listen_touch":
{ Args: { "p_room": string }; Returns: undefined
                           },
"listen_touch_room":
{ Args: { "p_room": string }; Returns: undefined
                           },
"log_activity":
{ Args: { "actor": string,"event_kind": string,"ref": string,"text_summary": string }; Returns: undefined
                           },
"mark_letter_opened":
{ Args: { "letter_id": string }; Returns: undefined
                           },
"mark_pop_shown":
{ Args: { "pop_id": string }; Returns: undefined
                           },
"mark_surprise_opened":
{ Args: { "surprise_id": string }; Returns: undefined
                           },
"media_readable":
{ Args: { "p_name": string }; Returns: boolean
                           },
"member_crud":
{ Args: { "owner_col"?: string,"t": string }; Returns: undefined
                           },
"message_forward":
{ Args: { "p_conversation": string,"p_id": string }; Returns: string
                           },
"message_pin":
{ Args: { "p_id": string,"p_pin": boolean }; Returns: string
                           },
"note_save":
{ Args: { "p_body": string,"p_id": string,"p_title": string,"p_version": number }; Returns: Json
                           },
"open_snap":
{ Args: { "p_id": string }; Returns: string
                           },
"partner_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"pet_act":
{ Args: { "p_action": string,"p_item"?: string }; Returns: Json
                           },
"pet_buy":
{ Args: { "p_item": string,"p_qty"?: number }; Returns: Json
                           },
"pet_claim":
{ Args: { "p_quest": string }; Returns: Json
                           },
"pet_decayed":
{ Args: { "at": string,"s": Omit<Database["public"]['Tables']["pet_stats"]['Row'], Database["public"]['Tables']["pet_stats"]['ComputedFields']>,"sleeping": boolean }; Returns: {
              "clean": number,
"energy": number,
"hunger": number,
"joy": number,
"measured_at": string,
"pet_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "pet_stats"
        isOneToOne: true
        isSetofReturn: false
      } },
"pet_furnish":
{ Args: { "p_action": string,"p_id"?: string,"p_item"?: string,"p_room"?: string,"p_rot"?: number,"p_x"?: number,"p_z"?: number }; Returns: Json
                           },
"pet_garden_act":
{ Args: { "p_action": string,"p_plot": number,"p_seed"?: string }; Returns: Json
                           },
"pet_minigame":
{ Args: { "p_score": number }; Returns: Json
                           },
"pet_mood":
{ Args: { "away_hours": number,"s": Omit<Database["public"]['Tables']["pet_stats"]['Row'], Database["public"]['Tables']["pet_stats"]['ComputedFields']>,"sleeping": boolean }; Returns: string
                           },
"pet_plots":
{ Args: { "pid": string }; Returns: number
                           },
"pet_quest_step":
{ Args: { "n"?: number,"q": string,"uid": string }; Returns: undefined
                           },
"pet_quests_ensure":
{ Args: { "uid": string }; Returns: undefined
                           },
"pet_rename":
{ Args: { "p_name": string }; Returns: undefined
                           },
"pet_season":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"pet_state":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"pet_story_claim":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"pet_story_progress":
{ Args: { "pid": string }; Returns: Json
                           },
"pet_the":
{ Args: Record<PropertyKey, never>; Returns: {
              "coins": number,
"cosmetic": string | null,
"created_at": string,
"id": string,
"last_cared_at": string,
"name": string,
"singleton": boolean,
"sleeping": boolean,
"stage": number,
"updated_at": string,
"version": number,
"xp": number
            }
                          SetofOptions: {
        from: "*"
        to: "pets"
        isOneToOne: true
        isSetofReturn: false
      } },
"pet_trip_collect":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"pet_trip_start":
{ Args: { "p_world": string }; Returns: Json
                           },
"pet_unlock":
{ Args: { "k": string,"pid": string,"uid": string }; Returns: undefined
                           },
"pet_wear":
{ Args: { "p_item": string }; Returns: Json
                           },
"pet_world":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"pet_worlds":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"poll_vote":
{ Args: { "p_id": string,"p_option": number }; Returns: undefined
                           },
"posted_photo_on":
{ Args: { "d": string }; Returns: boolean
                           },
"push_dispatch":
{ Args: { "actor": string,"event_type": string,"record_id": string }; Returns: undefined
                           },
"push_due_drops":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"push_public_key":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"push_register":
{ Args: { "sub_auth": string,"sub_device": string,"sub_endpoint": string,"sub_label": string,"sub_p256dh": string }; Returns: string
                           },
"question_for_day":
{ Args: { "q_day"?: string }; Returns: {
              "day": string,"question": string,"question_id": number
            }[]
                           },
"question_progress":
{ Args: { "q_day"?: string }; Returns: {
              "answered_at": string,"user_id": string
            }[]
                           },
"quiet_now":
{ Args: { "p_user": string }; Returns: boolean
                           },
"react_affection":
{ Args: { "p_id": string,"p_reaction"?: string }; Returns: undefined
                           },
"reminder_add":
{ Args: { "p_actor": string,"p_area": string,"p_body"?: string,"p_kind": string,"p_ref": string,"p_title": string,"p_url": string,"p_user": string }; Returns: boolean
                           },
"reminders_tick":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"right_keys":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"sealed_letters":
{ Args: Record<PropertyKey, never>; Returns: {
              "author_id": string,"category": string,"created_at": string,"id": string,"open_at": string,"recipient_id": string
            }[]
                           },
"sealed_surprises":
{ Args: Record<PropertyKey, never>; Returns: {
              "author_id": string,"created_at": string,"id": string,"kind": string,"reveal": string,"reveal_at": string,"wrap": string
            }[]
                           },
"secret_create":
{ Args: { "p_body"?: string,"p_code": string,"p_hint"?: string,"p_kind": string,"p_media_path"?: string,"p_title": string }; Returns: string
                           },
"secret_normalize":
{ Args: { "p": string }; Returns: string
                           },
"secret_unlock":
{ Args: { "p_code": string,"p_id": string }; Returns: Json
                           },
"secrets_for_me":
{ Args: Record<PropertyKey, never>; Returns: {
              "author_id": string,"body": string,"created_at": string,"hint": string,"id": string,"kind": string,"media_path": string,"title": string,"tries_left": number,"unlocked_at": string
            }[]
                           },
"send_affection":
{ Args: { "p_kind": string }; Returns: {
              "created_at": string,
"id": string,
"kind": string,
"reacted_at": string | null,
"reaction": string | null,
"recipient_id": string,
"sender_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "affection_pings"
        isOneToOne: true
        isSetofReturn: false
      } },
"send_scheduled":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"snap_deletable":
{ Args: { "p_name": string }; Returns: boolean
                           },
"spotify_save":
{ Args: { "p_name": string,"p_product": string,"p_user": string }; Returns: undefined
                           },
"surprise_archive":
{ Args: { "p_archived"?: boolean,"p_id": string }; Returns: undefined
                           },
"today_picks":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"unread_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "conversation_id": string,"unread": number
            }[]
                           },
"voice_listened":
{ Args: { "p_id": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
