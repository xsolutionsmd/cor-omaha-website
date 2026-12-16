"""Read only the church's report totals from GoatCounter 2.7's SQLite database."""
import json
import sqlite3
from collections import Counter
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

OMAHA = ZoneInfo("America/Chicago")
PAGES = ("Home", "Visit and Worship", "Get Help", "Events", "Get Involved", "About")

# GoatCounter flushes raw hits into hit_counts, ref_counts and size_stats.
# Never display visitor-supplied text (paths, search terms, referrer URLs or page titles).
QUERY = """
select 'page', case lower(rtrim(substr(p.path, 1, instr(p.path || '?', '?') - 1), '/'))
  when '' then 'Home'
  when '/worship' then 'Visit and Worship'
  when '/get-help' then 'Get Help'
  when '/events' then 'Events'
  when '/get-involved' then 'Get Involved'
  when '/about-us' then 'About'
  else 'Other pages' end as page, sum(hc.total)
from hit_counts hc join paths p using (site_id, path_id)
where hc.site_id = 1 and p.event = 0 and hc.hour >= ? and hc.hour < ?
group by page
union all
select 'source', case
  when r.ref is null or r.ref = '' then 'Direct or unknown'
  when lower(r.ref) in ('google','google.com','www.google.com') then 'Google'
  when lower(r.ref) in ('facebook','facebook.com','m.facebook.com','l.facebook.com',
                        'lm.facebook.com','www.facebook.com') then 'Facebook'
  when lower(r.ref) = 'email' then 'Email'
  when lower(r.ref) in ('bing','bing.com','www.bing.com','duckduckgo','duckduckgo.com','yahoo') then 'Other search engines'
  when lower(r.ref) like '%coromaha.org%' then 'Direct or unknown'
  else 'Other websites' end as source, sum(rc.total)
from ref_counts rc
join paths p using (site_id, path_id)
left join refs r using (ref_id)
where rc.site_id = 1 and p.event = 0 and rc.hour >= ? and rc.hour < ?
group by source
union all
select 'device', case
  when ss.width is null or ss.width <= 0 then 'Unknown'
  when ss.width <= 600 then 'Phone'
  when ss.width <= 1000 then 'Tablet'
  else 'Computer' end as device, sum(ss.count)
from size_stats ss join paths p using (site_id, path_id)
where ss.site_id = 1 and p.event = 0 and ss.day >= ? and ss.day <= ?
group by device
"""


def report(database, now=None):
    now = now or datetime.now(OMAHA)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    starts = {"week": today - timedelta(days=today.weekday()), "month": today.replace(day=1)}

    def utc(day):
        return day.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    end_hour = utc(today + timedelta(days=1))
    end_day = max(today.date(), now.astimezone(timezone.utc).date()).isoformat()

    periods = {}
    with closing(sqlite3.connect(Path(database).resolve().as_uri() + "?mode=ro", uri=True)) as db:
        db.execute("pragma temp_store = memory")
        db.execute("begin")
        for period, start in starts.items():
            pages = Counter(dict.fromkeys(PAGES, 0))
            sources, devices = Counter(), Counter()
            start_hour = utc(start)
            start_day = start.strftime("%Y-%m-%d")
            params = (start_hour, end_hour, start_hour, end_hour, start_day, end_day)
            for kind, key, count in db.execute(QUERY, params):
                if kind == "page":
                    pages[key] = count
                elif kind == "source":
                    sources[key] += count
                else:
                    devices[key] += count
            dates = start.strftime("%b %-d")
            if start != today:
                dates += " to " + today.strftime("%b %-d" if start.month != today.month else "%-d")
            total = sum(pages.values())
            device_total = sum(devices.values())
            device_shares = ([(name, max(1, round(count * 100 / device_total)))
                              for name, count in devices.most_common()] if device_total else [])
            periods[period] = dict(dates=dates, total=total, help=pages["Get Help"],
                                   pages=pages.most_common(),
                                   sources=sources.most_common(), source_total=sum(sources.values()) or total,
                                   devices=device_shares)
    return dict(periods=periods, date=now.strftime("%A, %B %-d, %Y"))


if __name__ == "__main__":
    import sys
    print(json.dumps(report(sys.argv[1])))
