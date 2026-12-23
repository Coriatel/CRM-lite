#!/usr/bin/env bash
# Install disk-map (the storage numbers for agents and the nihul "אחסון" screen).
#   sudo bash install-disk-map.sh              command + cron (totals every 15 min, folders hourly 08-22 and at 03:11, report hourly)
#   sudo bash install-disk-map.sh --rollback   both off; the measurements stay in OUT
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "must run as root" >&2; exit 1; }
BIN=/usr/local/bin/disk-map CRON=/etc/cron.d/disk-map OUT=/data/services/system-map/storage
if [ "${1:-}" = --rollback ]; then rm -f "$CRON" "$BIN"; echo "rolled back"; exit 0; fi
here=$(cd "$(dirname "$0")" && pwd)
python3 -I "$here/disk-map.test.py"
install -d -o devuser -g syspanel -m 2750 "$OUT" "$OUT/history"
install -o root -g root -m 755 "$here/disk-map" "$BIN.new"; mv -f "$BIN.new" "$BIN"
cat > "$CRON.tmp" <<'C'
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
7,22,37,52 * * * * root /usr/local/bin/disk-map scan --fast >/dev/null
# full walk: ~4 min at idle priority (measured 22.12). Hourly by day (owner 22.12), once at night.
11 3,8-22 * * * root nice -n 19 ionice -c3 /usr/local/bin/disk-map scan >/dev/null
25 * * * * root nice -n 19 /usr/local/bin/disk-map report --save
C
chmod 644 "$CRON.tmp"; mv -f "$CRON.tmp" "$CRON"
echo "installed; first full scan: sudo disk-map scan"
