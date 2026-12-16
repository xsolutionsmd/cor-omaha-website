"""Read only the church's report totals from GoatCounter 2.7's SQLite database."""
import json
import sqlite3
from collections import Counter
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

OMAHA = ZoneInfo("America/Chicago")
PAGES = {
    "": "Home", "/worship": "Visit and Worship", "/get-help": "Get Help",
    "/events": "Events", "/get-involved": "Get Involved", "/about-us": "About",
}

# Count each anonymous session once per period and once per page. Only its
# first page supplies the arrival source and estimated device. Never display
# visitor-supplied text (paths, search terms, referrer URLs or page titles).
QUERY = """
with visits as (
  select coalesce(nullif(session, zeroblob(16)), hit_id) as visitor,
         hit_id, created_at, width, ref_id, page_name(path) as page
  from hits join paths using (site_id, path_id)
  where site_id = 1 and event = 0 and created_at >= ? and created_at < ?
), arrivals as (
  select *, row_number() over (partition by visitor order by created_at, hit_id) as n
  from visits
)
select 'page', page, count(distinct visitor) from visits group by page
union all
select 'source', case
  when ref is null or ref = '' then 'Direct or unknown'
  when lower(ref) in ('google','google.com','www.google.com') then 'Google'
  when lower(ref) in ('facebook','facebook.com','m.facebook.com','l.facebook.com',
                      'lm.facebook.com','www.facebook.com') then 'Facebook'
  when lower(ref) = 'email' then 'Email'
  when lower(ref) in ('bing','bing.com','www.bing.com','duckduckgo','duckduckgo.com','yahoo') then 'Other search engines'
  when lower(ref) like '%coromaha.org%' then 'Direct or unknown'
  else 'Other websites' end as source, count(*)
from arrivals left join refs using (ref_id) where n = 1 group by source
union all
select 'device', case
  when width is null or width <= 0 then 'Unknown'
  when width <= 600 then 'Phone'
  when width <= 1000 then 'Tablet'
  else 'Computer' end as device, count(*)
from arrivals where n = 1 group by device
"""


def report(database, now=None):
    now = now or datetime.now(OMAHA)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    starts = {"week": today - timedelta(days=today.weekday()), "month": today.replace(day=1)}

    def utc(day):
        return day.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    periods = {}
    with closing(sqlite3.connect(Path(database).resolve().as_uri() + "?mode=ro", uri=True)) as db:
        db.create_function("page_name", 1, lambda path: PAGES.get(path.split("?")[0].rstrip("/"), "Other pages"))
        db.execute("pragma temp_store = memory")
        db.execute("begin")
        for period, start in starts.items():
            pages = Counter(dict.fromkeys(PAGES.values(), 0))
            sources, devices = Counter(), Counter()
            for kind, key, count in db.execute(QUERY, (utc(start), utc(today + timedelta(days=1)))):
                if kind == "page":
                    pages[key] = count
                elif kind == "source":
                    sources[key] += count
                else:
                    devices[key] += count
            dates = start.strftime("%b %-d")
            if start != today:
                dates += " to " + today.strftime("%b %-d" if start.month != today.month else "%-d")
            periods[period] = dict(dates=dates, total=sum(devices.values()), help=pages["Get Help"],
                                   pages=pages.most_common(), sources=sources.most_common(),
                                   devices=devices.most_common())
    return dict(periods=periods, date=now.strftime("%A, %B %-d, %Y"))


if __name__ == "__main__":
    import sys
    print(json.dumps(report(sys.argv[1])))
