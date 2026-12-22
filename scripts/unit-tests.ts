import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

// Stub Next.js "server-only" marker package so server modules can be imported in Node.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return {
        url: "data:text/javascript,export {};",
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
});

const moduleUrl = (relPath: string) =>
  pathToFileURL(path.join(rootDir, relPath)).href;

const plans = (await import(moduleUrl("src/lib/plans.ts"))) as typeof import("../src/lib/plans");
const razorpay = (await import(moduleUrl("src/lib/razorpay.ts"))) as typeof import("../src/lib/razorpay");
const types = (await import(moduleUrl("src/lib/types.ts"))) as typeof import("../src/lib/types");
const releases = (await import(moduleUrl("src/lib/releases.ts"))) as typeof import("../src/lib/releases");
const manifestMod = (await import(moduleUrl("src/app/manifest.ts"))) as typeof import("../src/app/manifest");

const MB = 1024 * 1024;
const GB = 1024 * MB;

describe("src/lib/plans.ts", () => {
  it("defines all three plans in order with exact pricing", () => {
    assert.deepEqual(plans.PLAN_IDS, ["free", "starter", "pro"]);

    assert.equal(plans.PLANS.free.priceMonthlyInr, 0);
    assert.equal(plans.PLANS.free.priceYearlyInr, 0);

    assert.equal(plans.PLANS.starter.priceMonthlyInr, 49);
    assert.equal(plans.PLANS.starter.priceYearlyInr, 499);

    assert.equal(plans.PLANS.pro.priceMonthlyInr, 299);
    assert.equal(plans.PLANS.pro.priceYearlyInr, 2999);
  });

  it("defines exact storage, project, template, and feature quotas", () => {
    assert.equal(plans.PLANS.free.storageBytes, 25 * MB);
    assert.equal(plans.PLANS.free.storageLabel, "25 MB");
    assert.equal(plans.PLANS.free.maxProjects, 25);
    assert.equal(plans.PLANS.free.maxTemplates, 3);
    assert.equal(plans.PLANS.free.canExport, false);
    assert.equal(plans.PLANS.free.prioritySupport, false);

    assert.equal(plans.PLANS.starter.storageBytes, 250 * MB);
    assert.equal(plans.PLANS.starter.storageLabel, "250 MB");
    assert.equal(plans.PLANS.starter.maxProjects, 200);
    assert.equal(plans.PLANS.starter.maxTemplates, 25);
    assert.equal(plans.PLANS.starter.canExport, true);
    assert.equal(plans.PLANS.starter.prioritySupport, false);

    assert.equal(plans.PLANS.pro.storageBytes, 1 * GB);
    assert.equal(plans.PLANS.pro.storageLabel, "1 GB");
    assert.equal(plans.PLANS.pro.maxProjects, 5000);
    assert.equal(plans.PLANS.pro.maxTemplates, 500);
    assert.equal(plans.PLANS.pro.canExport, true);
    assert.equal(plans.PLANS.pro.prioritySupport, true);
  });

  it("getPlan falls back to free for unknown or empty values", () => {
    assert.equal(plans.getPlan("starter"), plans.PLANS.starter);
    assert.equal(plans.getPlan("pro"), plans.PLANS.pro);
    assert.equal(plans.getPlan("free"), plans.PLANS.free);
    assert.equal(plans.getPlan("enterprise"), plans.PLANS.free);
    assert.equal(plans.getPlan(null), plans.PLANS.free);
    assert.equal(plans.getPlan(undefined), plans.PLANS.free);
  });

  it("isPlanActive handles active, missing, free, and lapsed statuses", () => {
    assert.equal(plans.isPlanActive("starter", "active"), true);
    assert.equal(plans.isPlanActive("starter", "authenticated"), true);
    assert.equal(plans.isPlanActive("starter", "trialing"), true);
    assert.equal(
      plans.isPlanActive(
        "pro",
        "cancelling",
        new Date(Date.now() + 86400000).toISOString(),
      ),
      true,
    );
    assert.equal(
      plans.isPlanActive(
        "pro",
        "cancelling",
        new Date(Date.now() - 86400000).toISOString(),
      ),
      false,
    );
    assert.equal(plans.isPlanActive("pro", "active"), true);
    assert.equal(plans.isPlanActive("pro", null), true);
    assert.equal(plans.isPlanActive("pro", undefined), true);

    assert.equal(plans.isPlanActive("free", "active"), false);
    assert.equal(plans.isPlanActive("unknown", "active"), false);
    assert.equal(plans.isPlanActive(null, "active"), false);

    for (const lapsed of [
      "cancelled",
      "halted",
      "paused",
      "expired",
      "past_due",
      "pending",
      "completed",
    ]) {
      assert.equal(
        plans.isPlanActive("starter", lapsed),
        false,
        `expected starter/${lapsed} to be inactive`,
      );
      assert.equal(
        plans.isPlanActive("pro", lapsed),
        false,
        `expected pro/${lapsed} to be inactive`,
      );
    }
  });

  it("effectiveLimits, effectiveStorageLimit, and canUseExport fall back to free when lapsed", () => {
    assert.equal(plans.effectiveLimits("starter", "active"), plans.PLANS.starter);
    assert.equal(plans.effectiveStorageLimit("starter", "active"), 250 * MB);
    assert.equal(plans.canUseExport("starter", "active"), true);

    assert.equal(plans.effectiveLimits("pro", "trialing"), plans.PLANS.pro);
    assert.equal(plans.effectiveStorageLimit("pro", "trialing"), 1 * GB);
    assert.equal(plans.canUseExport("pro", "trialing"), true);

    assert.equal(plans.effectiveLimits("pro", "cancelled"), plans.PLANS.free);
    assert.equal(plans.effectiveStorageLimit("pro", "cancelled"), 25 * MB);
    assert.equal(plans.canUseExport("pro", "cancelled"), false);

    assert.equal(plans.effectiveLimits("starter", "halted"), plans.PLANS.free);
    assert.equal(plans.effectiveStorageLimit("starter", "halted"), 25 * MB);
    assert.equal(plans.canUseExport("starter", "halted"), false);

    assert.equal(plans.effectiveLimits("free", "active"), plans.PLANS.free);
    assert.equal(plans.effectiveStorageLimit("free", "active"), 25 * MB);
    assert.equal(plans.canUseExport("free", "active"), false);
  });
});

describe("src/lib/razorpay.ts", () => {
  const secret = "whsec_test_secret_12345";
  const rawBody = JSON.stringify({ event: "subscription.activated", id: "evt_1" });
  const sign = (body: string, key = secret) =>
    createHmac("sha256", key).update(body).digest("hex");

  it("accepts a valid lowercase HMAC SHA-256 signature", () => {
    const sig = sign(rawBody);
    assert.equal(razorpay.verifyRazorpaySignature(rawBody, sig, secret), true);
  });

  it("accepts a valid uppercase hex signature and surrounding whitespace", () => {
    const sig = `  ${sign(rawBody).toUpperCase()}  `;
    assert.equal(razorpay.verifyRazorpaySignature(rawBody, sig, secret), true);
  });

  it("rejects a tampered body", () => {
    const sig = sign(rawBody);
    const tampered = JSON.stringify({ event: "subscription.activated", id: "evt_2" });
    assert.equal(razorpay.verifyRazorpaySignature(tampered, sig, secret), false);
  });

  it("rejects a signature signed with the wrong secret", () => {
    const sig = sign(rawBody, "wrong_secret");
    assert.equal(razorpay.verifyRazorpaySignature(rawBody, sig, secret), false);
  });

  it("rejects an invalid non-hex string of length 64", () => {
    const nonHex = "z".repeat(64);
    assert.equal(razorpay.verifyRazorpaySignature(rawBody, nonHex, secret), false);
  });

  it("rejects wrong-length hex strings", () => {
    const sig = sign(rawBody);
    assert.equal(
      razorpay.verifyRazorpaySignature(rawBody, sig.slice(0, 62), secret),
      false,
    );
    assert.equal(
      razorpay.verifyRazorpaySignature(rawBody, `${sig}ab`, secret),
      false,
    );
  });

  it("rejects empty secret, null signature, and empty signature", () => {
    const sig = sign(rawBody);
    assert.equal(razorpay.verifyRazorpaySignature(rawBody, sig, ""), false);
    assert.equal(razorpay.verifyRazorpaySignature(rawBody, null, secret), false);
    assert.equal(razorpay.verifyRazorpaySignature(rawBody, "", secret), false);
  });
});

describe("src/lib/types.ts date/time helpers", () => {
  it("dayKey formats YYYY-MM-DD with zero padding", () => {
    assert.equal(types.dayKey(new Date(2026, 0, 5, 14, 30)), "2026-01-05");
    assert.equal(types.dayKey(new Date(2026, 11, 22, 9, 0)), "2026-12-22");
    assert.match(types.dayKey(), /^\d{4}-\d{2}-\d{2}$/);
  });

  it("parseDay parses YYYY-MM-DD and ISO timestamps at local noon", () => {
    const d1 = types.parseDay("2026-07-14");
    assert.equal(d1.getFullYear(), 2026);
    assert.equal(d1.getMonth(), 6);
    assert.equal(d1.getDate(), 14);
    assert.equal(d1.getHours(), 12);

    const d2 = types.parseDay("2026-07-14T23:59:59Z");
    assert.equal(types.dayKey(d2), "2026-07-14");
    assert.equal(d2.getHours(), 12);
  });

  it("shiftDay moves forward/backward without mutating the input Date", () => {
    const base = new Date(2026, 0, 30, 12, 0);
    const next = types.shiftDay(base, 3);
    const prev = types.shiftDay(base, -30);

    assert.equal(types.dayKey(base), "2026-01-30");
    assert.equal(types.dayKey(next), "2026-02-02");
    assert.equal(types.dayKey(prev), "2025-12-31");
  });

  it("weekStart returns the Monday of the given week", () => {
    // 2026-12-21 is Monday, 2026-12-23 is Wednesday, 2026-12-27 is Sunday
    assert.equal(types.dayKey(types.weekStart(new Date(2026, 11, 21))), "2026-12-21");
    assert.equal(types.dayKey(types.weekStart(new Date(2026, 11, 23))), "2026-12-21");
    assert.equal(types.dayKey(types.weekStart(new Date(2026, 11, 27))), "2026-12-21");
  });

  it("shortDate formats dates with optional year and handles null", () => {
    assert.equal(types.shortDate(null), "No date set");
    assert.equal(types.shortDate("2026-12-22"), "Dec 22");
    assert.equal(types.shortDate("2026-12-22", true), "Dec 22, 2026");
  });

  it("timeLabel formats 24-hour HH:MM strings as 12-hour labels", () => {
    assert.equal(types.timeLabel("00:00"), "12:00 AM");
    assert.equal(types.timeLabel("09:05"), "9:05 AM");
    assert.equal(types.timeLabel("12:00"), "12:00 PM");
    assert.equal(types.timeLabel("15:30"), "3:30 PM");
    assert.equal(types.timeLabel("23:59"), "11:59 PM");
  });

  it("ago formats relative elapsed times", () => {
    const now = Date.now();
    assert.equal(types.ago(new Date(now - 10_000).toISOString()), "Just now");
    assert.equal(types.ago(new Date(now + 60_000).toISOString()), "Just now");
    assert.equal(types.ago(new Date(now - 5 * 60_000).toISOString()), "5m ago");
    assert.equal(types.ago(new Date(now - 3 * 3600_000).toISOString()), "3h ago");
    assert.equal(types.ago(new Date(now - 2 * 86_400_000).toISOString()), "2d ago");
  });
});

describe("src/lib/releases.ts", () => {
  it("reports truthful availability for web, android, windows, and macos", () => {
    const byPlatform = new Map(
      releases.PLATFORM_RELEASES.map((entry) => [entry.platform, entry]),
    );

    assert.deepEqual(
      [...byPlatform.keys()].sort(),
      ["android", "macos", "web", "windows"],
    );

    for (const live of ["web", "android"] as const) {
      const entry = byPlatform.get(live);
      assert.ok(entry, `missing ${live} release entry`);
      assert.equal(entry.status, "Install in browser");
      assert.equal(entry.version, releases.APP_VERSION);
      assert.equal(entry.downloadUrl, "/app");
    }

    const windows = byPlatform.get("windows");
    assert.ok(windows, "missing windows release entry");
    assert.equal(windows.status, "Available");
    assert.equal(windows.version, releases.APP_VERSION);
    assert.match(windows.sha256 || "", /^[0-9a-f]{64}$/);
    assert.ok(windows.fileSize);
    assert.equal(windows.downloadUrl, null);

    const macos = byPlatform.get("macos");
    assert.ok(macos, "missing macos release entry");
    assert.equal(macos.status, "Coming soon");
    assert.equal(macos.downloadUrl, null);
    assert.equal(macos.sha256, null);
    assert.equal(macos.fileSize, null);
    assert.equal(macos.version, null);
    assert.equal(macos.releaseDate, null);
  });
});

describe("PWA manifest icons & service worker security rules", () => {
  it("every /icons/*.png referenced in src/app/manifest.ts exists and is a non-empty PNG", () => {
    const m = manifestMod.default();
    const iconPaths = new Set<string>();

    for (const icon of m.icons ?? []) {
      if (icon.src.startsWith("/icons/") && icon.src.endsWith(".png")) {
        iconPaths.add(icon.src);
      }
    }
    for (const shortcut of m.shortcuts ?? []) {
      for (const icon of shortcut.icons ?? []) {
        if (icon.src.startsWith("/icons/") && icon.src.endsWith(".png")) {
          iconPaths.add(icon.src);
        }
      }
    }

    assert.ok(iconPaths.size > 0, "expected manifest to reference at least one /icons/*.png");

    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const rel of iconPaths) {
      const abs = path.join(rootDir, "public", rel.replace(/^\/+/, ""));
      assert.ok(existsSync(abs), `missing icon file: ${abs}`);
      const size = statSync(abs).size;
      assert.ok(size > 0, `icon file is empty: ${abs}`);
      const header = readFileSync(abs).subarray(0, 8);
      assert.ok(header.equals(pngMagic), `icon file is not a valid PNG: ${abs}`);
    }
  });

  it("public/sw.js does not cache /api/, /auth/, or /admin", () => {
    const swPath = path.join(rootDir, "public", "sw.js");
    assert.ok(existsSync(swPath), "missing public/sw.js");
    const sw = readFileSync(swPath, "utf8");

    assert.match(sw, /request\.method\s*!==\s*["']GET["']/);
    assert.match(sw, /url\.pathname\.startsWith\(\s*["']\/api\/["']\s*\)/);
    assert.match(sw, /url\.pathname\.startsWith\(\s*["']\/auth\/["']\s*\)/);
    assert.match(sw, /url\.pathname\.startsWith\(\s*["']\/admin["']\s*\)/);

    const precacheMatch = sw.match(/const\s+PRECACHE\s*=\s*\[([\s\S]*?)\]/);
    assert.ok(precacheMatch, "expected PRECACHE array in public/sw.js");
    const precacheBody = precacheMatch[1];
    assert.doesNotMatch(precacheBody, /\/api\//);
    assert.doesNotMatch(precacheBody, /\/auth\//);
    assert.doesNotMatch(precacheBody, /\/admin/);
  });
});
