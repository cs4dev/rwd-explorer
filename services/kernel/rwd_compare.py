"""Compares how soon people had their first GI bleed after starting one of two drugs.

A fixed analysis (SPEC §4.8). The API sends the caller's claims and nothing else, so nobody
can choose what runs here. Who is in a cohort comes from the cohort table (RULES R5).
"""

import base64
import inspect
import json
import math
import time

import psycopg

from rwd_query import connect_as, publish

DRUGS = [1, 2]  # cohort ids: celecoxib, diclofenac
BLEED = 3
DAYS = [0, 30, 60, 90]

# Days from the first dose to the end of the person's records, and to their first GI bleed.
PEOPLE = """
select e.cohort_definition_id, o.records_end - e.cohort_start_date, b.cohort_start_date - e.cohort_start_date
from cohort e
left join (select person_id, max(observation_period_end_date) as records_end from observation_period group by person_id) o
  on o.person_id = e.subject_id
left join cohort b on b.cohort_definition_id = %s and b.subject_id = e.subject_id
where e.cohort_definition_id = any(%s)
"""


def kaplan_meier(people):
    """people: (last day followed, whether they bled that day). Returns day, share, and its 95% interval."""
    free, spread, curve = 1, 0, [(0, 0, 0, 0)]
    for day in sorted({last for last, bled in people if bled}):
        followed = sum(last >= day for last, bled in people)
        bleeds = sum(last == day and bled for last, bled in people)
        free *= 1 - bleeds / followed
        spread += bleeds / (followed * (followed - bleeds))
        margin = 1.96 * math.sqrt(spread) / abs(math.log(free))
        curve.append((day, 1 - free, 1 - free ** math.exp(-margin), 1 - free ** math.exp(margin)))
    return curve


def log_rank(first, second):
    """The chance of a gap at least this big if both groups bled at the same rate."""
    both, gap, variance = first + second, 0, 0
    for day in {last for last, bled in both if bled}:
        followed = sum(last >= day for last, bled in both)
        share = sum(last >= day for last, bled in first) / followed
        bleeds = sum(last == day and bled for last, bled in both)
        gap += sum(last == day and bled for last, bled in first) - bleeds * share
        if followed > 1:
            variance += bleeds * share * (1 - share) * (followed - bleeds) / (followed - 1)
    return math.erfc(abs(gap) / math.sqrt(2 * variance))


def run(payload):
    job = json.loads(base64.b64decode(payload))
    started = time.monotonic()
    try:
        with connect_as(job["claims"]) as connection:
            names = dict(connection.execute(
                "select cohort_definition_id, cohort_definition_name from cohort_definition").fetchall())
            rows = connection.execute(PEOPLE, [BLEED, DRUGS]).fetchall()
    except psycopg.Error:
        publish({"type": "error", "kind": "offline", "message": "The database did not answer."})
        return

    groups, left_out = {drug: [] for drug in DRUGS}, 0
    for drug, records, bleed in rows:
        if records is None or records < 0:
            left_out += 1
            continue
        last = min(records, DAYS[-1]) if bleed is None else min(records, DAYS[-1], bleed)
        groups[drug].append((last, bleed == last))

    publish({"type": "comparison", "result": {
        "days": DAYS,
        "groups": [{
            "name": names[drug],
            "people": len(people),
            "followed": [sum(last >= day for last, bled in people) for day in DAYS],
            "curve": kaplan_meier(people),
        } for drug, people in groups.items()],
        "p": log_rank(*groups.values()),
        "leftOut": left_out,
        "elapsedMs": round((time.monotonic() - started) * 1000),
        # The page shows the code that ran, not a copy of it.
        "code": inspect.getsource(kaplan_meier),
    }})
