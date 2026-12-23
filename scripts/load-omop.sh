#!/usr/bin/env bash
# Loads the Eunomia GiBleed sample (OMOP CDM 5.3, synthetic, Apache-2.0) into the local
# Supabase database, then builds the cohorts. Safe to re-run: it replaces the sample.
set -euo pipefail
cd "$(dirname "$0")/.."

COMMIT=a11ad148a6b1b1fafb75a1e40c504c887db76fa4
SHA256=081b82e84c90e2904e02c26546e46412b01cce566071c77e0c4a355c2d0612f9
URL="https://raw.githubusercontent.com/OHDSI/EunomiaDatasets/$COMMIT/datasets/GiBleed/GiBleed_5.3.zip"
ZIP=data/GiBleed_5.3.zip
DIR=data/GiBleed_5.3
DB=supabase_db_rwd-explorer
# Parents before children: person is referenced by the others.
TABLES="concept person observation_period visit_occurrence condition_occurrence observation drug_exposure drug_era"

checksum() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }

mkdir -p data
if [ ! -f "$ZIP" ] || [ "$(checksum "$ZIP")" != "$SHA256" ]; then
  echo "Downloading the Eunomia GiBleed sample (7 MB)"
  curl --fail --silent --show-error --location --retry 3 --output "$ZIP" "$URL"
fi
[ "$(checksum "$ZIP")" = "$SHA256" ] || { echo "Checksum mismatch for $ZIP. Delete it and try again." >&2; exit 1; }
unzip -qo "$ZIP" 'GiBleed_5.3/*' -d data

# One psql session and one transaction: either the whole sample loads or nothing changes.
# Columns are named from each file's header, so a changed layout fails loudly.
{
  echo '\set ON_ERROR_STOP on'
  echo 'set client_min_messages = warning;'
  echo 'begin;'
  echo 'delete from public.cohort;'
  echo "truncate $(for t in $TABLES; do printf 'public.%s,' "$t"; done | sed 's/,$//') cascade;"
  for table in $TABLES; do
    file="$DIR/$(echo "$table" | tr '[:lower:]' '[:upper:]').csv"
    columns=$(head -1 "$file" | tr -d '\r' | tr '[:upper:]' '[:lower:]')
    target="public.$table"
    # The published sample has observation periods for people who are not in person.csv.
    # They go through a staging table so the foreign key holds and the skip is reported.
    if [ "$table" = observation_period ]; then
      target=staging
      echo 'create temp table staging (like public.observation_period) on commit drop;'
    fi
    echo "copy $target ($columns) from stdin with (format csv);"
    tail -n +2 "$file"
    echo '\.'
    if [ "$target" = staging ]; then
      echo 'insert into public.observation_period select s.* from staging s join public.person using (person_id);'
      echo "select 'Skipped ' || count(*) || ' observation periods of people not in the sample' from staging s where not exists (select from public.person p where p.person_id = s.person_id);"
    fi
  done
  echo 'call public.build_cohorts();'
  echo 'commit;'
  echo "analyze $(for t in $TABLES cohort; do printf 'public.%s,' "$t"; done | sed 's/,$//');"
} | docker exec -i "$DB" psql --quiet --tuples-only --no-align --username postgres --dbname postgres

docker exec "$DB" psql --username postgres --dbname postgres --tuples-only --no-align --command \
  "select cohort_definition_name || ': ' || people || ' people' from public.cohort_summary order by cohort_definition_id"
