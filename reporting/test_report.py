"""Use the staff site's HTTP routes with a temporary database and test mailbox."""
import sqlite3
import tempfile
import unittest
from pathlib import Path

from app import create_app, report
from demo import NOW, seed

SITE = "https://reporting.coromaha.org"
STAFF = "staff@example.org"


class Report(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.db = Path(folder.name) / "counts.db"
        seed(self.db, full=False)
        self.time = 0
        self.inbox = []
        self.app = create_app([STAFF], lambda to, pin: self.inbox.append((to, pin)),
                              lambda: report(self.db, NOW), clock=lambda: self.time)
        self.browser = self.app.test_client()

    def post(self, path, **data):
        return self.browser.post(path, base_url=SITE, headers={"Origin": SITE}, data=data)

    def get(self, path="/"):
        return self.browser.get(path, base_url=SITE)

    def code(self):
        self.post("/code", email=STAFF)
        return self.inbox[-1][1]

    def enter(self):
        result = self.post("/signin", email=STAFF, code=self.code())
        self.assertEqual(result.status_code, 303)
        for flag in ["Secure", "HttpOnly", "SameSite=Strict", "Path=/"]:
            self.assertIn(flag, result.headers["Set-Cookie"])

    def test_only_invited_staff_can_enter(self):
        self.browser.set_cookie("__Host-report", "made-up", domain="reporting.coromaha.org")
        for path in ["/", "/?period=month"]:
            response = self.get(path)
            self.assertIn(b"Work email", response.data)
            self.assertNotIn(b"visitors", response.data)
        self.assertEqual(self.get("/api/v0/stats/total").status_code, 404)
        other = "guest@example.org"
        self.assertIn(b"Check your email", self.post("/code", email=other).data)
        self.assertFalse(self.inbox)
        pin = self.code()
        self.assertEqual(self.inbox[0][0], STAFF)
        self.assertEqual(self.post("/signin", email=other, code=pin).status_code, 403)
        self.assertIn(b"Work email", self.get().data)
        self.assertEqual(self.post("/signin", email=STAFF, code=pin).status_code, 303)
        self.assertIn(b"No visits yet this week", self.get().data)
        self.assertIn("no-store", self.get().headers["Cache-Control"])
        cookie = self.browser.get_cookie("__Host-report", domain="reporting.coromaha.org")
        self.post("/signout")
        self.browser.set_cookie(cookie.key, cookie.value, domain=cookie.domain)
        self.assertIn(b"Work email", self.get().data)
        self.assertEqual(self.post("/signin", email=STAFF, code=pin).status_code, 403)

    def test_codes_and_sessions_expire(self):
        pin = self.code()
        self.time += 601
        self.assertEqual(self.post("/signin", email=STAFF, code=pin).status_code, 403)
        self.enter()
        self.time += 12 * 3600
        self.assertIn(b"Work email", self.get().data)

    def test_resends_and_guesses_are_limited(self):
        pin = self.code()
        self.code()
        self.assertEqual(len(self.inbox), 1)
        wrong = "111111" if pin == "000000" else "000000"
        for _ in range(5):
            self.assertEqual(self.post("/signin", email=STAFF, code=wrong).status_code, 403)
            self.time += 30
            self.code()
        self.assertEqual(len(self.inbox), 3)
        self.assertEqual(self.post("/signin", email=STAFF, code=pin).status_code, 403)
        self.assertIn(b"Work email", self.get().data)

    def test_cross_site_form_cannot_trigger_email(self):
        result = self.browser.post("/code", base_url=SITE, data={"email": STAFF},
                                   headers={"Origin": "https://other.example.org"})
        self.assertEqual(result.status_code, 403)
        self.assertFalse(self.inbox)

    def test_omaha_week_and_month_count_people_once_across_pages(self):
        with sqlite3.connect(self.db) as db:
            db.executescript("""
              insert into hits values
                (1,1,1,1,x'11',390,'2026-12-14 06:00:00'),
                (2,1,2,2,x'11',390,'2026-12-14 06:00:01'),
                (3,1,2,2,x'11',390,'2026-12-14 06:00:02'),
                (4,1,3,3,x'22',1440,'2026-12-14 05:59:59'),
                (5,1,2,3,x'33',1440,'2026-12-01 05:59:59');
            """)
        db.close()
        self.enter()
        week = self.get().data
        self.assertIn(b"One visitor opened", week)
        self.assertIn(b"Google", week)
        self.assertIn(b"Phone", week)
        self.assertNotIn(b"Facebook", week)
        month = self.get("/?period=month").data
        self.assertIn(b"1 of 2", month)
        self.assertIn(b"Facebook", month)
        self.assertIn(b"Computer", month)

    def test_missing_counts_are_not_reported_as_zero(self):
        self.enter()
        self.db.unlink()
        response = self.get()
        self.assertEqual(response.status_code, 503)
        self.assertIn(b"Try again", response.data)
        self.assertNotIn(b"No visits", response.data)
