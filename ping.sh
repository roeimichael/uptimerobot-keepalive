#!/usr/bin/env bash
# Ping every URL in urls.txt. Always exit 0 so cron never marks the workflow red.
set -u

URLS_FILE="${URLS_FILE:-$(dirname "$0")/urls.txt}"
TIMEOUT="${TIMEOUT:-10}"

if [[ ! -f "$URLS_FILE" ]]; then
  echo "FAIL no_urls_file $URLS_FILE"
  exit 0
fi

while IFS= read -r line || [[ -n "$line" ]]; do
  url="${line%%#*}"
  url="$(echo -n "$url" | tr -d '[:space:]')"
  [[ -z "$url" ]] && continue

  code=$(curl -L -o /dev/null -s -w "%{http_code}" \
    --max-time "$TIMEOUT" \
    -A "keepalive-pinger/1.0" \
    "$url" || echo "000")

  if [[ "$code" =~ ^[23][0-9][0-9]$ ]]; then
    echo "OK $code $url"
  else
    echo "FAIL $code $url"
  fi
done < "$URLS_FILE"

exit 0
