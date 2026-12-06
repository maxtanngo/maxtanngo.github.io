"""Refresh verified scholarship editions and queue changes on official sources."""
import argparse
from datetime import datetime, timezone
from functools import partial
from hashlib import sha256
import json
from pathlib import Path

from crawl import ROOT, discover_asean, extract, fetch_source, iso, page_text, read_json, run, validate_evidence, write_json
from watch import PacedFetch, inspect_sources

PROGRAM_SOURCES = {
    "ubc-international-scholars": "ubc",
    "asean-scholarship-vietnam": "sg-embassy",
    "chevening-vietnam": "chevening",
    "australia-awards-vietnam": "dfat",
}


def edition_key(item):
    return item.get("programId", item["id"]) + "|" + item.get("cycle", "")


def refresh(registry, catalog, state, now, fetch, force=False):
    baseline = run(registry, {}, now, {}, seed=True)["items"]
    editions = state.setdefault("editions", {})
    watch = state.setdefault("watch", {})
    pages = {}
    errors = {}

    def remember(url):
        if url not in pages and url not in errors:
            try:
                pages[url] = fetch(url)
            except (OSError, ValueError) as exc:
                errors[url] = exc
        if url in errors:
            raise errors[url]
        return pages[url]

    counts = inspect_sources(catalog, registry, state, now, remember, force)
    for source in registry:
        feed = source.get("feedUrl")
        if feed not in pages:
            continue
        record = watch.get("sg-embassy", {})
        candidate = discover_asean(source, pages.__getitem__, source["url"])
        if candidate != source["url"]:
            record.update(candidateUrl=candidate, pending=True)
        else:
            record.pop("candidateUrl", None)
    for item in baseline:
        program = item["id"]
        key = edition_key(item)
        previous = editions.get(key)
        item["programId"] = program
        if previous is not None:
            if previous["checkedAt"] > item["checkedAt"]:
                item = previous.copy()
            item["id"] = previous["id"]
        elif any(old.get("programId") == program for old in editions.values()):
            suffix = sha256(key.encode()).hexdigest()[:16]
            item["id"] = f"{program[:83]}-{suffix}"
        source_id = PROGRAM_SOURCES.get(program)
        record = watch.get(source_id, {})
        if source_id in {"ubc", "chevening", "dfat"} and item["url"] in pages:
            try:
                evidence = extract({"id": program}, page_text(pages[item["url"]]), now)
                validate_evidence(evidence)
                if evidence.get("cycle") != item.get("cycle") or evidence["signal"] not in {"window", "closed"}:
                    raise ValueError("Unconfirmed cycle")
                if evidence.get("closesAt") != item.get("closesAt"):
                    # An auto-detected change needs review because multiple due dates may differ.
                    raise ValueError("Deadline change requires review")
                item.update(evidence, checkedAt=iso(now))
                record["pending"] = False
            except (ValueError, KeyError):
                record["pending"] = True
        if record.get("pending") or (source_id and record.get("health") not in (None, "read")):
            item["reviewPending"] = True
        else:
            item.pop("reviewPending", None)
        editions[key] = item

    current_keys = {edition_key(item) for item in baseline}
    current = [editions[key] for key in editions if key in current_keys]
    historical = [{**item, "archived": True} for key, item in editions.items() if key not in current_keys]
    historical.sort(key=lambda item: item["checkedAt"], reverse=True)
    snapshot = {"schema": 1, "generatedAt": iso(now), "items": current + historical[:max(0, 55 - len(current))]}
    if len(json.dumps(snapshot, ensure_ascii=False).encode()) > 96_000:
        raise ValueError("Public catalog exceeds the Worker size limit")
    return snapshot, counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    now = datetime.now(timezone.utc)
    registry = read_json(ROOT / "sources.json", [])
    catalog = read_json(ROOT / "catalog.json", [])
    state = read_json(args.state, {})
    snapshot, counts = refresh(registry, catalog, state, now, PacedFetch(partial(fetch_source, page_delay=1)), args.force)
    write_json(args.out, snapshot)
    write_json(args.state, state)
    print(json.dumps({
        "updatedAt": snapshot["generatedAt"],
        "readsThisRun": sum(row.get("checkedAt") == iso(now) for row in state["watch"].values()),
        "opportunities": len(snapshot["items"]),
        "sourceHealth": counts,
        "reviewQueue": {key: row["health"] for key, row in state["watch"].items() if row.get("pending")},
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
