-- OMOP common data model 5.3: the tables this app uses, columns as published by OHDSI.

create table public.concept (
  concept_id integer primary key,
  concept_name text not null,
  domain_id text not null,
  vocabulary_id text not null,
  concept_class_id text not null,
  standard_concept text,
  concept_code text not null,
  valid_start_date date not null,
  valid_end_date date not null,
  invalid_reason text
);

create table public.person (
  person_id bigint primary key,
  gender_concept_id integer not null,
  year_of_birth integer not null,
  month_of_birth integer,
  day_of_birth integer,
  birth_datetime timestamptz,
  race_concept_id integer not null,
  ethnicity_concept_id integer not null,
  location_id bigint,
  provider_id bigint,
  care_site_id bigint,
  person_source_value text,
  gender_source_value text,
  gender_source_concept_id integer,
  race_source_value text,
  race_source_concept_id integer,
  ethnicity_source_value text,
  ethnicity_source_concept_id integer
);

create table public.observation_period (
  observation_period_id bigint primary key,
  person_id bigint not null references public.person,
  observation_period_start_date date not null,
  observation_period_end_date date not null,
  period_type_concept_id integer not null
);

create table public.visit_occurrence (
  visit_occurrence_id bigint primary key,
  person_id bigint not null references public.person,
  visit_concept_id integer not null,
  visit_start_date date not null,
  visit_start_datetime timestamptz,
  visit_end_date date not null,
  visit_end_datetime timestamptz,
  visit_type_concept_id integer not null,
  provider_id bigint,
  care_site_id bigint,
  visit_source_value text,
  visit_source_concept_id integer,
  admitting_source_concept_id integer,
  admitting_source_value text,
  discharge_to_concept_id integer,
  discharge_to_source_value text,
  preceding_visit_occurrence_id bigint
);

create table public.condition_occurrence (
  condition_occurrence_id bigint primary key,
  person_id bigint not null references public.person,
  condition_concept_id integer not null,
  condition_start_date date not null,
  condition_start_datetime timestamptz,
  condition_end_date date,
  condition_end_datetime timestamptz,
  condition_type_concept_id integer not null,
  stop_reason text,
  provider_id bigint,
  visit_occurrence_id bigint,
  visit_detail_id bigint,
  condition_source_value text,
  condition_source_concept_id integer,
  condition_status_source_value text,
  condition_status_concept_id integer
);

-- The published sample reuses some observation_id values for different events, so this id
-- cannot be a primary key without losing rows.
create table public.observation (
  observation_id bigint not null,
  person_id bigint not null references public.person,
  observation_concept_id integer not null,
  observation_date date not null,
  observation_datetime timestamptz,
  observation_type_concept_id integer not null,
  value_as_number numeric,
  value_as_string text,
  value_as_concept_id integer,
  qualifier_concept_id integer,
  unit_concept_id integer,
  provider_id bigint,
  visit_occurrence_id bigint,
  visit_detail_id bigint,
  observation_source_value text,
  observation_source_concept_id integer,
  unit_source_value text,
  qualifier_source_value text
);

-- The published sample reuses some drug_exposure_id values for different events, so this id
-- cannot be a primary key without losing rows.
create table public.drug_exposure (
  drug_exposure_id bigint not null,
  person_id bigint not null references public.person,
  drug_concept_id integer not null,
  drug_exposure_start_date date not null,
  drug_exposure_start_datetime timestamptz,
  drug_exposure_end_date date not null,
  drug_exposure_end_datetime timestamptz,
  verbatim_end_date date,
  drug_type_concept_id integer not null,
  stop_reason text,
  refills integer,
  quantity numeric,
  days_supply integer,
  sig text,
  route_concept_id integer,
  lot_number text,
  provider_id bigint,
  visit_occurrence_id bigint,
  visit_detail_id bigint,
  drug_source_value text,
  drug_source_concept_id integer,
  route_source_value text,
  dose_unit_source_value text
);

create table public.drug_era (
  drug_era_id bigint primary key,
  person_id bigint not null references public.person,
  drug_concept_id integer not null,
  drug_era_start_date date not null,
  drug_era_end_date date not null,
  drug_exposure_count integer,
  gap_days integer
);

create table public.cohort_definition (
  cohort_definition_id integer primary key,
  cohort_definition_name text not null,
  cohort_definition_description text,
  definition_type_concept_id integer not null default 0,
  cohort_definition_syntax text,
  subject_concept_id integer not null default 0,
  cohort_initiation_date date
);

create table public.cohort (
  cohort_definition_id integer not null references public.cohort_definition,
  subject_id bigint not null references public.person,
  cohort_start_date date not null,
  cohort_end_date date not null,
  primary key (cohort_definition_id, subject_id, cohort_start_date, cohort_end_date)
);

create index on public.observation_period (person_id);
create index on public.visit_occurrence (person_id);
create index on public.condition_occurrence (person_id);
create index on public.condition_occurrence (condition_concept_id, person_id);
create index on public.observation (observation_id);
create index on public.observation (person_id);
create index on public.observation (observation_concept_id, person_id);
create index on public.drug_exposure (drug_exposure_id);
create index on public.drug_exposure (person_id);
create index on public.drug_exposure (drug_concept_id, person_id);
create index on public.drug_era (person_id);
create index on public.drug_era (drug_concept_id, person_id);
create index on public.cohort (subject_id);
