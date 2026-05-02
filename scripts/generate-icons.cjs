#!/usr/bin/env node

/**
 * Icon Generation Script for SimplyAI
 * 
 * Generates platform-specific icon files from the base SVG:
 * - build/icon.png (512x512) - Linux
 * - build/icon.ico (multi-resolution) - Windows
 * - build/icon-1024.png (1024x1024) - Source for macOS ICNS
 * 
 * Usage: node scripts/generate-icons.js
 */

const fs = require("fs");
const path = require("path");

// Check if sharp is available
let sharp;
try {
  sharp = require("sharp");
} catch (e) {
  console.error("Error: 'sharp' package is required but not installed.");
  console.error("Install it with: npm install --save-dev sharp");
  process.exit(1);
}

// Paths
const BUILD_DIR = path.resolve(__dirname, "..", "build");
const SOURCE_SVG = path.join(BUILD_DIR, "icon.svg");

// Verify source SVG exists
if (!fs.existsSync(SOURCE_SVG)) {
  console.error(`Error: Source SVG not found at ${SOURCE_SVG}`);
  process.exit(1);
}

console.log("Generating SimplyAI icons from SVG...\n");

async function generatePNG(inputPath, outputPath, size) {
  try {
    await sharp(inputPath)
      .resize(size, size, { fit: "contain", background: { r: 30, g: 27, b: 75 } })
      .png()
      .toFile(outputPath);
    console.log(`✓ Generated ${path.basename(outputPath)} (${size}x${size})`);
    return true;
  } catch (error) {
    console.error(`✗ Failed to generate ${path.basename(outputPath)}:`, error.message);
    return false;
  }
}

async function generateICO(inputPath, outputPath) {
  try {
    // Generate multiple sizes for ICO
    const sizes = [16, 32, 48, 256];
    const buffers = [];
    
    for (const size of sizes) {
      const buffer = await sharp(inputPath)
        .resize(size, size, { fit: "contain", background: { r: 30, g: 27, b: 75 } })
        .png()
        .toBuffer();
      buffers.push({ size, buffer });
    }
    
    // ICO header: 6 bytes
    // ICONDIRENTRY: 16 bytes per image
    // Image data follows
    
    const iconDirEntries = [];
    let currentOffset = 6 + (buffers.length * 16);
    
    for (const { size, buffer } of buffers) {
      iconDirEntries.push({
        width: size > 255 ? 0 : size,
        height: size > 255 ? 0 : size,
        colorPlanes: 1,
        bitsPerPixel: 32,
        sizeInBytes: buffer.length,
        offset: currentOffset,
        buffer,
      });
      currentOffset += buffer.length;
    }
    
    // Build ICO file
    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0); // Reserved
    header.writeUInt16LE(1, 2); // Type: ICO
    header.writeUInt16LE(buffers.length, 4); // Count
    
    const iconDir = Buffer.alloc(buffers.length * 16);
    iconDirEntries.forEach((entry, i) => {
      const offset = i * 16;
      iconDir.writeUInt8(entry.width, offset);
      iconDir.writeUInt8(entry.height, offset + 1);
      iconDir.writeUInt8(0, offset + 2); // Colors (0 = >256)
      iconDir.writeUInt8(0, offset + 3); // Reserved
      iconDir.writeUInt16LE(entry.colorPlanes, offset + 4);
      iconDir.writeUInt16LE(entry.bitsPerPixel, offset + 6);
      iconDir.writeUInt32LE(entry.sizeInBytes, offset + 8);
      iconDir.writeUInt32LE(entry.offset, offset + 12);
    });
    
    const imageData = Buffer.concat(iconDirEntries.map(e => e.buffer));
    const icoBuffer = Buffer.concat([header, iconDir, imageData]);
    
    fs.writeFileSync(outputPath, icoBuffer);
    console.log(`✓ Generated ${path.basename(outputPath)} (multi-resolution ICO with 16, 32, 48, 256)`);
    return true;
  } catch (error) {
    console.error(`✗ Failed to generate ${path.basename(outputPath)}:`, error.message);
    return false;
  }
}

async function main() {
  console.log("=== Linux Icon ===");
  await generatePNG(SOURCE_SVG, path.join(BUILD_DIR, "icon.png"), 512);
  
  console.log("\n=== Windows Icon ===");
  await generateICO(SOURCE_SVG, path.join(BUILD_DIR, "icon.ico"));
  
  console.log("\n=== macOS Icon Source ===");
  await generatePNG(SOURCE_SVG, path.join(BUILD_DIR, "icon-1024.png"), 1024);
  
  console.log("\n=== Icon Generation Complete ===");
  console.log(`\nIcons saved to: ${BUILD_DIR}`);
  console.log("\nFor macOS App Store distribution, convert icon-1024.png to icon.icns:");
  console.log("  1. Create .iconset folder with all required sizes");
  console.log("  2. Run: iconutil -c icns icon.iconset");
  console.log("  3. Move icon.icns to build/ directory");
  console.log("\nOr use the helper script (macOS only):");
  console.log("  ./scripts/create-icns.sh");
}

main().catch(error => {
  console.error("Icon generation failed:", error);
  process.exit(1);
});
