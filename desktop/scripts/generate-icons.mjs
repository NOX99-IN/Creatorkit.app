#!/usr/bin/env node
/**
 * Generates desktop/assets/icon.png (512x512) and desktop/assets/icon.ico
 * (multi-size PNG-in-ICO container for 16, 24, 32, 48, 64, 128, 256 px)
 * from ../public/icons/icon-512.png using the root workspace's sharp.
 */

import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const desktopDir = path.resolve(__dirname, "..");
const repoRoot = path.resolve(desktopDir, "..");

const require = createRequire(import.meta.url);
const sharp = require(path.join(repoRoot, "node_modules", "sharp"));

const SOURCE_ICON = path.join(repoRoot, "public", "icons", "icon-512.png");
const ASSETS_DIR = path.join(desktopDir, "assets");
const OUT_PNG = path.join(ASSETS_DIR, "icon.png");
const OUT_ICO = path.join(ASSETS_DIR, "icon.ico");
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

/**
 * Builds a valid Windows ICO file wrapping PNG buffers.
 * Spec: 6-byte ICONDIR + (16 * count)-byte ICONDIRENTRY table + raw PNG payloads.
 */
function buildIcoFromPngs(entries) {
  const headerSize = 6;
  const dirEntrySize = 16;
  const directorySize = dirEntrySize * entries.length;
  let offset = headerSize + directorySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // Reserved, must be 0
  header.writeUInt16LE(1, 2); // Resource type: 1 = icon
  header.writeUInt16LE(entries.length, 4); // Image count

  const dirEntries = [];
  const payloads = [];

  for (const { size, buffer } of entries) {
    const dir = Buffer.alloc(dirEntrySize);
    dir.writeUInt8(size >= 256 ? 0 : size, 0); // Width (0 encodes 256)
    dir.writeUInt8(size >= 256 ? 0 : size, 1); // Height (0 encodes 256)
    dir.writeUInt8(0, 2); // Palette color count (0 = no palette)
    dir.writeUInt8(0, 3); // Reserved
    dir.writeUInt16LE(1, 4); // Color planes
    dir.writeUInt16LE(32, 6); // Bits per pixel
    dir.writeUInt32LE(buffer.length, 8); // Image data size in bytes
    dir.writeUInt32LE(offset, 12); // Offset from start of file

    dirEntries.push(dir);
    payloads.push(buffer);
    offset += buffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...payloads]);
}

async function main() {
  mkdirSync(ASSETS_DIR, { recursive: true });

  const icon512 = await sharp(SOURCE_ICON)
    .resize(512, 512, { fit: "contain", background: { r: 12, g: 13, b: 21, alpha: 1 } })
    .png({ compressionLevel: 9 })
    .toBuffer();

  writeFileSync(OUT_PNG, icon512);

  const icoEntries = [];
  for (const size of ICO_SIZES) {
    const buffer = await sharp(icon512)
      .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    icoEntries.push({ size, buffer });
  }

  const icoBuffer = buildIcoFromPngs(icoEntries);
  writeFileSync(OUT_ICO, icoBuffer);

  console.log(`Generated ${OUT_PNG} (${statSync(OUT_PNG).size} bytes, 512x512)`);
  console.log(`Generated ${OUT_ICO} (${statSync(OUT_ICO).size} bytes, sizes: ${ICO_SIZES.join(", ")})`);
}

main().catch((err) => {
  console.error("Icon generation failed:", err);
  process.exit(1);
});
