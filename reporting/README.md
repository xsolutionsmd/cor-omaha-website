# Website visits

Staff open https://reporting.coromaha.org/, enter an invited work email, then enter a six-digit code. A single Python process serves plain HTML, using Flask for forms and escaped templates and Waitress for HTTP. No browser scripts. The public website and the counter run independently.

## Check locally

From the repository root with Python 3.12 and time zone data installed, run

```sh
python3 -m venv reporting/.venv
. reporting/.venv/bin/activate
python -m pip install -r reporting/requirements.txt
python -m unittest discover -s reporting
python reporting/demo.py full
```

Open http://localhost:8081 and use `staff@example.org`. The demo writes the code to a temporary inbox whose path is shown in the terminal. Use `empty` for no visits. To view real totals locally, pipe a read-only snapshot from Oracle into the same demo. Only totals travel back. Stop it with Ctrl+C.

```sh
ssh derek-oracle "sudo -u '#1000' python3 -B - /opt/cor-omaha-reporting/data/db.sqlite3" < reporting/stats.py | python reporting/demo.py live
```

## How it runs

Build from the checkout root with `sudo docker build -f reporting/Dockerfile -t cor-omaha-staff:local .`. The demo and tests stay out of the image. Put `compose.yaml` in the existing `/opt/cor-omaha-reporting`. Keep its `.env` and `data/` in place. Create root-only `report.env` (0600) there with two settings.

- `REPORT_STAFF` holds the invited email addresses separated by commas.
- `REPORT_SMTP` holds the mail relay URL. Use `smtps://USER:PASSWORD@smtp.gmail.com:465` or `smtp://USER:PASSWORD@smtp.gmail.com:587` with STARTTLS. URL-encode both fields. The full login email is the sender, unless `REPORT_FROM` names another address that mail login may send as (the church's address, once it is confirmed as a "Send mail as" address on that Gmail).

Run `sudo docker compose up -d --no-deps --wait staff` there after any change. Recreating the staff service clears codes and sessions. Codes last 10 minutes with five guesses. Resends keep the same code, limited to three emails per address in 15 minutes. Sessions last 12 hours or until sign-out. Keep one instance.

Only `/count.js` and `/count` go to the original service. All other requests go to the staff service via [the reporting route](../deploy/reporting.caddy). If needed, switch just that host back to `reverse_proxy cor-omaha-reporting:8080` after backing up and validating the staged Caddyfile.

The read-only mount includes the SQLite database and its live WAL and SHM files. The report depends on GoatCounter 2.7's schema, so check the query before upgrading. A visitor is an anonymous session active in the selected period, counted once overall and once per page. Returning later can count again. Weeks start Monday in Omaha. The first page in the period supplies the source and screen size. Get Help includes other services too, so the report cannot say who used the pantry.
