#!/bin/bash
#
# Build the release artifacts (zip + dmg) for a given semantic-release version.
# Usage: scripts/build-release.sh <version>
#
set -euo pipefail

VERSION="${1:?usage: scripts/build-release.sh <version>}"
BUILD_NUMBER="${GITHUB_RUN_NUMBER:-1}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

DIST_DIR="$ROOT_DIR/dist"
rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR"

xcodebuild \
  -project Vecka.xcodeproj \
  -scheme Vecka \
  -configuration Release \
  -derivedDataPath "$DIST_DIR/DerivedData" \
  MARKETING_VERSION="$VERSION" \
  CURRENT_PROJECT_VERSION="$BUILD_NUMBER" \
  build

APP="$DIST_DIR/DerivedData/Build/Products/Release/Vecka.app"
if [ ! -d "$APP" ]; then
  echo "error: app bundle not found at $APP" >&2
  exit 1
fi

ditto -c -k --keepParent "$APP" "$DIST_DIR/Vecka-$VERSION.zip"
hdiutil create \
  -volname "Vecka" \
  -srcfolder "$APP" \
  -ov -format UDZO \
  "$DIST_DIR/Vecka-$VERSION.dmg"

echo "Release artifacts for $VERSION:"
ls -lh "$DIST_DIR"/Vecka-"$VERSION".*
