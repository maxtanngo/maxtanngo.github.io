"""Detect changes on official pages for editorial review."""
from collections import Counter
from hashlib import sha256
from time import monotonic, sleep
from urllib.parse import urlsplit

from crawl import failure, iso, page_text, parse_date


class PacedFetch:
    def __init__(self, fetch, interval=2):
        self.fetch = fetch
        self.interval = interval
        self.last = {}

    def __call__(self, url):
        host = urlsplit(url).hostname
        if host in self.last:
            sleep(max(0, self.interval - (monotonic() - self.last[host])))
        try:
            return self.fetch(url)
        finally:
            self.last[host] = monotonic()


def inspect_sources(catalog, registry, state, now, fetch, force=False):
    records = state.setdefault("watch", {})
    reviewed = {row["url"]: row["reviewed"] for row in registry}
    due = []
    for row in catalog:
        record = records.setdefault(row["id"], {})
        if row["mode"] == "manual":
            record.update(health="manual-review", pending=True)
            continue
        evidence = reviewed.get(row["url"], {})
        end = evidence.get("closesAt")
        active = evidence.get("signal") == "window" and end and parse_date(end) > now
        interval_days = 1 if active else 7
        attempted = record.get("attemptedAt")
        if force or not attempted or (now.date() - parse_date(attempted).date()).days >= interval_days:
            due.append((not active, attempted or "", row["priority"], row))
    for _, _, _, row in sorted(due, key=lambda entry: entry[:3])[:10]:
        record = records[row["id"]]
        record["attemptedAt"] = iso(now)
        try:
            text = page_text(fetch(row["url"]))
            if len(text) < 100 or any(word in text[:300].lower() for word in ("captcha", "access denied", "just a moment")):
                raise ValueError("Unusable page")
        except (OSError, ValueError) as exc:
            record.update(health=failure(exc), pending=True)
            continue
        fingerprint = sha256(text.encode()).hexdigest()
        changed = fingerprint != record.get("fingerprint")
        if changed:
            record.update(changedAt=iso(now), pending=True)
        reviewed_at = reviewed.get(row["url"], {}).get("checkedAt", "")
        if reviewed_at >= record.get("changedAt", ""):
            record["pending"] = False
        record.update(health="read", fingerprint=fingerprint, checkedAt=iso(now))
    return dict(Counter(record["health"] for record in records.values() if "health" in record))
