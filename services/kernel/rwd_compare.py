"""Compares how soon people had their first GI bleed after starting one of two drugs,
before and after matching the two groups.

A fixed analysis (SPEC §4.8). The API sends the caller's claims and nothing else, so nobody
can choose what runs here. Who is in a cohort comes from the cohort table (RULES R5).
"""

import base64
import inspect
import json
import math
import time
from collections import Counter

import numpy as np
import psycopg

from rwd_query import connect_as, publish

DRUGS = [1, 2]  # cohort ids: celecoxib, diclofenac
BLEED = 3
DAYS = [0, 30, 60, 90]
FEMALE = 8532
ULCER = 4027663  # peptic ulcer
UNEVEN = 0.1  # a larger standardized difference counts as clear
SHOWN = 5  # the most uneven conditions, listed on the page

# Days from the first dose to the end of the person's records, and to their first GI bleed.
# Then what was known about them before that dose.
PEOPLE = """
select e.cohort_definition_id, o.records_end - e.cohort_start_date, b.cohort_start_date - e.cohort_start_date,
  p.gender_concept_id, extract(year from e.cohort_start_date)::int, p.year_of_birth,
  array(select distinct c.condition_concept_id from condition_occurrence c
        where c.person_id = e.subject_id and c.condition_start_date < e.cohort_start_date)
from cohort e
join person p on p.person_id = e.subject_id
left join (select person_id, max(observation_period_end_date) as records_end from observation_period group by person_id) o
  on o.person_id = e.subject_id
left join cohort b on b.cohort_definition_id = %s and b.subject_id = e.subject_id
where e.cohort_definition_id = any(%s)
order by e.subject_id
"""


def propensity(traits, first_drug):
    """How likely someone with these traits was to get the first drug, as log-odds (logistic regression)."""
    x = np.column_stack([np.ones(len(traits)), (traits - traits.mean(0)) / traits.std(0)])
    penalty = np.diag([0.0] + [1.0] * traits.shape[1])
    weights = np.zeros(x.shape[1])
    for _ in range(25):
        chance = 1 / (1 + np.exp(-x @ weights))
        slope = x.T @ (first_drug - chance) - penalty @ weights
        step = np.linalg.solve((x.T * chance * (1 - chance)) @ x + penalty, slope)
        weights += step
        if abs(step).max() < 1e-8:
            break
    return x @ weights


def match(score, first_drug):
    """Pairs each person on the second drug with the closest unused person on the first."""
    furthest = 0.2 * score.std()
    first, second = np.flatnonzero(first_drug), np.flatnonzero(~first_drug)
    unused, pairs = score[first], []
    for person in second[np.argsort(-score[second], kind="stable")]:
        gaps = abs(unused - score[person])
        twin = gaps.argmin()
        if gaps[twin] <= furthest:
            pairs.append((first[twin], person))
            unused[twin] = np.inf
    return np.array(pairs)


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


def standardized_difference(first, second):
    """The gap between two averages, in standard deviations, for each trait."""
    spread = np.sqrt((first.var(0) + second.var(0)) / 2)
    return abs(first.mean(0) - second.mean(0)) / np.where(spread > 0, spread, 1)


def outcome(names, groups):
    return {
        "groups": [{
            "name": name,
            "people": len(people),
            "followed": [sum(last >= day for last, bled in people) for day in DAYS],
            "curve": kaplan_meier(people),
        } for name, people in zip(names, groups)],
        "p": log_rank(*groups),
    }


def run(payload):
    job = json.loads(base64.b64decode(payload))
    started = time.monotonic()
    try:
        with connect_as(job["claims"]) as connection:
            names = dict(connection.execute(
                "select cohort_definition_id, cohort_definition_name from cohort_definition").fetchall())
            concepts = dict(connection.execute("select concept_id, concept_name from concept").fetchall())
            rows = connection.execute(PEOPLE, [BLEED, DRUGS]).fetchall()
    except psycopg.Error:
        publish({"type": "error", "kind": "offline", "message": "The database did not answer."})
        return

    kept = [row for row in rows if row[1] is not None and row[1] >= 0]
    follow_up = []
    for _, records, bleed, *_ in kept:
        last = min(records, DAYS[-1]) if bleed is None else min(records, DAYS[-1], bleed)
        follow_up.append((last, bleed == last))
    first_drug = np.array([row[0] == DRUGS[0] for row in kept])

    # Conditions that nearly nobody or nearly everybody had say nothing about who is alike.
    earlier = [set(row[6]) for row in kept]
    had = Counter(concept for concepts_of_one in earlier for concept in concepts_of_one)
    conditions = sorted(concept for concept, people in had.items() if 0.02 < people / len(kept) < 0.98)
    labels = ["female", "age", "year", *conditions]
    traits = np.array([[row[3] == FEMALE, row[4] - row[5], row[4], *(concept in one for concept in conditions)]
                       for row, one in zip(kept, earlier)], dtype=float)
    ulcer = traits[:, labels.index(ULCER)] == 1

    everyone = [np.flatnonzero(first_drug), np.flatnonzero(~first_drug)]
    pairs = match(propensity(traits, first_drug), first_drug)
    before = standardized_difference(*(traits[group] for group in everyone))
    uneven = sorted(range(3, len(labels)), key=lambda trait: -before[trait])[:SHOWN]

    def side(groups):
        def results(chosen):
            return outcome([names[drug] for drug in DRUGS], [[follow_up[i] for i in group if chosen[i]] for group in groups])
        return {
            **results(np.full(len(kept), True)),
            "uneven": int((standardized_difference(*(traits[group] for group in groups)) > UNEVEN).sum()),
            "alike": [
                *({"trait": concepts[labels[trait]], "values": [traits[group, trait].mean() for group in groups]} for trait in uneven),
                {"trait": "female", "values": [traits[group, 0].mean() for group in groups]},
                {"trait": "age", "values": [float(np.median(traits[group, 1])) for group in groups]},
            ],
            "withoutUlcer": results(~ulcer),
            "withUlcer": results(ulcer),
        }

    publish({"type": "comparison", "result": {
        "days": DAYS,
        "before": side(everyone),
        "after": side([pairs[:, 0], pairs[:, 1]]),
        "traits": len(labels),
        "leftOut": len(rows) - len(kept),
        "elapsedMs": round((time.monotonic() - started) * 1000),
        # The page shows the code that ran, not a copy of it.
        "code": "\n\n".join(inspect.getsource(step) for step in (propensity, match, kaplan_meier)),
    }})
