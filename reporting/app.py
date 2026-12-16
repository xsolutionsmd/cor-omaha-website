"""One process. Codes and signed-in sessions expire in memory, including on restart."""
import os
import secrets
import smtplib
import sqlite3
import ssl
from concurrent.futures import ThreadPoolExecutor
from email.message import EmailMessage
from pathlib import Path
from threading import Lock
from time import monotonic
from urllib.parse import unquote, urlsplit

from flask import Flask, abort, redirect, render_template, request, send_from_directory
from waitress import serve

from stats import report

SITE = Path(__file__).resolve().parents[1] / "site"
ORIGIN = "https://reporting.coromaha.org"
COOKIE = "__Host-report"
SESSION = 12 * 3600
CODE = 600


def mailer(url, sender=None):
    try:
        smtp = urlsplit(url)
        user, password = unquote(smtp.username), unquote(smtp.password)
        implicit = smtp.scheme == "smtps"
        port = smtp.port or (465 if implicit else 587)
        if smtp.scheme not in ("smtp", "smtps") or not (smtp.hostname and user and password):
            raise ValueError
    except (ValueError, TypeError):
        raise RuntimeError("Check REPORT_SMTP") from None

    def send(to, code):
        message = EmailMessage()
        message["From"] = f"Church of the Resurrection <{sender or user}>"
        message["To"] = to
        message["Subject"] = "Your sign-in code for Website visits"
        message.set_content(f"Your code is {code}.\n\nEnter it on the Website visits page within "
                            "10 minutes. Please keep it private.\n\nIf you didn't request a code, "
                            "you can ignore this email.\n\nChurch of the Resurrection, Omaha")
        context = ssl.create_default_context()
        try:
            client = (smtplib.SMTP_SSL(smtp.hostname, port, timeout=12, context=context)
                      if implicit else smtplib.SMTP(smtp.hostname, port, timeout=12))
            with client:
                if not implicit:
                    client.starttls(context=context)
                client.login(user, password)
                client.send_message(message)
        except Exception:
            # Never log SMTP errors, which can contain credentials or recipients.
            print("Could not send a sign-in code. Check the mail settings.", flush=True)

    pool = ThreadPoolExecutor(max_workers=2)
    return lambda to, code: pool.submit(send, to, code)


def create_app(invited, send, read, origin=ORIGIN, clock=monotonic):
    app = Flask(__name__, static_folder=None)
    app.config["MAX_CONTENT_LENGTH"] = 4096
    staff = {address.strip().lower(): [] for address in invited if address.strip()}
    if not staff:
        raise RuntimeError("Set REPORT_STAFF to the invited work addresses")
    challenges, sessions = {}, {}
    lock = Lock()

    @app.before_request
    def protect():
        if request.method == "POST" and request.headers.get("Origin") != origin:
            abort(403)
        with lock:
            for store in (challenges, sessions):
                for key, value in list(store.items()):
                    if clock() >= value["expires"]:
                        del store[key]

    @app.after_request
    def privacy(response):
        is_asset = request.endpoint in ("font", "image", "style", "css") and response.status_code < 400
        response.headers.update({
            "Cache-Control": "public, max-age=86400" if is_asset else "private, no-store",
            "X-Robots-Tag": "noindex, nofollow",
            "Referrer-Policy": "same-origin",
            "Content-Security-Policy": "default-src 'self'; script-src 'none'; frame-ancestors 'none'; "
                                       "form-action 'self'; base-uri 'none'; object-src 'none'",
            "X-Content-Type-Options": "nosniff",
        })
        return response

    @app.get("/fonts/<name>")
    def font(name):
        return send_from_directory(SITE / "fonts", name)

    @app.get("/images/<name>")
    def image(name):
        return send_from_directory(SITE / "images", name)

    @app.get("/style.css")
    def style():
        return send_from_directory(SITE, "style.css")

    @app.get("/report.css")
    def css():
        return send_from_directory(app.root_path, "report.css")

    @app.get("/")
    def home():
        with lock:
            active = request.cookies.get(COOKIE) in sessions
        if not active:
            return render_template("signin.html")
        period = "month" if request.args.get("period") == "month" else "week"
        try:
            return render_template("report.html", signed_in=True, period=period, **read())
        except sqlite3.Error:
            return render_template("report.html", signed_in=True, period=period), 503

    @app.post("/code")
    def code():
        email = request.form.get("email", "").strip().lower()
        now = clock()
        with lock:
            # Per invited mailbox, independent of IP address or browser cookies.
            if email in staff:
                recent = staff[email] = [t for t in staff[email] if now - t < 900]
                if len(recent) < 3 and (not recent or now - recent[-1] >= 30):
                    recent.append(now)
                    # A resend must not invalidate the code in transit or reset guesses.
                    if email not in challenges:
                        pin = f"{secrets.randbelow(1000000):06d}"
                        challenges[email] = dict(pin=pin, remaining=5, expires=now + CODE)
                    send(email, challenges[email]["pin"])
        return render_template("signin.html", verifying=True, email=email)

    @app.post("/signin")
    def signin():
        email = request.form.get("email", "").strip().lower()
        pin = request.form.get("code", "").strip()
        with lock:
            challenge = challenges.get(email)
            if challenge and secrets.compare_digest(challenge["pin"].encode(), pin.encode()):
                del challenges[email]
                token = secrets.token_urlsafe(32)
                sessions[token] = dict(expires=clock() + SESSION)
                response = redirect("/", 303)
                response.set_cookie(COOKIE, token, max_age=SESSION, secure=True, httponly=True,
                                    samesite="Strict")
                return response
            if challenge:
                challenge["remaining"] -= 1
                if not challenge["remaining"]:
                    del challenges[email]
        return render_template("signin.html", verifying=True, email=email, error=True), 403

    @app.post("/signout")
    def signout():
        with lock:
            sessions.pop(request.cookies.get(COOKIE), None)
        response = redirect("/", 303)
        response.delete_cookie(COOKIE, secure=True, httponly=True, samesite="Strict")
        return response

    return app


if __name__ == "__main__":
    app = create_app(os.environ["REPORT_STAFF"].split(","), mailer(os.environ["REPORT_SMTP"], os.environ.get("REPORT_FROM")),
                     lambda: report("/data/db.sqlite3"))
    serve(app, host="0.0.0.0", port=8080, max_request_body_size=4096)
