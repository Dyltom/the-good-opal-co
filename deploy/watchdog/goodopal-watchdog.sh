#!/usr/bin/env bash
set -u
. /root/.config/goodopal-watchdog.env
state=/var/lib/goodopal-watchdog/state
mkdir -p "$(dirname "$state")"
previous=$(cat "$state" 2>/dev/null || echo "up 0")
read -r last_status failures <<<"$previous"

problem=""
for url in https://goodopalco.com/api/health "https://goodopalco.com/?watchdog=$(date +%s)"; do
  code=$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$url")
  [ "$code" = "200" ] || problem="$problem $url returned $code;"
done

send() {
  curl -s -m 20 -o /dev/null -w '%{http_code}' https://api.resend.com/emails \
    -H "Authorization: Bearer $RESEND_API_KEY" -H 'Content-Type: application/json' \
    -d "$(jq -n --arg from "$EMAIL_FROM" --arg to "$ALERT_EMAIL" --arg subject "$1" --arg text "$2" \
      '{from:$from,to:[$to],subject:$subject,text:$text}')"
}

if [ -n "$problem" ]; then
  failures=$((failures + 1))
  if [ "$last_status" = "up" ] && [ "$failures" -ge 2 ]; then
    send "goodopalco.com is down" "Checked from the VPS at $(date -u '+%Y-%m-%d %H:%M UTC'):$problem
Coolify: https://deploy.bonzaengine.com" >/dev/null
    echo "down $failures" >"$state"
  else
    echo "$last_status $failures" >"$state"
  fi
else
  if [ "$last_status" = "down" ]; then
    send "goodopalco.com is back up" "Recovered at $(date -u '+%Y-%m-%d %H:%M UTC')." >/dev/null
  fi
  echo "up 0" >"$state"
fi
