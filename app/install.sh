#!/usr/bin/env bash
# Usage: bash install.sh /path/to/BookCycleApp
# Copies BookCycle's App.js and src/ into a freshly created React Native project.
set -e
TARGET="${1:?Give the path of your React Native project, e.g. ../BookCycleApp}"
HERE="$(cd "$(dirname "$0")" && pwd)"

[ -f "$TARGET/package.json" ] || { echo "No package.json in $TARGET. Run 'npx @react-native-community/cli@latest init BookCycleApp' first."; exit 1; }

rm -f "$TARGET/App.tsx"
cp "$HERE/App.js" "$TARGET/App.js"
rm -rf "$TARGET/src"
cp -R "$HERE/src" "$TARGET/src"

echo "Copied App.js and src/ into $TARGET"
echo "Next, inside $TARGET run:"
echo "  npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @react-native-async-storage/async-storage"
