# SimplyAI Icons

This directory contains all icon assets for the SimplyAI desktop application.

## Icon Design

The SimplyAI icon features a **chat bubble / AI interface** concept:
- Dark indigo background (`#1e1b4b`)
- Chat bubble shape with rounded corners
- Three dots representing an active conversation/AI
- Subtle sparkles suggesting AI activity
- Professional, modern design suitable for developer tools

## Files

| File | Size | Platform | Purpose |
|------|------|----------|---------|
| `icon.svg` | Vector | Source | Base design file |
| `icon.png` | 512x512 | Linux | Linux app icon |
| `icon.ico` | Multi | Windows | Windows app icon (16, 32, 48, 256) |
| `icon-1024.png` | 1024x1024 | macOS | Source for ICNS generation |
| `icon.icns` | Multi | macOS | macOS app icon bundle |

## Generating Icons

To regenerate all icons from the source SVG:

```bash
# Install dependencies (if not already installed)
npm install

# Generate PNG and ICO files
npm run generate-icons

# Generate ICNS (macOS only)
npm run create-icns
```

Or run scripts directly:

```bash
node scripts/generate-icons.cjs  # Generates PNG and ICO
./scripts/create-icns.sh         # Generates ICNS (macOS only)
```

## Platform-Specific Notes

### Windows
The `icon.ico` file contains multiple resolutions (16x16, 32x32, 48x48, 256x256) for optimal display across different contexts (taskbar, window title, file explorer, etc.).

### macOS
The `icon.icns` file is a bundle containing all required sizes:
- 16x16, 16x16@2x ( Finder small icons )
- 32x32, 32x32@2x ( Finder medium icons )
- 128x128, 128x128@2x ( Finder large icons )
- 256x256, 256x256@2x ( Quick Look )
- 512x512, 512x512@2x ( App Store )

### Linux
The `icon.png` (512x512) is used for AppImage and deb packages. Desktop environments will scale as needed.

## electron-builder Configuration

The icons are automatically picked up by electron-builder from the `build/` directory:

```json
{
  "mac": {
    "icon": "build/icon.icns"
  },
  "win": {
    "icon": "build/icon.ico"
  },
  "linux": {
    "icon": "build/icon.png"
  }
}
```

## Design Guidelines

When modifying the icon:
1. Edit `icon.svg` with your preferred SVG editor
2. Run `npm run generate-icons` to regenerate all platform icons
3. On macOS, also run `npm run create-icns`
4. Test icons on all target platforms
5. Ensure the icon is recognizable at small sizes (16x16)

## Credits

SimplyAI - AI-powered chat interface for developers
Part of the NeuraOps ecosystem
