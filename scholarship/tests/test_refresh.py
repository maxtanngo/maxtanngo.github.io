from copy import deepcopy
from datetime import datetime, timedelta, timezone
import unittest
from urllib.error import HTTPError

from test_crawl import PAGES, ROWS, REGISTRY
from refresh import refresh
from watch import inspect_sources

NOW = datetime(2026, 12, 2, 12, tzinfo=timezone.utc)
UBC = next(row for row in REGISTRY if row["id"] == "ubc-international-scholars")
WATCH = [{"id": "ubc", "url": UBC["url"], "mode": "watch", "priority": 1}]


class RefreshTest(unittest.TestCase):
    def test_repeated_runs_and_new_edition_keep_ids_and_history(self):
        state = {}
        result, _ = refresh(REGISTRY, WATCH, state, NOW, PAGES.__getitem__)
        again, _ = refresh(REGISTRY, WATCH, state, NOW, PAGES.__getitem__)
        self.assertEqual(result, again)
        later = deepcopy(REGISTRY)
        later[0]["reviewed"].update(cycle="Nhập học tháng 9/2028", signal="unknown", checkedAt="2026-12-02T13:00:00Z")
        later[0]["reviewed"].pop("closesAt")
        later[0]["deadlines"] = []
        result, _ = refresh(later, [], state, NOW + timedelta(hours=1), PAGES.__getitem__)
        self.assertEqual(len(result["items"]), len(REGISTRY) + 1)
        previous = next(item for item in result["items"] if item["id"] == UBC["id"])
        self.assertTrue(previous["archived"])
        self.assertEqual(previous["cycle"], ROWS[0]["reviewed"]["cycle"])
        self.assertEqual(len({item["id"] for item in result["items"]}), len(result["items"]))

    def test_changed_deadline_or_broken_source_preserves_last_good(self):
        url = UBC["url"]
        state = {}
        baseline, _ = refresh([UBC], WATCH, state, NOW, PAGES.__getitem__)
        good = baseline["items"][0]
        def gone(target):
            raise HTTPError(target, 404, "Gone", {}, None)
        for fetch in (
            lambda target: PAGES[url].replace("December 2nd", "December 4th"),
            gone,
            lambda target: (_ for _ in ()).throw(TimeoutError()),
        ):
            result, _ = refresh([UBC], WATCH, state, NOW + timedelta(days=1), fetch, force=True)
            updated = result["items"][0]
            self.assertEqual(updated["deadlines"], good["deadlines"])
            self.assertEqual(updated["checkedAt"], good["checkedAt"])
            self.assertTrue(updated["reviewPending"])

    def test_new_embassy_announcement_waits_for_review(self):
        source = REGISTRY[3]
        feed = source["feedUrl"]
        catalog = [{"id": "sg-embassy", "url": feed, "mode": "watch", "priority": 1}]
        candidate = "/mission-updates/notice-2028/"
        html = (f'<a href="{candidate}">Application for ASEAN Scholarship for Vietnam Academic Year 2028</a>'
                + "<p>Official scholarship announcements for Vietnamese students in Singapore.</p>")
        state = {}
        snapshot, _ = refresh([source], catalog, state, NOW, lambda _: html)
        self.assertEqual(snapshot["items"][0]["url"], source["url"])
        self.assertTrue(snapshot["items"][0]["reviewPending"])
        self.assertTrue(state["watch"]["sg-embassy"]["candidateUrl"].endswith(candidate))

    def test_daily_active_weekly_out_of_season(self):
        other = dict(WATCH[0], id="other", url="https://example.test/official")
        calls = []
        state = {}
        def page(url):
            calls.append(url)
            return "<p>" + "Official scholarship news. " * 6 + "</p>"
        for days in (0, 1, 2, 7):
            active = deepcopy(UBC)
            active["reviewed"]["closesAt"] = "2027-01-15T00:00:00Z"
            inspect_sources([*WATCH, other], [active], state, NOW + timedelta(days=days), page)
        self.assertEqual(calls.count(UBC["url"]), 4)
        self.assertEqual(calls.count(other["url"]), 2)
