#!/bin/bash
# Install (or reinstall) the collector LaunchAgent for this checkout.
# Usage: agent/scripts/install-launchagent.sh          install and load
#        agent/scripts/install-launchagent.sh --remove  unload and delete
set -euo pipefail
LABEL=com.cashdiff.collector
TARGET="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG="$HOME/Library/Logs/cashdiff-collector.log"
REPO="$(cd "$(dirname "$0")/../.." && pwd)"

launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
if [ "${1:-}" = "--remove" ]; then
  rm -f "$TARGET"
  echo "removed $LABEL"
  exit 0
fi

case "$REPO" in
  "$HOME/Desktop"*|"$HOME/Documents"*)
    echo "This checkout is in Desktop/Documents (iCloud, blocked for background jobs). Use a clone elsewhere, e.g. ~/cashdiff-collector." >&2
    exit 1 ;;
esac

sed -e "s|__REPO__|$REPO|g" -e "s|__LOG__|$LOG|g" "$REPO/agent/scripts/$LABEL.plist" > "$TARGET"
plutil -lint "$TARGET" >/dev/null
launchctl bootstrap "gui/$(id -u)" "$TARGET"
echo "installed $LABEL → runs $REPO/agent/scripts/run-collector.sh at 00:17, 08:17, 16:17"
echo "log: $LOG"
echo "run now: launchctl kickstart gui/$(id -u)/$LABEL"
