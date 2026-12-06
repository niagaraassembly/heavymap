#!/usr/bin/env python3
"""Build a local-only, hash-bound Hamilton parcel activity pilot.

This is an exploratory producer for the proposed Industrial Atlas artifact
contract. It does not write the live dossier, a published release, or MAKE
records. It uses exact normalized address joins followed by a conservative
unique street-type inference for permit rows; ambiguous and unmatched rows
are counted but never attached to a parcel.
"""

from __future__ import annotations

import argparse
import csv
import gzip
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable


DEFAULT_DATA_ROOT = Path("/fast/code/making/na/local-data/hamilton-city")
DEFAULT_SOURCE_REGISTER = Path(
    "/fast/code/making/na/local-data/hamilton-city/LOCAL-DATA-REGISTER-2026-11-16.csv"
)
DEFAULT_REGISTRY = Path(
    "/fast/code/making/na/local-data/heavymap-registry/hamilton/runs/20261017T0725Z-run2-ia1"
)

SOURCE_FIELDS = {
    "vacant-building-registry": (
        "OBJECTID", "FOLDER_NAME", "STATUS", "ISSUE_DATE", "EXPIRY_DATE", "ZONING",
    ),
    "licensed-rental-housing-units": (
        "OBJECTID", "PROPERTY_ADDRESS", "STATUS", "EXPIRY_DATE",
    ),
    "development-applications": (
        "OBJECTID", "FILE_NUM", "FILE_TYPE", "ADDRESS", "FILE_YEAR",
    ),
    "building-demolition-permits-2008-2016": (
        "OBJECTID", "PERMITNUMBER", "APPLIEDDATE", "ISSUEDDATE", "COMPLETEDDATE",
        "STATUSCURRENT", "PERMITCLASS", "WORKCLASS", "ORIGINALADDRESS1",
        "ORIGINALADDRESS2",
    ),
    "building-demolition-permits-2017-present": (
        "OBJECTID", "PERMITNUMBER", "APPLIEDDATE", "ISSUEDDATE", "COMPLETEDDATE",
        "STATUSCURRENT", "PERMITCLASS", "WORKCLASS", "ORIGINALADDRESS1",
        "ORIGINALADDRESS2",
    ),
}

PERMIT_DATASETS = (
    "building-demolition-permits-2008-2016",
    "building-demolition-permits-2017-present",
)
EVENT_DATASETS = (*PERMIT_DATASETS, "development-applications")
FACT_DATASETS = ("vacant-building-registry", "licensed-rental-housing-units")


def compact_json(value: Any) -> bytes:
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode()


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def normalize_part(value: Any) -> str:
    text = "" if value is None else str(value)
    text = text.upper().strip()
    text = re.sub(r"[^A-Z0-9#]+", " ", text)
    return " ".join(text.split())


ADDRESS_RE = re.compile(r"^([0-9]+[A-Z]?(?:[-/][0-9]+[A-Z]?)?)\s+(.+)$")
STREET_SUFFIX = {
    "STREET": "ST", "ST": "ST",
    "AVENUE": "AVE", "AVE": "AVE",
    "ROAD": "RD", "RD": "RD",
    "BOULEVARD": "BLVD", "BLVD": "BLVD",
    "DRIVE": "DR", "DR": "DR",
    "CRESCENT": "CRES", "CRES": "CRES",
    "COURT": "CT", "CT": "CT",
    "CIRCLE": "CIR", "CIR": "CIR",
    "LANE": "LN", "LN": "LN",
    "PLACE": "PL", "PL": "PL",
    "PARKWAY": "PKWY", "PKWY": "PKWY",
    "TERRACE": "TER", "TER": "TER",
    "HIGHWAY": "HWY", "HWY": "HWY",
    "TRAIL": "TRL", "TRL": "TRL",
}
DIRECTION = {"NORTH": "N", "SOUTH": "S", "EAST": "E", "WEST": "W"}


def normalize_street(value: Any) -> str:
    parts = normalize_part(value).split()
    if not parts:
        return ""
    if parts[-1] in DIRECTION:
        parts[-1] = DIRECTION[parts[-1]]
    suffix_index = -2 if len(parts) > 1 and parts[-1] in DIRECTION.values() else -1
    if parts[suffix_index] in STREET_SUFFIX:
        parts[suffix_index] = STREET_SUFFIX[parts[suffix_index]]
    return " ".join(parts)


def address_key(value: Any) -> tuple[str, str] | None:
    """Return a conservative house-number/street key; do not expand aliases."""

    text = normalize_part(value)
    match = ADDRESS_RE.fullmatch(text)
    if not match:
        return None
    number, street = match.groups()
    if not street or street in {"N", "S", "E", "W"}:
        return None
    return number, normalize_street(street)


def civic_key(value: str) -> tuple[str, str] | None:
    parts = (value.split("|") + ["", "", "", ""])[:4]
    number, street = normalize_part(parts[0]), normalize_street(parts[1])
    if not number or not street:
        return None
    return number, street


def timestamp_date(value: Any) -> str | None:
    if value in (None, "", "NULL", "null"):
        return None
    try:
        stamp = int(value)
    except (TypeError, ValueError):
        text = str(value).strip()
        return text[:10] if re.match(r"^\d{4}-\d{2}-\d{2}", text) else None
    if stamp <= 0:
        return None
    return datetime.fromtimestamp(stamp / 1000, tz=timezone.utc).date().isoformat()


def year_date(value: Any) -> str | None:
    if value in (None, "", "NULL", "null"):
        return None
    try:
        year = int(value)
    except (TypeError, ValueError):
        return None
    return f"{year:04d}" if 1800 <= year <= 2200 else None


def event_period(year_text: str | None) -> str:
    if not year_text:
        return "undated"
    year = int(year_text)
    # Five-year bands anchored at the start of the first permit source.
    start = 2008 + ((year - 2008) // 5) * 5
    return f"{start:04d}-{start + 4:04d}"


def read_rows(path: Path) -> Iterable[dict[str, str]]:
    csv.field_size_limit(sys.maxsize)
    with path.open(newline="", encoding="utf-8") as fh:
        yield from csv.DictReader(fh)


def read_register(path: Path, data_root: Path) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for row in read_rows(path):
        dataset_id = row["dataset"]
        if dataset_id not in SOURCE_FIELDS:
            continue
        raw = data_root / row["local_file"]
        if not raw.is_file():
            raise FileNotFoundError(f"Input for {dataset_id} is missing: {raw}")
        actual_sha = sha256(raw)
        if actual_sha != row["sha256"]:
            raise ValueError(f"Input hash mismatch for {dataset_id}")
        out[dataset_id] = {
            "dataset_id": dataset_id,
            "title": row["source_name"],
            "source_url": row["source_url"],
            "retrieved_at": row["retrieved_at_utc"],
            "query_scope": row["query_scope"],
            "row_count": int(row["records"]),
            "sha256": actual_sha,
            "path": raw,
        }
    missing = sorted(set(SOURCE_FIELDS) - set(out))
    if missing:
        raise ValueError(f"Source register lacks required datasets: {', '.join(missing)}")
    return out


def read_source_records(source: dict[str, Any], dataset_id: str) -> Iterable[dict[str, Any]]:
    allowed = SOURCE_FIELDS[dataset_id]
    with source["path"].open(encoding="utf-8") as fh:
        data = json.load(fh)
    for feature in data.get("features", []):
        attrs = feature.get("attributes") or feature.get("properties") or {}
        yield {field: attrs.get(field) for field in allowed}
    del data


def make_address_index(registry_run: Path) -> dict[tuple[str, str], set[str]]:
    index: dict[tuple[str, str], set[str]] = defaultdict(set)
    for row in read_rows(registry_run / "addresses.csv"):
        if row.get("status", "active") != "active":
            continue
        parcel_id = row.get("parcel_ia_id", "")
        key = civic_key(row.get("civic_key", ""))
        if parcel_id and key:
            index[key].add(parcel_id)
    return index


def match_address(
    index: dict[tuple[str, str], set[str]], value: Any, *, allow_street_type_inference: bool = False
) -> tuple[str | None, str]:
    key = address_key(value)
    if key is None:
        return None, "unparseable"
    parcels = index.get(key, set())
    if len(parcels) == 1:
        return next(iter(parcels)), "matched"
    if len(parcels) > 1:
        return None, "ambiguous"
    # Permit systems often omit a street-type suffix (for example, "MAIN W"
    # while the address register says "MAIN ST W"). Attach the inferred match
    # only for source families that explicitly enable this conservative pass.
    number, street = key
    parts = street.split()
    direction = parts[-1] if parts and parts[-1] in DIRECTION.values() else ""
    base = parts[:-1] if direction else parts
    candidates: set[str] = set()
    for suffix in sorted(set(STREET_SUFFIX.values())):
        candidate_street = " ".join([*base, suffix, *([direction] if direction else [])])
        candidates.update(index.get((number, candidate_street), set()))
    if len(candidates) == 1:
        if allow_street_type_inference:
            return next(iter(candidates)), "inferred_street_type"
        return None, "candidate_suffix_inference"
    if len(candidates) > 1:
        return None, "ambiguous"
    return None, "unmatched"


def get_record_id(row: dict[str, Any]) -> str:
    value = row.get("OBJECTID")
    return "" if value is None else str(value)


def source_ref(source: dict[str, Any]) -> dict[str, Any]:
    return {key: source[key] for key in ("dataset_id", "title", "source_url", "retrieved_at", "query_scope", "row_count", "sha256")}


def join_stamp(match_state: str) -> dict[str, str]:
    if match_state == "inferred_street_type":
        return {"method": "unique_street_type_inference", "grade": "inferred_unique"}
    return {"method": "unique_normalized_civic_address", "grade": "exact_address"}


def fact_row(dataset_id: str, row: dict[str, Any], match_state: str) -> dict[str, Any]:
    source_id = get_record_id(row)
    if dataset_id == "vacant-building-registry":
        return {
            "source_record_id": source_id,
            "source_class": str(row.get("STATUS") or ""),
            "issued_on": timestamp_date(row.get("ISSUE_DATE")),
            "expires_on": timestamp_date(row.get("EXPIRY_DATE")),
            "source_zone_class": str(row.get("ZONING") or ""),
            "join": join_stamp(match_state),
            "limitation": "Registry entry; it is not a complete vacancy inventory.",
        }
    return {
        "source_record_id": source_id,
        "source_class": str(row.get("STATUS") or ""),
        "expires_on": timestamp_date(row.get("EXPIRY_DATE")),
        "join": join_stamp(match_state),
        "limitation": "Licensed rental location; licence status does not establish current occupancy.",
    }


def event_row(dataset_id: str, row: dict[str, Any], match_state: str) -> tuple[dict[str, Any], str]:
    if dataset_id == "development-applications":
        year = year_date(row.get("FILE_YEAR"))
        event = {
            "source_dataset_id": dataset_id,
            "source_record_id": get_record_id(row),
            "source_event_id": str(row.get("FILE_NUM") or ""),
            "event_type": str(row.get("FILE_TYPE") or ""),
            "file_year": year,
            "join": join_stamp(match_state),
        }
        return event, event_period(year)

    applied = timestamp_date(row.get("APPLIEDDATE"))
    issued = timestamp_date(row.get("ISSUEDDATE"))
    completed = timestamp_date(row.get("COMPLETEDDATE"))
    period_year = (applied or issued or completed or "")[:4] or None
    event = {
        "source_dataset_id": dataset_id,
        "source_record_id": get_record_id(row),
        "source_event_id": str(row.get("PERMITNUMBER") or ""),
        "event_type": "building_demolition_permit",
        "applied_on": applied,
        "issued_on": issued,
        "completed_on": completed,
        "source_status": str(row.get("STATUSCURRENT") or ""),
        "source_class": str(row.get("PERMITCLASS") or ""),
        "source_work_class": str(row.get("WORKCLASS") or ""),
        "join": join_stamp(match_state),
    }
    return event, event_period(period_year)


def json_bytes(value: Any) -> bytes:
    return compact_json(value)


def write_family_shards(
    *,
    out_dir: Path,
    family_path: str,
    records: dict[str, list[dict[str, Any]]],
    max_gzip_bytes: int = 50_000,
) -> tuple[list[dict[str, Any]], dict[str, list[str]]]:
    """Write deterministic ULID-suffix shards, subdividing only oversized buckets."""

    grouped: dict[tuple[str, str], dict[str, list[dict[str, Any]]]] = defaultdict(dict)
    for parcel_id, rows in records.items():
        grouped[(parcel_id[-2:], "")][parcel_id] = rows

    file_specs: list[dict[str, Any]] = []
    parcel_refs: dict[str, list[str]] = defaultdict(list)

    def emit(group: dict[str, list[dict[str, Any]]], suffix: str, depth: int) -> None:
        payload = {"contract": "parcel-activity/v1", "family": family_path.split("/")[2], "shard": suffix,
                   "records": {key: group[key] for key in sorted(group)}}
        raw = json_bytes(payload)
        compressed_size = len(gzip.compress(raw, compresslevel=9, mtime=0))
        if compressed_size > max_gzip_bytes and depth < 5 and len(group) > 1:
            splits: dict[str, dict[str, list[dict[str, Any]]]] = defaultdict(dict)
            for parcel_id, rows in group.items():
                extra = parcel_id[-(depth + 3):-2]
                splits[extra][parcel_id] = rows
            if len(splits) > 1:
                for extra in sorted(splits):
                    emit(splits[extra], f"{suffix}-{extra}", depth + 1)
                return
        rel = f"{family_path}/{suffix}.json"
        target = out_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw)
        file_specs.append({"path": rel, "bytes": len(raw), "gzip_bytes": compressed_size, "sha256": hashlib.sha256(raw).hexdigest(), "records": len(group)})
        for parcel_id in group:
            parcel_refs[parcel_id].append(rel)

    for (base, _), group in sorted(grouped.items()):
        emit(group, base, 0)
    file_specs.sort(key=lambda item: item["path"])
    return file_specs, parcel_refs


def run(args: argparse.Namespace) -> dict[str, Any]:
    data_root = Path(args.data_root)
    sources = read_register(Path(args.source_register), data_root)
    address_index = make_address_index(Path(args.registry_run))
    facts_by_parcel: dict[str, dict[str, list[dict[str, Any]]]] = defaultdict(lambda: defaultdict(list))
    events_by_family_period: dict[tuple[str, str], dict[str, list[dict[str, Any]]]] = defaultdict(lambda: defaultdict(list))
    match_counts: dict[str, Counter] = {dataset: Counter() for dataset in SOURCE_FIELDS}
    source_rows: dict[str, int] = Counter()

    address_fields = {
        "vacant-building-registry": "FOLDER_NAME",
        "licensed-rental-housing-units": "PROPERTY_ADDRESS",
        "development-applications": "ADDRESS",
        **{dataset: "ORIGINALADDRESS1" for dataset in PERMIT_DATASETS},
    }
    for dataset_id in sorted(SOURCE_FIELDS):
        source = sources[dataset_id]
        for row in read_source_records(source, dataset_id):
            source_rows[dataset_id] += 1
            parcel_id, match_state = match_address(
                address_index,
                row.get(address_fields[dataset_id]),
                allow_street_type_inference=dataset_id in PERMIT_DATASETS,
            )
            match_counts[dataset_id][match_state] += 1
            if not parcel_id:
                continue
            if dataset_id in FACT_DATASETS:
                facts_by_parcel[parcel_id][dataset_id].append(fact_row(dataset_id, row, match_state))
            else:
                event, period = event_row(dataset_id, row, match_state)
                family = "development-applications" if dataset_id == "development-applications" else "building-demolition-permits"
                events_by_family_period[(family, period)][parcel_id].append(event)

    for dataset_id, source in sources.items():
        observed = source_rows[dataset_id]
        declared = source["row_count"]
        if observed != declared:
            raise ValueError(
                f"Source row count mismatch for {dataset_id}: "
                f"register declares {declared}, snapshot contains {observed}"
            )

    for facts in facts_by_parcel.values():
        for rows in facts.values():
            rows.sort(key=lambda row: (row.get("issued_on") or row.get("expires_on") or "", row["source_record_id"]))

    activity_summary: dict[str, dict[str, Any]] = defaultdict(lambda: {
        "event_counts": Counter(), "join_grade_counts": Counter(),
        "latest_event_date": None, "latest_event_year": None,
    })
    for (family, _period), by_parcel in events_by_family_period.items():
        for parcel_id, rows in by_parcel.items():
            summary = activity_summary[parcel_id]
            for event in rows:
                summary["event_counts"][event["source_dataset_id"]] += 1
                summary["join_grade_counts"][event["join"]["grade"]] += 1
                dates = [event.get("applied_on"), event.get("issued_on"), event.get("completed_on")]
                dates = [value for value in dates if value]
                if dates and (summary["latest_event_date"] is None or max(dates) > summary["latest_event_date"]):
                    summary["latest_event_date"] = max(dates)
                year = event.get("file_year") or (event.get("applied_on") or event.get("issued_on") or "")[:4] or None
                if year and (summary["latest_event_year"] is None or year > summary["latest_event_year"]):
                    summary["latest_event_year"] = year
    for parcel_id, summary in activity_summary.items():
        facts_by_parcel.setdefault(parcel_id, defaultdict(list))

    out_dir = Path(args.out_dir)
    if out_dir.exists() and any(out_dir.iterdir()):
        raise FileExistsError(f"Output directory is not empty: {out_dir}")
    out_dir.mkdir(parents=True, exist_ok=True)

    files: list[dict[str, Any]] = []
    facts_by_suffix: dict[str, dict[str, Any]] = defaultdict(dict)
    for parcel_id, facts in facts_by_parcel.items():
        summary = {"ia_id": parcel_id, "facts": {}}
        for dataset_id, rows in sorted(facts.items()):
            rows.sort(key=lambda row: row["source_record_id"])
            key = "vacant_building_registry" if dataset_id == "vacant-building-registry" else "licensed_rental_housing"
            summary["facts"][key] = {"source": dataset_id, "observations": rows}
        if parcel_id in activity_summary:
            activity = activity_summary[parcel_id]
            summary["activity_summary"] = {
                "source_dataset_ids": sorted(activity["event_counts"]),
                "event_counts": dict(sorted(activity["event_counts"].items())),
                "latest_event_date": activity["latest_event_date"],
                "latest_event_year": activity["latest_event_year"],
                "join_grade_counts": dict(sorted(activity["join_grade_counts"].items())),
                "join": {"method": "mixed", "grade": "see_join_grade_counts"},
                "limitation": "Summary includes exact and uniquely inferred street-type matches as separately counted; no match is not an absence of activity.",
            }
        facts_by_suffix[parcel_id[-2:]][parcel_id] = summary

    for suffix, records in sorted(facts_by_suffix.items()):
        rel = f"facts/{suffix}.json"
        raw = json_bytes({"contract": "parcel-facts/v1", "jurisdiction": "hamilton", "shard": suffix,
                          "records": {key: records[key] for key in sorted(records)}})
        target = out_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw)
        files.append({"path": rel, "bytes": len(raw), "gzip_bytes": len(gzip.compress(raw, compresslevel=9, mtime=0)),
                      "sha256": hashlib.sha256(raw).hexdigest(), "records": len(records)})

    all_event_refs: dict[str, dict[str, list[str]]] = defaultdict(lambda: defaultdict(list))
    for (family, period), records in sorted(events_by_family_period.items()):
        for rows in records.values():
            rows.sort(key=lambda event: (event.get("applied_on") or event.get("file_year") or "", event["source_dataset_id"], event["source_record_id"]))
        family_path = f"activity/events/{family}/{period}"
        shard_files, refs = write_family_shards(out_dir=out_dir, family_path=family_path, records=records)
        files.extend(shard_files)
        for parcel_id, paths in refs.items():
            all_event_refs[parcel_id][f"{family}:{period}"].extend(paths)

    event_index_by_suffix: dict[str, dict[str, Any]] = defaultdict(dict)
    for parcel_id, families in all_event_refs.items():
        counts = Counter()
        for family_period, paths in families.items():
            family = family_period.split(":", 1)[0]
            period = family_period.split(":", 1)[1]
            counts[f"{family}:{period}"] = sum(
                len(events_by_family_period[(family, period)][parcel_id]) for _ in paths[:1]
            )
        event_index_by_suffix[parcel_id[-2:]][parcel_id] = {
            "ia_id": parcel_id,
            "event_counts": dict(sorted(counts.items())),
            "event_paths": {key: sorted(set(paths)) for key, paths in sorted(families.items())},
        }

    for suffix, records in sorted(event_index_by_suffix.items()):
        rel = f"activity/index/{suffix}.json"
        raw = json_bytes({"contract": "parcel-activity-index/v1", "jurisdiction": "hamilton", "shard": suffix,
                          "records": {key: records[key] for key in sorted(records)}})
        target = out_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw)
        files.append({"path": rel, "bytes": len(raw), "gzip_bytes": len(gzip.compress(raw, compresslevel=9, mtime=0)),
                      "sha256": hashlib.sha256(raw).hexdigest(), "records": len(records)})

    for file in files:
        file["records"] = int(file["records"])
    files.sort(key=lambda item: item["path"])

    dataset_counts = {}
    for dataset_id in sorted(SOURCE_FIELDS):
        counts = match_counts[dataset_id]
        exact_rows = counts["matched"]
        inferred_rows = counts["inferred_street_type"]
        dataset_counts[dataset_id] = {
            "source_rows": source_rows[dataset_id],
            "matched_rows": exact_rows + inferred_rows,
            "exact_matched_rows": exact_rows,
            "inferred_street_type_rows": inferred_rows,
            "unmatched_rows": counts["unmatched"],
            "ambiguous_rows": counts["ambiguous"],
            "unjoined_suffix_inference_candidates": counts["candidate_suffix_inference"],
            "unparseable_rows": counts["unparseable"],
            "matched_parcels": len({parcel_id for parcel_id, _facts in facts_by_parcel.items()
                                     if any(row.get("source_record_id") for row in _facts.get(dataset_id, []))})
                                  if dataset_id in FACT_DATASETS else
                              len({parcel_id for family_period, by_parcel in events_by_family_period.items()
                                   for parcel_id, rows in by_parcel.items()
                                   if any(row["source_dataset_id"] == dataset_id for row in rows)}),
        }

    gzip_sizes = sorted(file["gzip_bytes"] for file in files)
    p95_index = min(len(gzip_sizes) - 1, int(0.95 * len(gzip_sizes))) if gzip_sizes else 0
    compressed_by_path = {file["path"]: file["gzip_bytes"] for file in files}
    activity_fetch_sizes: list[tuple[int, int, str]] = []
    for suffix, parcels in event_index_by_suffix.items():
        index_path = f"activity/index/{suffix}.json"
        index_bytes = compressed_by_path[index_path]
        for parcel_id, record in parcels.items():
            event_paths = {
                path
                for paths in record["event_paths"].values()
                for path in paths
            }
            fetch_bytes = index_bytes + sum(compressed_by_path[path] for path in event_paths)
            activity_fetch_sizes.append((fetch_bytes, len(event_paths), parcel_id))
    activity_fetch_sizes.sort()
    p95_fetch_index = max(0, (95 * len(activity_fetch_sizes) + 99) // 100 - 1)
    max_fetch = activity_fetch_sizes[-1] if activity_fetch_sizes else (0, 0, "")
    manifest = {
        "contract": "industrial-atlas-artifact/v1",
        "artifact": {"id": args.release_id, "family": "hamilton-public-activity-pilot/v1", "jurisdiction": "hamilton", "status": "local_review"},
        "producer": {"repo": "niagaraassembly/heavymap", "revision": args.producer_revision,
                     "dirty": args.dirty, "processor": "build_hamilton_public_activity", "processor_version": "3",
                     "processor_sha256": sha256(Path(__file__))},
        "identity": {"key": "ia_id", "grain": "parcel", "registry_run": Path(args.registry_run).name},
        "inputs": [source_ref(sources[dataset_id]) for dataset_id in sorted(SOURCE_FIELDS)],
        "join": {"method": "two_stage_unique_address", "grades": ["exact_address", "inferred_unique"],
                 "limitations": ["Exact normalized house number and street is attempted first.",
                                 "For permit layers only, a missing street-type token may be inferred from the approved suffix list when all candidates resolve to one parcel.",
                                 "Exact and inferred joins remain distinguishable in every attached row; ambiguous rows are not attached.",
                                 "No match is not evidence of absence, vacancy, non-occupancy or no development history."]},
        "source_counts": dataset_counts,
        "coverage": {"source_rows": sum(source_rows.values()),
                     "attached_rows": sum(counts["matched_rows"] for counts in dataset_counts.values()),
                     "exact_matched_rows": sum(counts["exact_matched_rows"] for counts in dataset_counts.values()),
                     "inferred_street_type_rows": sum(counts["inferred_street_type_rows"] for counts in dataset_counts.values()),
                     "unmatched_rows": sum(counts["unmatched_rows"] + counts["unparseable_rows"] for counts in dataset_counts.values()),
                     "unjoined_suffix_inference_candidates": sum(counts["unjoined_suffix_inference_candidates"] for counts in dataset_counts.values()),
                     "ambiguous_rows": sum(counts["ambiguous_rows"] for counts in dataset_counts.values())},
        "fields": {dataset_id: list(fields) for dataset_id, fields in sorted(SOURCE_FIELDS.items())},
        "quality": {"state": "unreviewed", "issues": [
            "Local pilot only; not the supported HeavyMap or public release schema.",
            "Address joins require source-by-source match-rate review.",
            "No geometry intersection or nearest-address fallback was performed.",
            "Permit/application descriptions and all non-allowlisted fields were excluded.",
        ]},
        "size": {"file_count": len(files), "total_bytes": sum(file["bytes"] for file in files),
                 "max_gzip_bytes": max(gzip_sizes, default=0), "p95_gzip_bytes": gzip_sizes[p95_index] if gzip_sizes else 0,
                 "max_parcel_fetch_target_bytes": 50_000,
                 "parcel_activity_fetch": {
                     "definition": "compressed suffix-index shard plus all unique event shard files referenced for one parcel",
                     "parcels": len(activity_fetch_sizes),
                     "p50_gzip_bytes": activity_fetch_sizes[len(activity_fetch_sizes) // 2][0] if activity_fetch_sizes else 0,
                     "p95_gzip_bytes": activity_fetch_sizes[p95_fetch_index][0] if activity_fetch_sizes else 0,
                     "max_gzip_bytes": max_fetch[0],
                     "max_event_file_count": max_fetch[1],
                     "max_parcel_id": max_fetch[2],
                 }},
        "files": files,
    }
    manifest_path = out_dir / "manifest.json"
    manifest_path.write_bytes(json_bytes(manifest))
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-root", type=Path, default=DEFAULT_DATA_ROOT)
    parser.add_argument("--source-register", type=Path, default=DEFAULT_SOURCE_REGISTER)
    parser.add_argument("--registry-run", type=Path, default=DEFAULT_REGISTRY)
    parser.add_argument("--out-dir", type=Path, required=True)
    parser.add_argument("--release-id", default="ca-on-hamilton/activity-2026-11-17-a3")
    parser.add_argument("--producer-revision", required=True)
    parser.add_argument("--dirty", action="store_true")
    args = parser.parse_args()
    manifest = run(args)
    print(json.dumps({"manifest": str(args.out_dir / "manifest.json"),
                      "artifact": manifest["artifact"], "source_counts": manifest["source_counts"],
                      "size": manifest["size"]}, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
