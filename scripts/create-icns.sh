#!/bin/bash

# Create ICNS file from icon-1024.png for macOS
# This script must be run on macOS

set -e

BUILD_DIR="$(dirname "$0")/../build"
ICONSET_DIR="$BUILD_DIR/icon.iconset"

echo "Creating ICNS file for macOS..."

# Check if running on macOS
if [[ "$OSTYPE" != "darwin"* ]]; then
    echo "Error: This script must be run on macOS (requires sips and iconutil)"
    exit 1
fi

# Check if source PNG exists
if [ ! -f "$BUILD_DIR/icon-1024.png" ]; then
    echo "Error: icon-1024.png not found. Run 'npm run generate-icons' first."
    exit 1
fi

# Create iconset directory
mkdir -p "$ICONSET_DIR"

# Generate all required sizes for macOS
echo "Generating icon sizes..."
sips -z 16 16     "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_16x16.png"
sips -z 32 32     "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_16x16@2x.png"
sips -z 32 32     "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_32x32.png"
sips -z 64 64     "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_32x32@2x.png"
sips -z 128 128   "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_128x128.png"
sips -z 256 256   "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_128x128@2x.png"
sips -z 256 256   "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_256x256.png"
sips -z 512 512   "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_256x256@2x.png"
sips -z 512 512   "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_512x512.png"
sips -z 1024 1024 "$BUILD_DIR/icon-1024.png" --out "$ICONSET_DIR/icon_512x512@2x.png"

# Compile to ICNS
echo "Compiling icon.icns..."
iconutil -c icns "$ICONSET_DIR" -o "$BUILD_DIR/icon.icns"

# Clean up
rm -rf "$ICONSET_DIR"

echo "✓ Created build/icon.icns"
