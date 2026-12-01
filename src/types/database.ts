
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
            "ai_jobs": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"credits_reserved": number,"error_message": string | null,"id": string,"input_json": Json | null,"job_type": string,"module_id": string | null,"result_ref": string | null,"started_at": string | null,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"credits_reserved"?: number,"error_message"?: string | null,"id"?: string,"input_json"?: Json | null,"job_type": string,"module_id"?: string | null,"result_ref"?: string | null,"started_at"?: string | null,"status"?: string,"user_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"credits_reserved"?: number,"error_message"?: string | null,"id"?: string,"input_json"?: Json | null,"job_type"?: string,"module_id"?: string | null,"result_ref"?: string | null,"started_at"?: string | null,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_jobs_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_usage_logs": {
                  Row: {
                    "anonymous_report_id": string | null,"cost_usd": number,"created_at": string,"id": string,"input_tokens": number,"job_id": string | null,"latency_ms": number | null,"model": string,"output_tokens": number,"prompt_version": string | null,"provider": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anonymous_report_id"?: string | null,"cost_usd"?: number,"created_at"?: string,"id"?: string,"input_tokens"?: number,"job_id"?: string | null,"latency_ms"?: number | null,"model": string,"output_tokens"?: number,"prompt_version"?: string | null,"provider": string,"user_id"?: string | null
                  }
                  Update: {
                    "anonymous_report_id"?: string | null,"cost_usd"?: number,"created_at"?: string,"id"?: string,"input_tokens"?: number,"job_id"?: string | null,"latency_ms"?: number | null,"model"?: string,"output_tokens"?: number,"prompt_version"?: string | null,"provider"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_logs_anonymous_report_id_fkey"
      columns: ["anonymous_report_id"]
isOneToOne: false
      referencedRelation: "anonymous_reports"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ai_usage_logs_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "ai_jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"anonymous_reports": {
                  Row: {
                    "category": string | null,"claim_token_hash": string,"claimed_at": string | null,"claimed_by": string | null,"claimed_report_id": string | null,"completed_at": string | null,"created_at": string,"email": string | null,"error_message": string | null,"expires_at": string,"id": string,"ideas": Json | null,"ip_hash": string,"keyword": string,"model": string | null,"prompt_version": string | null,"report_json": Json | null,"score": number | null,"status": string,"target_market": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"claim_token_hash": string,"claimed_at"?: string | null,"claimed_by"?: string | null,"claimed_report_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"email"?: string | null,"error_message"?: string | null,"expires_at"?: string,"id"?: string,"ideas"?: Json | null,"ip_hash": string,"keyword": string,"model"?: string | null,"prompt_version"?: string | null,"report_json"?: Json | null,"score"?: number | null,"status"?: string,"target_market"?: string | null
                  }
                  Update: {
                    "category"?: string | null,"claim_token_hash"?: string,"claimed_at"?: string | null,"claimed_by"?: string | null,"claimed_report_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"email"?: string | null,"error_message"?: string | null,"expires_at"?: string,"id"?: string,"ideas"?: Json | null,"ip_hash"?: string,"keyword"?: string,"model"?: string | null,"prompt_version"?: string | null,"report_json"?: Json | null,"score"?: number | null,"status"?: string,"target_market"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "anonymous_reports_claimed_report_id_fkey"
      columns: ["claimed_report_id"]
isOneToOne: false
      referencedRelation: "research_reports"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": number,"metadata": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"metadata"?: NonNullable<Json>
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"metadata"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"billing_customers": {
                  Row: {
                    "created_at": string,"provider": string,"provider_customer_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"provider": string,"provider_customer_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"provider"?: string,"provider_customer_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"credit_transactions": {
                  Row: {
                    "amount": number,"balance_after": number,"created_at": string,"description": string | null,"id": string,"idempotency_key": string,"reference_id": string | null,"transaction_type": string,"wallet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"balance_after": number,"created_at"?: string,"description"?: string | null,"id"?: string,"idempotency_key": string,"reference_id"?: string | null,"transaction_type": string,"wallet_id": string
                  }
                  Update: {
                    "amount"?: number,"balance_after"?: number,"created_at"?: string,"description"?: string | null,"id"?: string,"idempotency_key"?: string,"reference_id"?: string | null,"transaction_type"?: string,"wallet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "credit_transactions_wallet_id_fkey"
      columns: ["wallet_id"]
isOneToOne: false
      referencedRelation: "credit_wallets"
      referencedColumns: ["id"]
    }
                  ]
                },"credit_wallets": {
                  Row: {
                    "balance": number,"id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "balance"?: number,"id"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "balance"?: number,"id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"email_log": {
                  Row: {
                    "created_at": string,"id": string,"provider": string | null,"provider_message_id": string | null,"template": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"provider"?: string | null,"provider_message_id"?: string | null,"template": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"provider"?: string | null,"provider_message_id"?: string | null,"template"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"feedback": {
                  Row: {
                    "created_at": string,"id": string,"message": string,"page": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"message": string,"page"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"message"?: string,"page"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"leads": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"source": string | null,"status": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"source"?: string | null,"status"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"source"?: string | null,"status"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"modules": {
                  Row: {
                    "code": string,"created_at": string,"id": string,"name": string,"slug": string,"sort_order": number,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"id"?: string,"name": string,"slug": string,"sort_order"?: number,"status"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payment_events": {
                  Row: {
                    "created_at": string,"error": string | null,"event_id": string,"event_type": string,"id": string,"payload": NonNullable<Json>,"payload_hash": string,"processed_at": string | null,"provider": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"error"?: string | null,"event_id": string,"event_type": string,"id"?: string,"payload": NonNullable<Json>,"payload_hash": string,"processed_at"?: string | null,"provider": string
                  }
                  Update: {
                    "created_at"?: string,"error"?: string | null,"event_id"?: string,"event_type"?: string,"id"?: string,"payload"?: NonNullable<Json>,"payload_hash"?: string,"processed_at"?: string | null,"provider"?: string
                  }
                  Relationships: [
                    
                  ]
                },"plan_modules": {
                  Row: {
                    "module_id": string,"plan_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "module_id": string,"plan_id": string
                  }
                  Update: {
                    "module_id"?: string,"plan_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_modules_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_modules_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "active": boolean,"allows_deep": boolean,"code": string,"created_at": string,"credits_per_period": number,"currency": string,"id": string,"interval": string,"name": string,"price_cents": number,"provider_price_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"allows_deep"?: boolean,"code": string,"created_at"?: string,"credits_per_period"?: number,"currency"?: string,"id"?: string,"interval": string,"name": string,"price_cents": number,"provider_price_id"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"allows_deep"?: boolean,"code"?: string,"created_at"?: string,"credits_per_period"?: number,"currency"?: string,"id"?: string,"interval"?: string,"name"?: string,"price_cents"?: number,"provider_price_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"product_ideas": {
                  Row: {
                    "created_at": string,"data": NonNullable<Json>,"id": string,"is_saved": boolean,"keyword": string | null,"niche": string | null,"position": number | null,"project_id": string,"report_id": string | null,"score": number | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"is_saved"?: boolean,"keyword"?: string | null,"niche"?: string | null,"position"?: number | null,"project_id": string,"report_id"?: string | null,"score"?: number | null,"title": string
                  }
                  Update: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"is_saved"?: boolean,"keyword"?: string | null,"niche"?: string | null,"position"?: number | null,"project_id"?: string,"report_id"?: string | null,"score"?: number | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_ideas_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_ideas_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "research_reports"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"email": string,"full_name": string | null,"id": string,"is_admin": boolean,"language": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"email": string,"full_name"?: string | null,"id": string,"is_admin"?: boolean,"language"?: string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string,"is_admin"?: boolean,"language"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"projects": {
                  Row: {
                    "created_at": string,"id": string,"module_id": string | null,"status": string,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"module_id"?: string | null,"status"?: string,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"module_id"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"recommendations": {
                  Row: {
                    "created_at": string,"id": string,"module_id": string,"status": string,"trigger": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"module_id": string,"status"?: string,"trigger": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"module_id"?: string,"status"?: string,"trigger"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recommendations_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    }
                  ]
                },"research_reports": {
                  Row: {
                    "category": string | null,"created_at": string,"depth": string,"id": string,"keyword": string,"model": string | null,"project_id": string,"prompt_version": string | null,"report_json": NonNullable<Json>,"score": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"created_at"?: string,"depth"?: string,"id"?: string,"keyword": string,"model"?: string | null,"project_id": string,"prompt_version"?: string | null,"report_json": NonNullable<Json>,"score"?: number | null
                  }
                  Update: {
                    "category"?: string | null,"created_at"?: string,"depth"?: string,"id"?: string,"keyword"?: string,"model"?: string | null,"project_id"?: string,"prompt_version"?: string | null,"report_json"?: NonNullable<Json>,"score"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "research_reports_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "cancel_at_period_end": boolean,"created_at": string,"current_period_end": string | null,"current_period_start": string | null,"id": string,"last_event_at": string | null,"plan_id": string,"provider": string,"provider_customer_id": string | null,"provider_subscription_id": string | null,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"id"?: string,"last_event_at"?: string | null,"plan_id": string,"provider": string,"provider_customer_id"?: string | null,"provider_subscription_id"?: string | null,"status": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"id"?: string,"last_event_at"?: string | null,"plan_id"?: string,"provider"?: string,"provider_customer_id"?: string | null,"provider_subscription_id"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"user_events": {
                  Row: {
                    "created_at": string,"event_name": string,"id": number,"properties": NonNullable<Json>,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_name": string,"id"?: never,"properties"?: NonNullable<Json>,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"event_name"?: string,"id"?: never,"properties"?: NonNullable<Json>,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"waitlist_entries": {
                  Row: {
                    "created_at": string,"module_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"module_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"module_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "waitlist_entries_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_members": {
                  Row: {
                    "created_at": string,"role": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_members_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string,"settings": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id": string,"settings"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"settings"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "billing_apply_event":
{ Args: { "p_event": string,"p_sub": Json }; Returns: string
                           },
"credit_apply":
{ Args: { "p_amount": number,"p_desc"?: string,"p_key": string,"p_ref"?: string,"p_type": string,"p_user": string }; Returns: number
                           },
"credit_cycle_start":
{ Args: { "p_anchor": string,"p_now": string }; Returns: string
                           },
"credit_grant_due":
{ Args: { "p_now"?: string }; Returns: number
                           },
"credit_grant_for_user":
{ Args: { "p_now"?: string,"p_user": string }; Returns: number
                           },
"credit_reset_period":
{ Args: { "p_allowance": number,"p_key": string,"p_user": string }; Returns: number
                           },
"free_tool_claim":
{ Args: { "p_token_hash": string,"p_user": string }; Returns: string
                           },
"free_tool_complete":
{ Args: { "p_id": string,"p_ideas": Json,"p_model": string,"p_prompt_version": string,"p_report": Json,"p_score": number }; Returns: undefined
                           },
"free_tool_fail":
{ Args: { "p_error": string,"p_id": string }; Returns: undefined
                           },
"free_tool_purge":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"free_tool_set_lead":
{ Args: { "p_email": string,"p_token_hash": string }; Returns: string
                           },
"free_tool_start":
{ Args: { "p_category": string,"p_daily_cap"?: number,"p_ip_hash": string,"p_keyword": string,"p_market": string,"p_per_ip"?: number,"p_token_hash": string }; Returns: string
                           },
"is_workspace_member":
{ Args: { "p_workspace": string }; Returns: boolean
                           },
"join_waitlist":
{ Args: { "p_slug": string }; Returns: boolean
                           },
"my_allows_deep":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"my_modules":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"research_complete_job":
{ Args: { "p_ideas": Json,"p_job": string,"p_model": string,"p_prompt_version": string,"p_report": Json,"p_score": number }; Returns: string
                           },
"research_create_job":
{ Args: { "p_cost": number,"p_input": Json,"p_job_type": string,"p_title": string,"p_user": string,"p_workspace": string }; Returns: {
              "job_id": string,"project_id": string
            }[]
                           },
"research_fail_job":
{ Args: { "p_error": string,"p_job": string }; Returns: undefined
                           },
"research_fail_stale_jobs":
{ Args: { "p_user": string }; Returns: number
                           },
"research_start_job":
{ Args: { "p_job": string }; Returns: boolean
                           },
"submit_feedback":
{ Args: { "p_message": string,"p_page"?: string }; Returns: string
                           },
"user_allows_deep":
{ Args: { "p_user": string }; Returns: boolean
                           },
"user_modules":
{ Args: { "p_user"?: string }; Returns: string[]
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
