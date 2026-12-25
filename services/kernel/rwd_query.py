"""Runs one SQL statement for the API and publishes the result as it is read.

The API calls run() with a base64 JSON payload, so user SQL is only ever data here
(RULES R6). Results leave as display messages with a private MIME type.
"""

import base64
import datetime
import decimal
import json
import os
import time

import psycopg
from IPython.display import display

MIME = "application/vnd.rwd.event+json"
BATCH_ROWS = 100
BATCH_SECONDS = 0.1
MAX_SAFE_INTEGER = 2**53 - 1
NUMBER_TYPES = {"int2", "int4", "int8", "oid", "float4", "float8", "numeric"}
# 25006 read-only transaction, 42501 insufficient privilege
BLOCKED = {"25006", "42501"}


def publish(event):
    display({MIME: event}, raw=True)


def to_json(value):
    if value is None or isinstance(value, (bool, str)):
        return value
    if isinstance(value, int):
        return value if abs(value) <= MAX_SAFE_INTEGER else str(value)
    if isinstance(value, decimal.Decimal):
        return str(value)
    if isinstance(value, float):
        return value if value - value == 0 else str(value)  # NaN and infinity are not JSON
    if isinstance(value, (datetime.date, datetime.time)):
        return value.isoformat()
    if isinstance(value, (bytes, memoryview)):
        return "\\x" + bytes(value).hex()
    if isinstance(value, (dict, list)):
        return json.dumps(value, default=str)
    return str(value)


def describe(connection, result):
    columns = []
    for index in range(result.nfields):
        known = connection.adapters.types.get(result.ftype(index))
        name = (result.fname(index) or b"").decode()
        columns.append({"name": name, "numeric": bool(known and known.name in NUMBER_TYPES)})
    return columns


def describe_empty(connection, sql):
    """stream() keeps no column list when nothing matched, so ask Postgres for it without running again."""
    connection.pgconn.prepare(b"", sql.encode())
    return describe(connection, connection.pgconn.describe_prepared(b""))


def connect_as(claims):
    """From here on statements meet the same row-level security as a Supabase request."""
    connection = psycopg.connect(os.environ["QUERY_DATABASE_URL"], connect_timeout=5, autocommit=True)
    connection.execute("select set_config('request.jwt.claims', %s, false)", [json.dumps(claims)])
    connection.execute("set role authenticated")
    return connection


def run(payload):
    job = json.loads(base64.b64decode(payload))
    limit = job["limit"]
    started = time.monotonic()

    try:
        connection = connect_as(job["claims"])
    except psycopg.OperationalError:
        publish({"type": "error", "kind": "offline", "message": "The database did not answer."})
        return

    with connection:
        try:
            sent, truncated = 0, False
            batch, last_sent = [], time.monotonic()
            with connection.cursor() as cursor:
                rows = cursor.stream(job["sql"])
                for row in rows:
                    if sent == 0 and not batch:
                        publish({"type": "columns", "columns": describe(connection, cursor.pgresult)})
                    if sent + len(batch) == limit:
                        truncated = True
                        rows.close()
                        break
                    batch.append([to_json(value) for value in row])
                    if len(batch) >= BATCH_ROWS or time.monotonic() - last_sent > BATCH_SECONDS:
                        publish({"type": "rows", "rows": batch})
                        sent, batch, last_sent = sent + len(batch), [], time.monotonic()
                if batch:
                    publish({"type": "rows", "rows": batch})
                    sent += len(batch)
                if sent == 0:
                    publish({"type": "columns", "columns": describe_empty(connection, job["sql"])})
            elapsed = round((time.monotonic() - started) * 1000)
            publish({"type": "done", "rowCount": sent, "truncated": truncated, "elapsedMs": elapsed})
        except psycopg.errors.QueryCanceled as error:
            publish({"type": "error", "kind": "timeout", "message": str(error).strip()})
        except psycopg.Error as error:
            kind = "blocked" if error.sqlstate in BLOCKED else "sql"
            publish({"type": "error", "kind": kind, "message": str(error).strip()})
