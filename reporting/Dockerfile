FROM python:3.12-slim-bookworm@sha256:44cf1793efa7c7a476bb0f2cff81443f4a072c90c1cb127e2924933daa3e8c64
WORKDIR /app/reporting
COPY reporting/requirements.txt ./
RUN pip install --no-cache-dir --disable-pip-version-check -r requirements.txt
COPY reporting/app.py reporting/stats.py reporting/report.css ./
COPY reporting/templates/ templates/
COPY site/style.css /app/site/
COPY site/fonts/ /app/site/fonts/
COPY site/images/resurrection.png site/images/favicon.png site/images/red-doors.jpg /app/site/images/
USER 1000:1000
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s \
  CMD python -B -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/', timeout=3).read(); from stats import report; report('/data/db.sqlite3')"
CMD ["python", "-B", "app.py"]
