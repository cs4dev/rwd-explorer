-- Access (RULES R3). Signed-in users may read. Nobody but the owner may write.

do $$
declare
  t record;
begin
  for t in select tablename from pg_catalog.pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    execute format(
      'create policy "signed-in users can read" on public.%I for select to authenticated using (true)',
      t.tablename);
  end loop;
end
$$;

-- Supabase grants broad table rights to its API roles by default. Start from nothing.
revoke all on all tables in schema public from anon, authenticated, service_role;
revoke all on all routines in schema public from public, anon, authenticated, service_role;
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on routines from public, anon, authenticated, service_role;

grant select on all tables in schema public to authenticated;
grant execute on function
  public.cohort_condition_counts(integer),
  public.cohort_profile(integer),
  public.cohort_top_conditions(integer, integer)
to authenticated;

-- The kernel signs in as query_reader and switches to authenticated for each query, so
-- SQL from the query panel meets the same policies as a Supabase request. NOINHERIT:
-- without the switch it can read nothing. scripts/init.sh gives it a password.
create role query_reader login noinherit nosuperuser nocreatedb nocreaterole nobypassrls connection limit 10;
grant authenticated to query_reader;
alter role query_reader set default_transaction_read_only = on;
alter role query_reader set statement_timeout = '30s';
alter role query_reader set search_path = public;
