-- Cohorts are defined once: the SQL in cohort_definition_syntax is both the published
-- definition and the code that builds the cohort (RULES R5). Each statement returns one
-- row per person: subject_id, cohort_start_date, cohort_end_date.

insert into public.cohort_definition
  (cohort_definition_id, cohort_definition_name, cohort_definition_description, cohort_definition_syntax, cohort_initiation_date)
values
  (1, 'Celecoxib', 'First exposure to celecoxib', $sql$
select distinct on (person_id) person_id, drug_era_start_date, drug_era_end_date
from public.drug_era
where drug_concept_id = 1118084
order by person_id, drug_era_start_date, drug_era_end_date
$sql$, '2026-12-23'),
  (2, 'Diclofenac', 'First exposure to diclofenac', $sql$
select distinct on (person_id) person_id, drug_era_start_date, drug_era_end_date
from public.drug_era
where drug_concept_id = 1124300
order by person_id, drug_era_start_date, drug_era_end_date
$sql$, '2026-12-23'),
  (3, 'GI bleed', 'First gastrointestinal hemorrhage', $sql$
select distinct on (person_id) person_id, condition_start_date, coalesce(condition_end_date, condition_start_date)
from public.condition_occurrence
where condition_concept_id = 192671
order by person_id, condition_start_date
$sql$, '2026-12-23'),
  (4, 'NSAIDs', 'First exposure to celecoxib or diclofenac', $sql$
select distinct on (person_id) person_id, drug_era_start_date, drug_era_end_date
from public.drug_era
where drug_concept_id in (1118084, 1124300)
order by person_id, drug_era_start_date, drug_era_end_date
$sql$, '2026-12-23');

-- Run by the loader as the table owner. Nobody else may call it.
create procedure public.build_cohorts()
language plpgsql
set search_path = ''
as $$
declare
  definition record;
begin
  delete from public.cohort;
  for definition in
    select cohort_definition_id, cohort_definition_syntax from public.cohort_definition
  loop
    execute format(
      'insert into public.cohort (cohort_definition_id, subject_id, cohort_start_date, cohort_end_date)
       select %s, entry.* from (%s) as entry',
      definition.cohort_definition_id, definition.cohort_definition_syntax);
  end loop;
end
$$;

-- What the cohort browser reads. Views run with the caller's rights, so row-level
-- security on the tables underneath still applies. Every count is distinct people.

create view public.cohort_summary with (security_invoker = true) as
select d.cohort_definition_id, d.cohort_definition_name, d.cohort_definition_description,
       count(distinct c.subject_id) as people
from public.cohort_definition d
left join public.cohort c using (cohort_definition_id)
group by d.cohort_definition_id;

create view public.condition_summary with (security_invoker = true) as
select co.condition_concept_id as concept_id, k.concept_name, count(distinct co.person_id) as people
from public.condition_occurrence co
join public.concept k on k.concept_id = co.condition_concept_id
group by co.condition_concept_id, k.concept_name;

create view public.cohort_person with (security_invoker = true) as
select c.cohort_definition_id, p.person_id, p.gender_concept_id, p.year_of_birth, c.cohort_start_date
from public.cohort c
join public.person p on p.person_id = c.subject_id;

create function public.cohort_condition_counts(concept integer)
returns table (cohort_definition_id integer, people bigint)
language sql stable
set search_path = ''
as $$
  select d.cohort_definition_id, count(distinct co.person_id)
  from public.cohort_definition d
  left join public.cohort c on c.cohort_definition_id = d.cohort_definition_id
  left join public.condition_occurrence co
    on co.person_id = c.subject_id and co.condition_concept_id = concept
  group by d.cohort_definition_id
$$;

create function public.cohort_profile(cohort integer)
returns table (people bigint, female bigint, median_age_at_entry numeric)
language sql stable
set search_path = ''
as $$
  select count(distinct p.person_id),
         count(distinct p.person_id) filter (where p.gender_concept_id = 8532),
         round(percentile_cont(0.5) within group (
           order by extract(year from age(c.cohort_start_date,
             make_date(p.year_of_birth, coalesce(p.month_of_birth, 7), coalesce(p.day_of_birth, 1))))
         )::numeric, 1)
  from public.cohort c
  join public.person p on p.person_id = c.subject_id
  where c.cohort_definition_id = cohort
$$;

create function public.cohort_top_conditions(cohort integer, how_many integer default 8)
returns table (concept_id integer, concept_name text, people bigint)
language sql stable
set search_path = ''
as $$
  select k.concept_id, k.concept_name, count(distinct co.person_id) as people
  from public.cohort c
  join public.condition_occurrence co on co.person_id = c.subject_id
  join public.concept k on k.concept_id = co.condition_concept_id
  where c.cohort_definition_id = cohort
  group by k.concept_id, k.concept_name
  order by people desc, k.concept_name
  limit least(greatest(how_many, 1), 50)
$$;
