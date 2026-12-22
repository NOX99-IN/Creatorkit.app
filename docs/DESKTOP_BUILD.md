# Desktop Build, Signing & Release Guide (Tauri v2)

CreatorKit Desktop wraps the production web application (`https://YOUR_PRODUCTION_DOMAIN/app`) using **Tauri v2** with least-privilege defaults:

- Config: `src-tauri/tauri.conf.json` (`withGlobalTauri: false`, CSP restricted to `https:` with `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`).
- Capabilities: `src-tauri/capabilities/default.json` (`core:default` only — no broad filesystem or shell permissions).
- CI workflow: `.github/workflows/desktop-release.yml` (manual `workflow_dispatch`, builds installers and emits `SHA256SUMS-<platform>.txt`).

> **Current status:** Both Windows and macOS desktop installers are marked **Coming soon** in `src/lib/releases.ts` with `downloadUrl: null` and `sha256: null`. Do **not** publish links or checksums until a signed, verified artifact is actually built and tested.

---

## Current Blockers Before First Public Desktop Release

1. **Production HTTPS domain:** Replace `YOUR_PRODUCTION_DOMAIN` in `src-tauri/tauri.conf.json` (both `build.frontendDist` and `app.windows[0].url`).
2. **Native icon assets:** Generate `.ico` (Windows) and `.icns` (macOS) from `public/icons/icon-512.png` before shipping production bundles:
   ```bash
   npx tauri icon public/icons/icon-512.png
   ```
   and update `bundle.icon` in `src-tauri/tauri.conf.json` to include the generated files under `src-tauri/icons/`.
3. **Windows code-signing certificate:** An OV or EV Authenticode certificate (or Azure Trusted Signing) is required to prevent Windows SmartScreen warnings.
4. **macOS hardware & Apple Developer Program ($99/yr):** Building, signing, and notarizing the `.dmg` requires macOS (local Mac or GitHub Actions `macos-latest`) plus an Apple Developer ID Application certificate and notarization credentials.
5. **Artifact hosting:** Upload verified installers to a durable release host (e.g., GitHub Releases, S3/R2, or CDN) before populating `downloadUrl` in `src/lib/releases.ts`.

---

## Windows Installer Build & Signing (`.msi` / `.exe`)

### Prerequisites
- Windows 10/11 (64-bit)
- Node.js 22+
- Rust stable toolchain (`rustup` with `x86_64-pc-windows-msvc`)
- Visual Studio C++ Build Tools (Desktop development with C++ workload)
- Microsoft Edge WebView2 Runtime (preinstalled on Windows 11)

### Local Build
```powershell
npm install --no-save @tauri-apps/cli@2
npx tauri build
```

Expected outputs:
- NSIS installer: `src-tauri/target/release/bundle/nsis/CreatorKit_1.0.0_x64-setup.exe`
- WiX MSI installer: `src-tauri/target/release/bundle/msi/CreatorKit_1.0.0_x64_en-US.msi`

### Code Signing (Authenticode)
Once you have an Authenticode certificate:
1. Install the certificate in the Windows certificate store (or use a cloud HSM / Azure Trusted Signing).
2. Configure `bundle.windows.certificateThumbprint` (and `timestampUrl`, e.g. `http://timestamp.digicert.com`) in `src-tauri/tauri.conf.json`, or sign the resulting `.exe`/`.msi` with `signtool`:
   ```powershell
   signtool sign /tr http://timestamp.digicert.com /td sha256 /fd sha256 /a "path\to\CreatorKit.msi"
   signtool verify /pa "path\to\CreatorKit.msi"
   ```
3. In CI, store certificate secrets as repository secrets and uncomment the Windows signing env placeholders in `.github/workflows/desktop-release.yml`.

---

## macOS DMG Build, Signing & Notarization (`.dmg`)

### Prerequisites
- macOS 12+ (Apple Silicon or Intel) — **cannot be cross-compiled on Windows**
- Xcode Command Line Tools (`xcode-select --install`)
- Node.js 22+
- Rust stable with both targets:
  ```bash
  rustup target add aarch64-apple-darwin x86_64-apple-darwin
  ```
- Apple Developer Program membership with a **Developer ID Application** certificate

### Local Build (Universal Binary)
```bash
npm install --no-save @tauri-apps/cli@2
npx tauri build --target universal-apple-darwin
```

Expected output:
- DMG bundle: `src-tauri/target/universal-apple-darwin/release/bundle/dmg/CreatorKit_1.0.0_universal.dmg`

### Signing & Notarization Environment Variables
Tauri v2 reads these environment variables automatically during `tauri build`:

| Variable | Purpose |
| --- | --- |
| `APPLE_CERTIFICATE` | Base64-encoded `.p12` Developer ID Application certificate (for CI) |
| `APPLE_CERTIFICATE_PASSWORD` | Password for the `.p12` file |
| `APPLE_SIGNING_IDENTITY` | Identity string, e.g. `Developer ID Application: Your Name (TEAMID)` |
| `APPLE_ID` | Apple ID email for notarization |
| `APPLE_PASSWORD` | App-specific password generated at appleid.apple.com |
| `APPLE_TEAM_ID` | 10-character Apple Developer Team ID |

After building, verify Gatekeeper acceptance on a clean macOS machine:
```bash
spctl -a -vv -t open --context context:primary-signature "CreatorKit_1.0.0_universal.dmg"
```

---

## Optional: Tauri Updater Signing Key

If you later enable auto-updates via `@tauri-apps/plugin-updater`:
```bash
npx tauri signer generate -w ~/.tauri/creatorkit.key
```
Set `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` as CI secrets.

---

## Computing Checksums & Updating `/download`

Use the included helper script on every built installer:
```bash
node scripts/compute-checksum.mjs "path/to/installer.msi"
node scripts/compute-checksum.mjs --json "path/to/installer.dmg"
```

Or trigger `.github/workflows/desktop-release.yml` via GitHub Actions **Run workflow** — it produces `SHA256SUMS-windows-latest.txt` and `SHA256SUMS-macos-latest.txt` alongside the installers.

Only after installing and smoke-testing the signed binary on real hardware:
1. Upload the installer to the official release host.
2. Update `src/lib/releases.ts` with `status: "Available"`, `version`, `releaseDate`, `fileSize`, `sha256`, and the real HTTPS `downloadUrl`.
