-- Two more painkillers, and the order in which people started the four of them.

insert into public.cohort_definition
  (cohort_definition_id, cohort_definition_name, cohort_definition_description, cohort_definition_syntax, cohort_initiation_date)
values
  (5, 'Ibuprofen', 'First exposure to ibuprofen', $sql$
select distinct on (person_id) person_id, drug_era_start_date, drug_era_end_date
from public.drug_era
where drug_concept_id = 1177480
order by person_id, drug_era_start_date, drug_era_end_date
$sql$, '2026-12-25'),
  (6, 'Naproxen', 'First exposure to naproxen', $sql$
select distinct on (person_id) person_id, drug_era_start_date, drug_era_end_date
from public.drug_era
where drug_concept_id = 1115008
order by person_id, drug_era_start_date, drug_era_end_date
$sql$, '2026-12-25');

-- One row per order, such as {Ibuprofen,Celecoxib}, with the people who started them in that order.
create view public.drug_pathway with (security_invoker = true) as
select drugs, count(*) as people
from (
  select c.subject_id, array_agg(d.cohort_definition_name order by c.cohort_start_date, c.cohort_definition_id) as drugs
  from public.cohort c
  join public.cohort_definition d using (cohort_definition_id)
  where c.cohort_definition_id in (1, 2, 5, 6)
  group by c.subject_id
) as person_pathway
group by drugs;

grant select on public.drug_pathway to authenticated;

-- A database that already holds the sample gets the new cohorts now. An empty one stays empty.
call public.build_cohorts();
