#!/usr/bin/env bash
#
# L3 end-to-end tests: the real app, on a real emulator, driving a real wallet.
#
#   npm run e2e                 # the screens and every wallet failure; saves nothing
#   E2E_SAVE=1 npm run e2e      # also signs in with fakewallet and SAVES it as the payout wallet
#
# Runs the app's one wallet flow, Settings > "sign in with the wallet" (Sign In With Solana over
# Mobile Wallet Adapter), against fakewallet from the mobile-wallet-adapter repo, plus the paths
# where the wallet declines or fails. See ./README.md for setup.
#
# The app must be signed in (Settings, email code) before the run: the wallet flow saves to the
# signed-in account, and without one the button is disabled.
#
# E2E_SAVE=1 replaces the account's payout wallet with fakewallet's address, and fakewallet makes
# a new keypair every time it starts. Use a test account for it, never one whose refunds matter.
#
# Three things this script does deliberately, each of which produced confidently wrong results
# when it was written the obvious way instead:
#
#   * Foreground checks are scoped to the RESUMED activity. The wallet stays in the task stack
#     after a flow, so grepping all of `dumpsys activity activities` reports it as foreground
#     forever, and the reset routine taps buttons that are not on screen.
#   * Assertions require a TRANSITION, not a state. "the error is visible" passes vacuously when
#     an earlier flow left it there, so each flow checks that the wallet really opened and that
#     the saved address did (or did not) change.
#   * Unhandled-rejection detection compares LogBox ids. The overlay is sticky, so one left by
#     an earlier flow is still on screen during the next and gets blamed on the wrong test.
set -uo pipefail

cd "$(dirname "$0")/.."

# Git Bash on Windows would rewrite /sdcard/... into a Windows path.
export MSYS_NO_PATHCONV=1

if [ -z "${ADB:-}" ]; then
  for d in "${ANDROID_HOME:-}" "${LOCALAPPDATA:-}/Android/Sdk" "$HOME/Library/Android/sdk" "$HOME/Android/Sdk"; do
    for f in "$d/platform-tools/adb" "$d/platform-tools/adb.exe"; do [ -x "$f" ] && ADB="$f" && break 2; done
  done
fi
ADB="${ADB:-adb}"
# Read from app.json so a renamed project keeps working. Override with APP=... to point elsewhere.
APP="${APP:-$(node -p "require('./app.json').expo.android.package" 2>/dev/null)}"
FW=com.solana.mobilewalletadapter.fakewallet
SNAP="${TMPDIR:-/tmp}/e2e-uisnap.xml"
PASS=0; FAIL=0; FAILED=()

# The app's own words, read from constants/copy.ts, so a copy change can't silently break a check.
declare -A T
while IFS=$'\t' read -r k v; do T[$k]="$v"; done < <(node --no-warnings -e "
  import('./constants/copy.ts').then(({ t }) => {
    const s = t.settings
    const out = {
      tabPurchases: t.tabs.purchases, tabRefunds: t.tabs.refunds, tabSettings: t.tabs.settings,
      track: t.track.openTrack, balance: t.refunds.balanceTitle, chart: t.product.chartTitle,
      signedIn: s.signedInAs.split('{email}')[1], connect: s.walletConnect, change: s.walletChange,
      savedPrefix: s.walletSaved, justSaved: s.walletJustSaved,
      signFailed: s.walletSignFailed, badSignature: s.walletBadSignature, saveFailed: s.walletSaveFailed,
    }
    for (const [k, v] of Object.entries(out)) console.log(k + '\t' + v)
  })")

snap() {
  $ADB shell rm -f /sdcard/e2e-ui.xml >/dev/null 2>&1
  $ADB shell uiautomator dump /sdcard/e2e-ui.xml >/dev/null 2>&1
  $ADB shell cat /sdcard/e2e-ui.xml 2>/dev/null | tr '<' '\n' > "$SNAP"
}
hasg()      { grep -qF -- "$1" "$SNAP"; }
in_wallet() { $ADB shell dumpsys activity activities 2>/dev/null \
                | grep -oE 'topResumedActivity=[^}]*' | grep -q "$FW/"; }
app_front() { $ADB shell am start -n "$APP/.MainActivity" >/dev/null 2>&1; sleep 2; }

rn_err()    { grep -oE 'text="[^"]*(Uncaught|Unhandled)[^"]*"' "$SNAP" | head -1; }
rn_err_id() { grep -oE 'Uncaught \(in promise, id: [0-9]+' "$SNAP" | grep -oE '[0-9]+$' | tail -1; }
rn_err_new() { local now; now=$(rn_err_id); [ -n "$now" ] && [ "$now" != "${1:-}" ] && rn_err; }

wait_for() {  # fixed-string [timeout_s]
  local end=$(( SECONDS + ${2:-20} ))
  while [ "$SECONDS" -lt "$end" ]; do
    snap; hasg "$1" && return 0
    sleep 1
  done
  return 1
}

tap() {  # fixed-string
  local c x y
  snap
  c=$(grep -F -- "$1" "$SNAP" | head -1 \
      | sed -n 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\].*/\1 \2 \3 \4/p')
  [ -z "$c" ] && return 1
  x=$(echo "$c" | awk '{print int(($1+$3)/2)}')
  y=$(echo "$c" | awk '{print int(($2+$4)/2)}')
  $ADB shell input tap "$x" "$y"
}

ok()  { echo "  PASS   $1"; PASS=$((PASS+1)); }
bad() { echo "  FAIL   $1 -- $2"; FAIL=$((FAIL+1)); FAILED+=("$1"); }

# Tabs are matched by content-desc: the header repeats the tab's title as plain text.
tab() { tap "content-desc=\"$1\"" && sleep 3; }

# The saved payout address as Settings shows it ("4y39…mBWF"): on the walletSaved line itself
# (when another wallet is connected) or on the line after it. Empty when none is saved.
saved_address() {
  grep -oE 'text="[^"]*"' "$SNAP" | sed 's/^text="//; s/"$//' \
    | grep -A1 -F -- "${T[savedPrefix]}" | grep -oE '[1-9A-HJ-NP-Za-km-z]{4}…[1-9A-HJ-NP-Za-km-z]{4}' | head -1
}

# Seeker Connect draws its own error card over the app after a failed wallet flow. It is the
# failure the user sees, and it has to be closed before the screen underneath can be read. The
# card's title is the one node that carries the same string as both text and content-desc, which
# keeps the message apart from the app's own text in the same dump.
sc_card()  { hasg 'content-desc="Solana Mobile"' && hasg 'text="Close"'; }
sc_card_text() {
  local t
  grep -oE 'content-desc="[^"]+"' "$SNAP" | sed 's/content-desc=//' | grep -v '"Close"\|"Solana Mobile"' \
    | while read -r t; do if hasg "text=$t"; then echo "text=$t"; break; fi; done
}
sc_close() { tap 'text="Close"' >/dev/null 2>&1; sleep 2; }

# Back to the Settings tab with nothing on top: no wallet screen, no Seeker Connect card.
settings_clean() {
  for _ in 1 2 3 4; do
    if in_wallet; then
      tap 'id/btn_decline"' >/dev/null 2>&1 || $ADB shell input keyevent KEYCODE_BACK
      sleep 3; continue
    fi
    app_front; snap
    if sc_card; then sc_close; continue; fi
    tab "${T[tabSettings]}"; snap
    hasg "${T[signedIn]}" && return 0
    sleep 2
  done
  return 1
}

# The wallet button reads "connect" with no saved wallet and "change" with one.
wallet_button() { snap; if hasg "text=\"${T[change]}\""; then echo "${T[change]}"; else echo "${T[connect]}"; fi; }

# Start the wallet flow and answer the wallet with <button>. The app drops any stored session first,
# so the wallet always opens on its Sign In With Solana screen (id/sign_in): connecting and signing
# are one request. Fails when that screen never appears, so a handoff that silently did not happen
# can't pass.
drive() {  # <wallet-button-id>
  local b; b=$(wallet_button)
  tap "text=\"$b\"" || { echo "         (app button not found: $b)"; return 1; }
  wait_for 'id/btn_sign_in"' 25 || { echo "         (the wallet never showed its sign-in screen)"; return 2; }
  tap "id/$1\"" || { echo "         (wallet button not found: $1)"; return 3; }
  sleep 4; app_front
}

# A wallet-side failure must keep the saved payout wallet, show the user something, and not leak
# an unhandled rejection.
failure_test() {  # <label> <wallet-button-id>
  local label="$1" before after base e shown=""
  settings_clean || { bad "$label" "could not get back to Settings"; return; }
  before=$(saved_address); base=$(rn_err_id)
  drive "$2" || { bad "$label" "flow did not execute"; return; }
  snap
  if sc_card; then shown=$(sc_card_text); sc_close; snap; fi
  e=$(rn_err_new "$base")
  after=$(saved_address)
  local app_msg=""
  for m in "${T[signFailed]}" "${T[badSignature]}" "${T[saveFailed]}"; do hasg "text=\"$m\"" && app_msg="$m"; done
  if   [ "$before" != "$after" ]; then bad "$label" "the payout wallet changed ($before -> $after)"
  elif [ -n "$e" ];               then bad "$label" "unhandled rejection leaked: $e"
  elif [ -z "$shown$app_msg" ];   then bad "$label" "the failure was swallowed, nothing shown to the user"
  else ok "$label (${shown:+card $shown, }app: ${app_msg:-none})"; fi
}

echo "=== preflight ==="
command -v "$ADB" >/dev/null 2>&1 || [ -x "$ADB" ] || { echo "adb not found -- set ADB or ANDROID_HOME"; exit 1; }
[ -n "$APP" ] || { echo "could not read expo.android.package from app.json -- set APP"; exit 1; }
[ -n "${T[connect]:-}" ] || { echo "could not read constants/copy.ts -- needs Node 22.18+ (type stripping)"; exit 1; }
case "$($ADB devices | sed -n '2p' | wc -l | tr -d ' ')" in 0) echo "no device; run: npm run android"; exit 1;; esac
$ADB shell pm list packages 2>/dev/null | grep -q "$FW"  || { echo "fakewallet not installed -- see e2e/README.md"; exit 1; }
$ADB shell pm list packages 2>/dev/null | grep -q "$APP" || { echo "$APP not installed -- run: npm run android"; exit 1; }
echo "  app:    $APP"
echo "  wallet: $FW"
$ADB shell input keyevent KEYCODE_WAKEUP >/dev/null 2>&1
settings_clean || { echo "FATAL: Settings does not show a signed-in account. Sign in with an email code first."; exit 1; }
snap; START=$(saved_address)
echo "  baseline: signed in, payout wallet ${START:-none}"

echo
echo "=== screens ==="
tab "${T[tabPurchases]}"; snap
hasg 'content-desc="CashDiff"' && hasg "text=\"${T[track]}\"" \
  && ok "Purchases shows the wordmark and the share-to-track button" \
  || bad "Purchases" "no wordmark or no track button"

# The first purchase row is the first button below the track button; it opens the Product screen.
row=$(grep -F 'clickable="true"' "$SNAP" | grep -vF -e "${T[track]}" -e "content-desc=\"${T[tabPurchases]}\"" \
        -e "content-desc=\"${T[tabRefunds]}\"" -e "content-desc=\"${T[tabSettings]}\"" | grep -F 'content-desc="' | head -1)
if [ -n "$row" ]; then
  tap "$(echo "$row" | grep -oE 'bounds="[^"]+"')"
  if wait_for "text=\"${T[chart]}\"" 20; then ok "a purchase opens the Product screen"; else bad "Product screen" "never showed the chart card"; fi
  $ADB shell input keyevent KEYCODE_BACK; sleep 2
else
  echo "  SKIP   Product screen (this account has no purchases)"
fi

tab "${T[tabRefunds]}"
if wait_for "text=\"${T[balance]}\"" 20; then
  if [ -n "$START" ]; then
    wait_for ' USDC"' 20 && ok "Refunds shows the wallet's USDC" || bad "Refunds" "no USDC balance rendered"
  else
    ok "Refunds shows the wallet card"
  fi
else
  bad "Refunds" "no wallet card"
fi

echo
echo "=== wallet-side failures (nothing is saved) ==="
failure_test "declined in the wallet"     btn_decline
failure_test "wallet internal error"      btn_simulate_internal_error
failure_test "sign-in not supported"      btn_simulate_sign_in_not_supported

echo
echo "=== save (E2E_SAVE=1) ==="
if [ "${E2E_SAVE:-}" = 1 ]; then
  if settings_clean; then
    base=$(rn_err_id)
    if drive btn_sign_in && wait_for "text=\"${T[justSaved]}\"" 20; then
      after=$(saved_address); e=$(rn_err_new "$base")
      if   [ -n "$e" ];      then bad "sign in and save" "unhandled rejection leaked: $e"
      elif [ -z "$after" ];  then bad "sign in and save" "no saved address on screen"
      else ok "sign in and save (payout wallet ${START:-none} -> $after)"; fi
    else
      snap; sc_card && { echo "         (card: $(sc_card_text))"; sc_close; }
      bad "sign in and save" "\"${T[justSaved]}\" never appeared"
    fi
  else
    bad "sign in and save" "could not get back to Settings"
  fi
else
  echo "  SKIP   sign in and save: it replaces the payout wallet; run with E2E_SAVE=1 on a test account"
fi

echo
echo "=== $PASS passed, $FAIL failed ==="
for n in ${FAILED+"${FAILED[@]}"}; do echo "  failed: $n"; done
[ "$FAIL" -eq 0 ]
