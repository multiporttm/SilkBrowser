#!/bin/bash
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.

# Quick OnePrivada Silk build for this Mac: downloads Mozilla's prebuilt engine,
# adds the Silk changes, and installs the app. Nothing is compiled.
set -euo pipefail

if ! xcode-select -p >/dev/null 2>&1; then
  echo "Install Apple's command line tools first: xcode-select --install"
  exit 1
fi

# The Python that ships with macOS is too old for mach.
python=
for candidate in python3 python3.13 python3.12 python3.11 python3.10 \
  /opt/homebrew/bin/python3 /usr/local/bin/python3; do
  if "$candidate" -c 'import sys; sys.exit(sys.version_info < (3, 10))' 2>/dev/null; then
    python=$candidate
    break
  fi
done
if [ -z "$python" ]; then
  echo "This needs Python 3.10 or newer. With Homebrew: brew install python@3.12"
  echo "Or use the macOS installer from https://www.python.org/downloads/"
  exit 1
fi

cd "$(dirname "$0")/../.."

cat > mozconfig.silk <<'CONFIG'
ac_add_options --enable-application=browser
ac_add_options --with-branding=browser/branding/oneprivada-silk
ac_add_options --enable-artifact-builds
export MOZ_APP_REMOTINGNAME=oneprivada-silk
# Local macOS builds package a .tar unless asked for a .dmg.
export MOZ_PKG_FORMAT=DMG
mk_add_options MOZ_OBJDIR=@TOPSRCDIR@/obj-silk
CONFIG
export MOZCONFIG="$PWD/mozconfig.silk"

# The downloaded program is named firefox, so the app keeps that name inside.
rm -f obj-silk/dist/*.dmg
"$python" mach --no-interactive build
"$python" mach --no-interactive package

mount=$(mktemp -d)
hdiutil attach -nobrowse -mountpoint "$mount" obj-silk/dist/*.dmg >/dev/null
trap 'hdiutil detach -quiet "$mount"' EXIT
app=$(basename "$mount"/*.app)
rm -rf "/Applications/$app"
ditto "$mount/$app" "/Applications/$app"
# The downloaded program would otherwise share Firefox's profile folder.
profile="$HOME/Library/Application Support/OnePrivada Silk/Profile"
mkdir -p "$profile"
/usr/libexec/PlistBuddy -c "Add :LSEnvironment:XRE_PROFILE_PATH string $profile" \
  "/Applications/$app/Contents/Info.plist"
# Assets.car holds Nightly's globe icon, and macOS prefers it to firefox.icns.
/usr/libexec/PlistBuddy -c "Delete :CFBundleIconName" \
  "/Applications/$app/Contents/Info.plist" 2>/dev/null || true
rm -f "/Applications/$app/Contents/Resources/Assets.car"
# This quick build cannot verify Silk updates, so it must not try to.
"$python" - "/Applications/$app/Contents/Resources/distribution/policies.json" <<'PYTHON'
import json
import os
import sys

path = sys.argv[1]
with open(path) as f:
    data = json.load(f)
data["policies"].pop("AppUpdateURL", None)
data["policies"]["DisableAppUpdate"] = True
# Replace the file rather than write through a link into the source tree.
os.remove(path)
with open(path, "w") as f:
    json.dump(data, f, indent=2)
PYTHON
# A rebuild can keep the same build ID, so Silk would go on running cached copies
# of the previous build's scripts.
rm -rf "$profile/startupCache" "$profile/compatibility.ini"
# Apple Silicon reports an app bundle with no signature at all as damaged.
codesign --force --deep --sign - "/Applications/$app"
# Make macOS read the changed Info.plist rather than a cached copy.
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister \
  -f "/Applications/$app"
# The Dock caches icons until it restarts.
touch "/Applications/$app"
killall Dock || true
open "/Applications/$app"
echo "Installed /Applications/$app"
