"""Local fixture runner, excluded from the image. No mail sent."""
import argparse
import json
import sqlite3
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

from app import create_app, serve
from stats import OMAHA, report

NOW = datetime(2026, 12, 16, 12, tzinfo=OMAHA)


def seed(path, full=True):
    db = sqlite3.connect(path)
    db.executescript("""
      create table paths(path_id, site_id, path, event);
      create table refs(ref_id, ref);
      create table hit_counts(site_id, path_id, hour text, total integer);
      create table ref_counts(site_id, path_id, ref_id, hour text, total integer);
      create table size_stats(site_id, path_id, day text, width integer, count integer);
      insert into paths values (1,1,'/',0), (2,1,'/get-help',0), (3,1,'/worship',0),
        (4,1,'/events',0), (5,1,'/about-us',0), (6,1,'/get-involved',0);
      insert into refs values (1,'Google'), (2,''), (3,'Facebook'), (4,'example.org');
    """)
    if full:
        for i in range(346):
            when = (NOW - timedelta(days=i // 64)).astimezone(timezone.utc)
            hour = when.strftime("%Y-%m-%d %H:00:00")
            day = when.strftime("%Y-%m-%d")
            for page in [1, 2, 3, 4, 5, 6]:
                if (i % 128 + page * 13) % 128 < [0, 94, 42, 35, 23, 12, 8][page]:
                    ref = 1 + sum(i % 128 >= n for n in (66, 101, 121))
                    width = [390, 1440, 820][sum(i % 128 >= n for n in (81, 120))]
                    db.execute("insert into hit_counts values(1,?,?,1)", (page, hour))
                    db.execute("insert into ref_counts values(1,?,?,?,1)", (page, ref, hour))
                    db.execute("insert into size_stats values(1,?,?,?,1)", (page, day, width))
    db.commit()
    db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["empty", "full", "live"])
    parser.add_argument("--port", type=int, default=8081)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        db = Path(folder) / "sample.db"
        if args.mode == "live":
            snapshot = json.load(sys.stdin)
            read = lambda: snapshot
        else:
            seed(db, args.mode == "full")
            read = lambda: report(db, NOW)
        inbox = Path(folder) / "inbox"
        print(f"Open http://localhost:{args.port} and use staff@example.org. Local inbox: {inbox}", flush=True)
        app = create_app(["staff@example.org"], lambda _, code: inbox.write_text(code), read,
                         origin=f"http://localhost:{args.port}")
        serve(app, host="127.0.0.1", port=args.port)
