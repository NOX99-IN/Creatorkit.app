export type PlatformKey = "web" | "android" | "windows" | "macos";

export type PlatformStatus = "Install in browser" | "Available" | "Coming soon";

export interface ReleaseEntry {
  platform: PlatformKey;
  name: string;
  tagline: string;
  status: PlatformStatus;
  version: string | null;
  releaseDate: string | null;
  fileType: string;
  fileSize: string | null;
  supportedOs: string;
  sha256: string | null;
  downloadUrl: string | null;
  notes: string[];
  installSteps: string[];
}

export const APP_VERSION = "1.0.0";

/**
 * Single source of truth for platform availability on /download.
 * Only populate downloadUrl, sha256, and fileSize once a verified release
 * artifact is actually built, tested, and hosted.
 */
export const PLATFORM_RELEASES: ReleaseEntry[] = [
  {
    platform: "web",
    name: "Web App",
    tagline: "Works in any modern browser — desktop or mobile.",
    status: "Install in browser",
    version: APP_VERSION,
    releaseDate: "2026-12-22",
    fileType: "Progressive Web App (PWA)",
    fileSize: "Instant launch",
    supportedOs: "Chrome, Edge, Safari, Firefox (latest 2 versions)",
    sha256: null,
    downloadUrl: "/app",
    notes: [
      "Full workspace: Planner, Calendar, Scripts, Hashtags, Private Media, and Manual Performance Tracker.",
      "Offline fallback screen included. Private API data and images are never cached.",
    ],
    installSteps: [
      "Open CreatorKit in Chrome, Edge, or Safari.",
      "Use the in-app Install button or your browser’s “Install app / Add to Home Screen” menu.",
      "Launch CreatorKit from your desktop or home screen in its own standalone window.",
    ],
  },
  {
    platform: "android",
    name: "Android",
    tagline: "Install directly via Chrome as a standalone app.",
    status: "Install in browser",
    version: APP_VERSION,
    releaseDate: "2026-12-22",
    fileType: "PWA (Play Store TWA planned)",
    fileSize: "Lightweight web install",
    supportedOs: "Android 10+ with Google Chrome",
    sha256: null,
    downloadUrl: "/app",
    notes: [
      "No APK sideloading needed — installs safely from the official CreatorKit domain.",
      "Google Play Store listing (Trusted Web Activity) is planned after initial creator feedback.",
    ],
    installSteps: [
      "Visit CreatorKit in Google Chrome on Android.",
      "Tap the Install button below, or open Chrome’s menu (⋮) → “Install app”.",
      "CreatorKit appears on your home screen and opens without browser bars.",
    ],
  },
  {
    platform: "windows",
    name: "Windows Desktop",
    tagline: "Hardened Electron desktop app for Windows 10/11 (64-bit).",
    status: "Available",
    version: APP_VERSION,
    releaseDate: "2026-12-22",
    fileType: ".exe NSIS installer (Electron, x64, unsigned)",
    fileSize: "115.95 MB (121,578,750 bytes)",
    supportedOs: "Windows 10 / 11 (64-bit)",
    sha256: "438cd66527ab33db76650a2f26860391f93f4019dd321b0bacf0043e9b7190c2",
    downloadUrl: "https://github.com/NOX99-IN/Creatorkit.app/releases/download/v1.0.0/CreatorKit-Setup.exe",
    notes: [
      "The Windows installer is available from the official GitHub release.",
      "Security warning: this build is NOT Authenticode code-signed, so Windows Defender SmartScreen will show “Windows protected your PC” until a signing certificate is configured.",
      "Hardened Electron shell with contextIsolation, sandbox, webSecurity, single-instance lock, persistent isolated session, native menu, offline recovery, and /api/version update checks.",
      "See docs/WINDOWS_DESKTOP.md for the full security report, compatibility status, and Authenticode signing steps.",
    ],
    installSteps: [
      "Verify the SHA-256 checksum of CreatorKit-Setup.exe using PowerShell: Get-FileHash .\\CreatorKit-Setup.exe -Algorithm SHA256",
      "Run CreatorKit-Setup.exe. On the SmartScreen prompt for this unsigned build, click “More info” → “Run anyway” only after confirming the checksum matches.",
      "Complete the per-user NSIS setup wizard (no Administrator rights required) and launch CreatorKit from the Start Menu or Desktop shortcut.",
    ],
  },
  {
    platform: "macos",
    name: "macOS Desktop",
    tagline: "Native desktop wrapper built with Tauri.",
    status: "Coming soon",
    version: null,
    releaseDate: null,
    fileType: ".dmg app bundle (Tauri)",
    fileSize: null,
    supportedOs: "macOS 12 Monterey or newer (Apple Silicon & Intel)",
    sha256: null,
    downloadUrl: null,
    notes: [
      "macOS packaging requires a macOS build environment with Apple Developer signing and notarization.",
      "Until the notarized .dmg is published, use CreatorKit in Safari (Add to Dock) or Chrome.",
    ],
    installSteps: [
      "Open CreatorKit in Safari or Chrome on macOS.",
      "In Safari: File → “Add to Dock”. In Chrome: menu → “Cast, save, and share” → “Install CreatorKit”.",
    ],
  },
];
