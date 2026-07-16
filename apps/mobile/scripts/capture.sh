#!/usr/bin/env bash
# Design-parity capture: clean status bar, then screenshot the booted sim.
# Usage: scripts/capture.sh <udid> <design-name>   (name without extension)
# Writes docs/designs/mobile/implementation/<design-name>.actual.png
set -euo pipefail

UDID="${1:?usage: capture.sh <udid> <design-name>}"
NAME="${2:?usage: capture.sh <udid> <design-name>}"

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
OUT_DIR="$REPO_ROOT/docs/designs/mobile/implementation"
mkdir -p "$OUT_DIR"

xcrun simctl status_bar "$UDID" override \
  --time "9:41" \
  --dataNetwork wifi \
  --wifiMode active --wifiBars 3 \
  --cellularMode active --cellularBars 4 \
  --batteryState charged --batteryLevel 100

xcrun simctl io "$UDID" screenshot "$OUT_DIR/$NAME.actual.png"
echo "$OUT_DIR/$NAME.actual.png"
