#!/usr/bin/env node
/**
 * Computes the SHA-256 checksum and file size of one or more built installer artifacts.
 *
 * Usage:
 *   node scripts/compute-checksum.mjs <file> [more files...]
 *   node scripts/compute-checksum.mjs --json <file>
 *   node scripts/compute-checksum.mjs --format=sha256sum <file>
 */

import { createHash } from "node:crypto";
import { createReadStream, statSync } from "node:fs";
import path from "node:path";

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(hash.digest("hex")));
  });
}

function parseArgs(argv) {
  let format = "text";
  const files = [];

  for (const arg of argv) {
    if (arg === "--json") {
      format = "json";
    } else if (arg === "--format=sha256sum") {
      format = "sha256sum";
    } else if (arg === "--format=text") {
      format = "text";
    } else if (arg === "--help" || arg === "-h") {
      return { help: true, format, files };
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else {
      files.push(arg);
    }
  }

  return { help: false, format, files };
}

function printUsage() {
  console.error(
    [
      "Usage: node scripts/compute-checksum.mjs [--json | --format=sha256sum] <artifact> [...]",
      "",
      "Examples:",
      "  node scripts/compute-checksum.mjs src-tauri/target/release/bundle/msi/CreatorKit_1.0.0_x64_en-US.msi",
      "  node scripts/compute-checksum.mjs --json src-tauri/target/universal-apple-darwin/release/bundle/dmg/CreatorKit_1.0.0_universal.dmg",
    ].join("\n"),
  );
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    printUsage();
    process.exit(1);
  }

  if (parsed.help || parsed.files.length === 0) {
    printUsage();
    process.exit(parsed.help ? 0 : 1);
  }

  const results = [];

  for (const target of parsed.files) {
    const resolved = path.resolve(target);
    let stats;
    try {
      stats = statSync(resolved);
    } catch {
      console.error(`File not found: ${target}`);
      process.exit(1);
    }

    if (!stats.isFile()) {
      console.error(`Not a regular file: ${target}`);
      process.exit(1);
    }

    const sha256 = await sha256File(resolved);
    results.push({
      file: path.basename(resolved),
      path: target,
      bytes: stats.size,
      size: formatBytes(stats.size),
      sha256,
    });
  }

  if (parsed.format === "json") {
    console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
    return;
  }

  if (parsed.format === "sha256sum") {
    for (const item of results) {
      console.log(`${item.sha256}  ${item.file}`);
    }
    return;
  }

  for (const item of results) {
    console.log(`File:   ${item.file}`);
    console.log(`Size:   ${item.size} (${item.bytes} bytes)`);
    console.log(`SHA256: ${item.sha256}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
