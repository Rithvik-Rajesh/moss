#!/bin/sh
# Builds "Tasker Journal.app" into ~/Applications so it shows up in Spotlight / Launchpad.
# The app is a thin launcher that runs this project folder's code, so edits here apply on next launch.
set -e
cd "$(dirname "$0")"
PROJECT="$(pwd)"
APP="$HOME/Applications/Tasker Journal.app"

[ -d .venv ] || { python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt; }

rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

cat > "$APP/Contents/MacOS/TaskerJournal" <<SH
#!/bin/sh
exec "$PROJECT/.venv/bin/python" "$PROJECT/app.py"
SH
chmod +x "$APP/Contents/MacOS/TaskerJournal"

cat > "$APP/Contents/Info.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Tasker Journal</string>
  <key>CFBundleDisplayName</key><string>Tasker Journal</string>
  <key>CFBundleIdentifier</key><string>local.tasker-journal</string>
  <key>CFBundleExecutable</key><string>TaskerJournal</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PL

# icon: render SVG -> PNG with Quick Look, then build .icns
TMP="$(mktemp -d)"
qlmanage -t -s 1024 -o "$TMP" assets/icon.svg >/dev/null 2>&1 || true
if [ -f "$TMP/icon.svg.png" ]; then
  mkdir "$TMP/AppIcon.iconset"
  for s in 16 32 128 256 512; do
    sips -z $s $s "$TMP/icon.svg.png" --out "$TMP/AppIcon.iconset/icon_${s}x${s}.png" >/dev/null
    d=$((s*2)); sips -z $d $d "$TMP/icon.svg.png" --out "$TMP/AppIcon.iconset/icon_${s}x${s}@2x.png" >/dev/null
  done
  iconutil -c icns "$TMP/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
fi
rm -rf "$TMP"

touch "$APP"
mdimport "$APP" 2>/dev/null || true
echo "Installed: $APP"
