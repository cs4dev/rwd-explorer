
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "cohort": {
                  Row: {
                    "cohort_definition_id": number,"cohort_end_date": string,"cohort_start_date": string,"subject_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cohort_definition_id": number,"cohort_end_date": string,"cohort_start_date": string,"subject_id": number
                  }
                  Update: {
                    "cohort_definition_id"?: number,"cohort_end_date"?: string,"cohort_start_date"?: string,"subject_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "cohort_cohort_definition_id_fkey"
      columns: ["cohort_definition_id"]
isOneToOne: false
      referencedRelation: "cohort_definition"
      referencedColumns: ["cohort_definition_id"]
    },{
      foreignKeyName: "cohort_cohort_definition_id_fkey"
      columns: ["cohort_definition_id"]
isOneToOne: false
      referencedRelation: "cohort_summary"
      referencedColumns: ["cohort_definition_id"]
    },{
      foreignKeyName: "cohort_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "cohort_person"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "cohort_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "person"
      referencedColumns: ["person_id"]
    }
                  ]
                },"cohort_definition": {
                  Row: {
                    "cohort_definition_description": string | null,"cohort_definition_id": number,"cohort_definition_name": string,"cohort_definition_syntax": string | null,"cohort_initiation_date": string | null,"definition_type_concept_id": number,"subject_concept_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cohort_definition_description"?: string | null,"cohort_definition_id": number,"cohort_definition_name": string,"cohort_definition_syntax"?: string | null,"cohort_initiation_date"?: string | null,"definition_type_concept_id"?: number,"subject_concept_id"?: number
                  }
                  Update: {
                    "cohort_definition_description"?: string | null,"cohort_definition_id"?: number,"cohort_definition_name"?: string,"cohort_definition_syntax"?: string | null,"cohort_initiation_date"?: string | null,"definition_type_concept_id"?: number,"subject_concept_id"?: number
                  }
                  Relationships: [
                    
                  ]
                },"concept": {
                  Row: {
                    "concept_class_id": string,"concept_code": string,"concept_id": number,"concept_name": string,"domain_id": string,"invalid_reason": string | null,"standard_concept": string | null,"valid_end_date": string,"valid_start_date": string,"vocabulary_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "concept_class_id": string,"concept_code": string,"concept_id": number,"concept_name": string,"domain_id": string,"invalid_reason"?: string | null,"standard_concept"?: string | null,"valid_end_date": string,"valid_start_date": string,"vocabulary_id": string
                  }
                  Update: {
                    "concept_class_id"?: string,"concept_code"?: string,"concept_id"?: number,"concept_name"?: string,"domain_id"?: string,"invalid_reason"?: string | null,"standard_concept"?: string | null,"valid_end_date"?: string,"valid_start_date"?: string,"vocabulary_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"condition_occurrence": {
                  Row: {
                    "condition_concept_id": number,"condition_end_date": string | null,"condition_end_datetime": string | null,"condition_occurrence_id": number,"condition_source_concept_id": number | null,"condition_source_value": string | null,"condition_start_date": string,"condition_start_datetime": string | null,"condition_status_concept_id": number | null,"condition_status_source_value": string | null,"condition_type_concept_id": number,"person_id": number,"provider_id": number | null,"stop_reason": string | null,"visit_detail_id": number | null,"visit_occurrence_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "condition_concept_id": number,"condition_end_date"?: string | null,"condition_end_datetime"?: string | null,"condition_occurrence_id": number,"condition_source_concept_id"?: number | null,"condition_source_value"?: string | null,"condition_start_date": string,"condition_start_datetime"?: string | null,"condition_status_concept_id"?: number | null,"condition_status_source_value"?: string | null,"condition_type_concept_id": number,"person_id": number,"provider_id"?: number | null,"stop_reason"?: string | null,"visit_detail_id"?: number | null,"visit_occurrence_id"?: number | null
                  }
                  Update: {
                    "condition_concept_id"?: number,"condition_end_date"?: string | null,"condition_end_datetime"?: string | null,"condition_occurrence_id"?: number,"condition_source_concept_id"?: number | null,"condition_source_value"?: string | null,"condition_start_date"?: string,"condition_start_datetime"?: string | null,"condition_status_concept_id"?: number | null,"condition_status_source_value"?: string | null,"condition_type_concept_id"?: number,"person_id"?: number,"provider_id"?: number | null,"stop_reason"?: string | null,"visit_detail_id"?: number | null,"visit_occurrence_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "condition_occurrence_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "cohort_person"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "condition_occurrence_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "person"
      referencedColumns: ["person_id"]
    }
                  ]
                },"drug_era": {
                  Row: {
                    "drug_concept_id": number,"drug_era_end_date": string,"drug_era_id": number,"drug_era_start_date": string,"drug_exposure_count": number | null,"gap_days": number | null,"person_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "drug_concept_id": number,"drug_era_end_date": string,"drug_era_id": number,"drug_era_start_date": string,"drug_exposure_count"?: number | null,"gap_days"?: number | null,"person_id": number
                  }
                  Update: {
                    "drug_concept_id"?: number,"drug_era_end_date"?: string,"drug_era_id"?: number,"drug_era_start_date"?: string,"drug_exposure_count"?: number | null,"gap_days"?: number | null,"person_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "drug_era_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "cohort_person"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "drug_era_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "person"
      referencedColumns: ["person_id"]
    }
                  ]
                },"drug_exposure": {
                  Row: {
                    "days_supply": number | null,"dose_unit_source_value": string | null,"drug_concept_id": number,"drug_exposure_end_date": string,"drug_exposure_end_datetime": string | null,"drug_exposure_id": number,"drug_exposure_start_date": string,"drug_exposure_start_datetime": string | null,"drug_source_concept_id": number | null,"drug_source_value": string | null,"drug_type_concept_id": number,"lot_number": string | null,"person_id": number,"provider_id": number | null,"quantity": number | null,"refills": number | null,"route_concept_id": number | null,"route_source_value": string | null,"sig": string | null,"stop_reason": string | null,"verbatim_end_date": string | null,"visit_detail_id": number | null,"visit_occurrence_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "days_supply"?: number | null,"dose_unit_source_value"?: string | null,"drug_concept_id": number,"drug_exposure_end_date": string,"drug_exposure_end_datetime"?: string | null,"drug_exposure_id": number,"drug_exposure_start_date": string,"drug_exposure_start_datetime"?: string | null,"drug_source_concept_id"?: number | null,"drug_source_value"?: string | null,"drug_type_concept_id": number,"lot_number"?: string | null,"person_id": number,"provider_id"?: number | null,"quantity"?: number | null,"refills"?: number | null,"route_concept_id"?: number | null,"route_source_value"?: string | null,"sig"?: string | null,"stop_reason"?: string | null,"verbatim_end_date"?: string | null,"visit_detail_id"?: number | null,"visit_occurrence_id"?: number | null
                  }
                  Update: {
                    "days_supply"?: number | null,"dose_unit_source_value"?: string | null,"drug_concept_id"?: number,"drug_exposure_end_date"?: string,"drug_exposure_end_datetime"?: string | null,"drug_exposure_id"?: number,"drug_exposure_start_date"?: string,"drug_exposure_start_datetime"?: string | null,"drug_source_concept_id"?: number | null,"drug_source_value"?: string | null,"drug_type_concept_id"?: number,"lot_number"?: string | null,"person_id"?: number,"provider_id"?: number | null,"quantity"?: number | null,"refills"?: number | null,"route_concept_id"?: number | null,"route_source_value"?: string | null,"sig"?: string | null,"stop_reason"?: string | null,"verbatim_end_date"?: string | null,"visit_detail_id"?: number | null,"visit_occurrence_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "drug_exposure_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "cohort_person"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "drug_exposure_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "person"
      referencedColumns: ["person_id"]
    }
                  ]
                },"observation": {
                  Row: {
                    "observation_concept_id": number,"observation_date": string,"observation_datetime": string | null,"observation_id": number,"observation_source_concept_id": number | null,"observation_source_value": string | null,"observation_type_concept_id": number,"person_id": number,"provider_id": number | null,"qualifier_concept_id": number | null,"qualifier_source_value": string | null,"unit_concept_id": number | null,"unit_source_value": string | null,"value_as_concept_id": number | null,"value_as_number": number | null,"value_as_string": string | null,"visit_detail_id": number | null,"visit_occurrence_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "observation_concept_id": number,"observation_date": string,"observation_datetime"?: string | null,"observation_id": number,"observation_source_concept_id"?: number | null,"observation_source_value"?: string | null,"observation_type_concept_id": number,"person_id": number,"provider_id"?: number | null,"qualifier_concept_id"?: number | null,"qualifier_source_value"?: string | null,"unit_concept_id"?: number | null,"unit_source_value"?: string | null,"value_as_concept_id"?: number | null,"value_as_number"?: number | null,"value_as_string"?: string | null,"visit_detail_id"?: number | null,"visit_occurrence_id"?: number | null
                  }
                  Update: {
                    "observation_concept_id"?: number,"observation_date"?: string,"observation_datetime"?: string | null,"observation_id"?: number,"observation_source_concept_id"?: number | null,"observation_source_value"?: string | null,"observation_type_concept_id"?: number,"person_id"?: number,"provider_id"?: number | null,"qualifier_concept_id"?: number | null,"qualifier_source_value"?: string | null,"unit_concept_id"?: number | null,"unit_source_value"?: string | null,"value_as_concept_id"?: number | null,"value_as_number"?: number | null,"value_as_string"?: string | null,"visit_detail_id"?: number | null,"visit_occurrence_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "observation_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "cohort_person"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "observation_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "person"
      referencedColumns: ["person_id"]
    }
                  ]
                },"observation_period": {
                  Row: {
                    "observation_period_end_date": string,"observation_period_id": number,"observation_period_start_date": string,"period_type_concept_id": number,"person_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "observation_period_end_date": string,"observation_period_id": number,"observation_period_start_date": string,"period_type_concept_id": number,"person_id": number
                  }
                  Update: {
                    "observation_period_end_date"?: string,"observation_period_id"?: number,"observation_period_start_date"?: string,"period_type_concept_id"?: number,"person_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "observation_period_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "cohort_person"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "observation_period_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "person"
      referencedColumns: ["person_id"]
    }
                  ]
                },"person": {
                  Row: {
                    "birth_datetime": string | null,"care_site_id": number | null,"day_of_birth": number | null,"ethnicity_concept_id": number,"ethnicity_source_concept_id": number | null,"ethnicity_source_value": string | null,"gender_concept_id": number,"gender_source_concept_id": number | null,"gender_source_value": string | null,"location_id": number | null,"month_of_birth": number | null,"person_id": number,"person_source_value": string | null,"provider_id": number | null,"race_concept_id": number,"race_source_concept_id": number | null,"race_source_value": string | null,"year_of_birth": number
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_datetime"?: string | null,"care_site_id"?: number | null,"day_of_birth"?: number | null,"ethnicity_concept_id": number,"ethnicity_source_concept_id"?: number | null,"ethnicity_source_value"?: string | null,"gender_concept_id": number,"gender_source_concept_id"?: number | null,"gender_source_value"?: string | null,"location_id"?: number | null,"month_of_birth"?: number | null,"person_id": number,"person_source_value"?: string | null,"provider_id"?: number | null,"race_concept_id": number,"race_source_concept_id"?: number | null,"race_source_value"?: string | null,"year_of_birth": number
                  }
                  Update: {
                    "birth_datetime"?: string | null,"care_site_id"?: number | null,"day_of_birth"?: number | null,"ethnicity_concept_id"?: number,"ethnicity_source_concept_id"?: number | null,"ethnicity_source_value"?: string | null,"gender_concept_id"?: number,"gender_source_concept_id"?: number | null,"gender_source_value"?: string | null,"location_id"?: number | null,"month_of_birth"?: number | null,"person_id"?: number,"person_source_value"?: string | null,"provider_id"?: number | null,"race_concept_id"?: number,"race_source_concept_id"?: number | null,"race_source_value"?: string | null,"year_of_birth"?: number
                  }
                  Relationships: [
                    
                  ]
                },"visit_occurrence": {
                  Row: {
                    "admitting_source_concept_id": number | null,"admitting_source_value": string | null,"care_site_id": number | null,"discharge_to_concept_id": number | null,"discharge_to_source_value": string | null,"person_id": number,"preceding_visit_occurrence_id": number | null,"provider_id": number | null,"visit_concept_id": number,"visit_end_date": string,"visit_end_datetime": string | null,"visit_occurrence_id": number,"visit_source_concept_id": number | null,"visit_source_value": string | null,"visit_start_date": string,"visit_start_datetime": string | null,"visit_type_concept_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "admitting_source_concept_id"?: number | null,"admitting_source_value"?: string | null,"care_site_id"?: number | null,"discharge_to_concept_id"?: number | null,"discharge_to_source_value"?: string | null,"person_id": number,"preceding_visit_occurrence_id"?: number | null,"provider_id"?: number | null,"visit_concept_id": number,"visit_end_date": string,"visit_end_datetime"?: string | null,"visit_occurrence_id": number,"visit_source_concept_id"?: number | null,"visit_source_value"?: string | null,"visit_start_date": string,"visit_start_datetime"?: string | null,"visit_type_concept_id": number
                  }
                  Update: {
                    "admitting_source_concept_id"?: number | null,"admitting_source_value"?: string | null,"care_site_id"?: number | null,"discharge_to_concept_id"?: number | null,"discharge_to_source_value"?: string | null,"person_id"?: number,"preceding_visit_occurrence_id"?: number | null,"provider_id"?: number | null,"visit_concept_id"?: number,"visit_end_date"?: string,"visit_end_datetime"?: string | null,"visit_occurrence_id"?: number,"visit_source_concept_id"?: number | null,"visit_source_value"?: string | null,"visit_start_date"?: string,"visit_start_datetime"?: string | null,"visit_type_concept_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "visit_occurrence_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "cohort_person"
      referencedColumns: ["person_id"]
    },{
      foreignKeyName: "visit_occurrence_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "person"
      referencedColumns: ["person_id"]
    }
                  ]
                }
          }
          Views: {
            "cohort_person": {
                  Row: {
                    "cohort_definition_id": number,"cohort_start_date": string,"gender_concept_id": number,"person_id": number,"year_of_birth": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "cohort_cohort_definition_id_fkey"
      columns: ["cohort_definition_id"]
isOneToOne: false
      referencedRelation: "cohort_definition"
      referencedColumns: ["cohort_definition_id"]
    },{
      foreignKeyName: "cohort_cohort_definition_id_fkey"
      columns: ["cohort_definition_id"]
isOneToOne: false
      referencedRelation: "cohort_summary"
      referencedColumns: ["cohort_definition_id"]
    }
                  ]
                },"cohort_summary": {
                  Row: {
                    "cohort_definition_description": string | null,"cohort_definition_id": number,"cohort_definition_name": string,"people": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"condition_summary": {
                  Row: {
                    "concept_id": number,"concept_name": string,"people": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"drug_pathway": {
                  Row: {
                    "drugs": (string)[] | null,"people": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "cohort_condition_counts":
{ Args: { "concept": number }; Returns: {
              "cohort_definition_id": number,"people": number
            }[]
                           },
"cohort_profile":
{ Args: { "cohort": number }; Returns: {
              "female": number,"median_age_at_entry": number,"people": number
            }[]
                           },
"cohort_top_conditions":
{ Args: { "cohort": number,"how_many"?: number }; Returns: {
              "concept_id": number,"concept_name": string,"people": number
            }[]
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
  "public": {
          Enums: {
            
          }
        }
} as const
