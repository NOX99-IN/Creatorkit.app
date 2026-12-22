# CreatorKit Desktop for Windows (`1.0.0`)

CreatorKit Desktop for Windows is a hardened **Electron + electron-builder (NSIS)** desktop shell that runs the CreatorKit web workspace in its own dedicated window with a persistent isolated session, native menus, update checking, and offline recovery.

> **Important Notice — Unsigned Build:** The locally built `CreatorKit-Setup.exe` installer is **not Authenticode code-signed** (no Windows code-signing certificate is configured in this environment). Windows Defender SmartScreen will display an unrecognized-app warning on first launch until the binary is signed with a trusted Windows Authenticode certificate.

---

## Verified Local Build Artifacts

| Artifact | Size | PE Header | SHA-256 Checksum |
| --- | --- | --- | --- |
| `dist/CreatorKit-Setup.exe` (NSIS x64 installer) | `121,578,750` bytes (`115.95 MB`) | `MZ` (`4d 5a`) | `438cd66527ab33db76650a2f26860391f93f4019dd321b0bacf0043e9b7190c2` |
| `dist/win-unpacked/CreatorKit.exe` (unpacked binary) | `250,922,496` bytes (`239.30 MB`) | `MZ` (`4d 5a`) | `3d0d392690365f60ad9ff06493eb2c1a6f296bf2864369a13d10d7cf965d5f6c` |
| `dist/CreatorKit-Setup.exe.blockmap` | `128,214` bytes | — | Differential update metadata |
| `dist/win-unpacked/resources/app.asar` | `67,223` bytes | — | Packaged Electron source & assets |

Built on `2026-12-22` with `electron: ^45.8.2` and `electron-builder: ^26.18.0` (`CSC_IDENTITY_AUTO_DISCOVERY=false`). No public HTTPS download URL is published yet; `dist/CreatorKit-Setup.exe` is ready to be signed (recommended) and uploaded to GitHub Releases or an HTTPS CDN.

---

## Installation Instructions

### 1. Verify File Integrity (SHA-256)

Before running `CreatorKit-Setup.exe`, verify its SHA-256 checksum in PowerShell:

```powershell
Get-FileHash .\CreatorKit-Setup.exe -Algorithm SHA256
```

Confirm the output matches:

```text
438CD66527AB33DB76650A2F26860391F93F4019DD321B0BACF0043E9B7190C2
```

Alternatively, from the repository root:

```powershell
node scripts/compute-checksum.mjs dist/CreatorKit-Setup.exe
```

### 2. Run the Installer (Unsigned SmartScreen Disclosure)

1. Double-click `CreatorKit-Setup.exe`.
2. Because this build is **unsigned**, Windows Defender SmartScreen may display **"Windows protected your PC"**.
   - Only proceed if the SHA-256 checksum matched above and you obtained the file directly from the official CreatorKit build/release.
   - Click **More info** → **Run anyway**.
3. Follow the NSIS setup wizard:
   - Installs **per-user** (`perMachine: false`, `requestedExecutionLevel: asInvoker`) — no Administrator elevation required.
   - Not one-click (`oneClick: false`) — lets you choose a custom installation directory.
   - Creates Desktop and Start Menu shortcuts named **CreatorKit**.
4. Launch **CreatorKit** from the Start Menu or Desktop shortcut.

### 3. Configure Your Server URL (First Launch or Offline)

By default, the desktop app connects to `process.env.CREATORKIT_APP_URL` if set at launch, or `http://127.0.0.1:3000` for local development.

- If the configured server is unreachable, the app renders a styled offline screen (`offline.html`) instead of a blank window.
- Enter your production `https://` CreatorKit URL (or `http://localhost` / `http://127.0.0.1` for local dev) and click **Save & Connect**.
- Your server URL and last window bounds are saved atomically to `%APPDATA%\creatorkit-desktop\config.json` (Electron `app.getPath("userData")`).

---

## Desktop Features & Architecture

CreatorKit Desktop wraps the CreatorKit web application in a minimal, security-hardened Electron shell:

- **Single-instance lock:** Launching a second copy focuses the existing window instead of opening duplicate processes.
- **Persistent isolated session:** Uses Electron session partition `persist:creatorkit` so cookies, sign-in state, and workspace storage persist cleanly across restarts and remain isolated from default browser sessions.
- **Native Windows application menu:**
  - **File:** Reload (`Ctrl+R`), Change Server URL, Clear Session / Log Out (with confirmation dialog), Exit (`Alt+F4`).
  - **View:** Actual Size, Zoom In, Zoom Out, Toggle Fullscreen.
  - **Help:** Check for Updates, Open Download Centre, Contact Support (`mailto:biswaranjanpradhanbiswa86@gmail.com`), About CreatorKit.
- **Update checking:** Queries `<configured-origin>/api/version` with an 8-second timeout, compares semver against `app.getVersion()`, and prompts to open `<configured-origin>/download` in the default browser if a newer release is available.
- **Safe downloads:** `will-download` notifies the user when a file finishes saving or is interrupted, without automatically opening or executing downloaded files.
- **Offline fallback:** Network failures (`did-fail-load`, excluding aborted navigations `-3`) load the bundled local `desktop/src/offline.html` with Retry, Check for Updates, Server URL configuration, and support contact.

### Key Source Files

| File | Purpose |
| --- | --- |
| `desktop/src/main.js` | Hardened Electron main process, session/permission config, navigation guards, IPC handlers, menu, update check, config persistence |
| `desktop/src/preload.js` | Minimal frozen `window.creatorKitDesktop` bridge via `contextBridge` |
| `desktop/src/offline.html` | Strict-CSP dark navy/violet offline recovery & server URL screen |
| `desktop/scripts/generate-icons.mjs` | Generates `icon.png` (512×512) and multi-size `icon.ico` (16/24/32/48/64/128/256 px) using root `sharp` |
| `desktop/electron-builder.yml` | NSIS x64 packaging rules (`app.creatorkit.desktop`, `asInvoker`, `perMachine: false`, `deleteAppDataOnUninstall: false`) |
| `src/app/api/version/route.ts` | Public read-only `GET /api/version` endpoint (`name`, `version`, `minDesktopVersion`, `downloadPage`) |

---

## Desktop Security Report

Static security and dependency audit completed on `desktop/src/main.js`, `desktop/src/preload.js`, `desktop/src/offline.html`, `desktop/electron-builder.yml`, `desktop/package.json`, and `src/app/api/version/route.ts`.

### Verified Hardening Controls

| Control | Status | Details |
| --- | --- | --- |
| `nodeIntegration` | PASS | `false` on both `mainWindow` and popup `overrideBrowserWindowOptions` |
| `contextIsolation` | PASS | `true` on both `mainWindow` and popup windows |
| `sandbox` | PASS | `true` on both `mainWindow` and popup windows |
| `webSecurity` | PASS | `true` on both `mainWindow` and popup windows |
| `allowRunningInsecureContent` | PASS | `false` on both `mainWindow` and popup windows |
| `devTools` | PASS | `!app.isPackaged` (disabled in packaged production builds) |
| Webview blocking | PASS | Global `will-attach-webview` handler calls `event.preventDefault()` |
| Preload surface | PASS | Frozen `window.creatorKitDesktop` exposing `isDesktop`, `platform`, and 7 allowlisted wrappers; **no raw `ipcRenderer` exposed**; string inputs coerced safely |
| IPC sender validation | PASS | Every `ipcMain.handle` verifies `mainWindow` exists, `event.sender === mainWindow.webContents`, and `event.senderFrame === mainWindow.webContents.mainFrame` |
| Privileged IPC scoping | PASS (fixed during audit) | `desktop:set-server-url`, `desktop:clear-session`, and `desktop:retry` restricted strictly to `offline.html` via `isOfflineIpcSender()`; read-only/update handlers scoped to `offline.html` or configured origin via `isAuthorizedIpcSender()` |
| Navigation & popup guards | PASS | `setWindowOpenHandler` and `will-navigate` allow only trusted origins (configured origin, `checkout.razorpay.com`, `api.razorpay.com`, `*.supabase.co`) in-app; other `http(s)` links open in the default browser; `javascript:`, `file:`, `data:` are denied |
| Server URL validation | PASS | `validateServerUrl()` allows only `https://` or loopback `http://` (`127.0.0.1`, `localhost`, `[::1]`); rejects credentials, non-HTTP(S) schemes, and URLs `> 512` chars |
| Permissions | PASS | Session handlers deny all permissions except `clipboard-sanitized-write` for the configured origin |
| Secret handling | PASS | Zero hardcoded API keys, DB URLs, signing keys, or passwords in `desktop/` or `src/app/api/version/route.ts` |
| Offline page CSP | PASS | `default-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data:`; all dynamic DOM updates use `textContent` |
| Installer privileges | PASS | `requestedExecutionLevel: asInvoker`, `perMachine: false`, `deleteAppDataOnUninstall: false`, minimal `files` packaging list |
| Update endpoint safety | PASS | `GET /api/version` uses `Cache-Control: no-store` with zero DB access or secrets; client checks semver and rejects protocol-relative `//` `downloadPage` values |

### Finding Remediated During Audit

- **Medium (Fixed & Rebuilt):** Initially, `isAuthorizedIpcSender()` allowed the remote configured origin to invoke mutation handlers (`desktop:set-server-url`, `desktop:clear-session`, `desktop:retry`), even though nothing in `src/` calls `window.creatorKitDesktop`. Fixed by introducing `isOfflineIpcSender()` so only the local `offline.html` main frame can persist a new server URL, clear session data, or trigger retry.

### Low-Severity Defense-in-Depth Notes

- **`*.supabase.co` wildcard origin check:** `isSupabaseHost()` allows navigating/opening popups to any `*.supabase.co` subdomain. IPC remains blocked there because `isAuthorizedIpcSender()` checks `getConfiguredOrigin()` explicitly. Future hardening can pin the exact project Supabase host via config/env.
- **Inline script/style in `offline.html`:** Uses `'unsafe-inline'` under an otherwise locked-down `default-src 'none'; connect-src 'none'` CSP. Moving inline CSS/JS into external local assets is an optional future cleanup.
- **Remote `desktop:open-external`:** Allows the configured origin to open `http://` and `https://` links in the system browser (non-HTTP(S) schemes are denied).

### Dependency Audit Status

- **Production dependencies (`npm --prefix desktop audit --omit=dev`):** **0 vulnerabilities** (`0` critical, `0` high, `0` moderate, `0` low). `electron` and `electron-builder` are declared under `devDependencies` and no third-party npm packages are shipped as runtime app dependencies.
- **Full dev/build tree (`npm --prefix desktop audit`):** **10 transitive advisories** (`0` critical, `5` high, `5` moderate), all inside `electron-builder` packaging tooling (not executed inside the CreatorKit desktop runtime):
  - High: `tar`, `plist`, `app-builder-lib`, `@electron/osx-sign`, `@electron/universal`
  - Moderate: `electron-builder`, `dmg-builder`, `electron-builder-squirrel-windows`, `minimatch`, `semver`
  - Note: `npm audit fix` reports `electron-builder` downgrade (`25.1.0`, semver-major) for most entries; monitor upstream `electron-builder` 26.x/27.x releases and upgrade build tooling when patched versions ship.

---

## Windows Compatibility Report

### Verified Locally (This Host)

- `desktop/assets/icon.png` (512×512 PNG) and `desktop/assets/icon.ico` (7-size ICO: 16, 24, 32, 48, 64, 128, 256 px) generated cleanly via `sharp`.
- `node --check desktop/src/main.js` and `node --check desktop/src/preload.js` passed.
- `electron-builder --win nsis --x64` (`CSC_IDENTITY_AUTO_DISCOVERY=false`) succeeded with exit code `0`, producing `dist/CreatorKit-Setup.exe` (`121,578,750` bytes) and `dist/win-unpacked/CreatorKit.exe` (`250,922,496` bytes), both with valid `MZ` PE headers.
- Unpacked binary launch smoke test (`dist/win-unpacked/CreatorKit.exe` outside sandbox): launched cleanly, stayed running, rendered window title `CreatorKit — Plan, script and track your content in one calm workspace`, and was cleanly terminated.

### Untested / Pending Hardware QA

- Clean installation and uninstallation of `CreatorKit-Setup.exe` on fresh **Windows 10 (64-bit)** and **Windows 11 (64-bit)** machines (including SmartScreen prompt flow, custom install directory selection, Desktop/Start Menu shortcuts, and taskbar icon rendering).
- End-to-end upgrade-in-place preserving `userData\config.json` and `persist:creatorkit` session data.
- Razorpay checkout popup, Supabase Auth OAuth/redirect flow, and file downloads on real Windows machines connected to a live production HTTPS backend.
- ARM64 Windows devices (only `x64` NSIS target is built).
- Signed installer behavior (requires Authenticode certificate).

### Uninstallation Notes

- Uninstall via **Windows Settings → Apps → Installed apps → CreatorKit → Uninstall** (or the NSIS uninstaller in the install directory).
- Because `deleteAppDataOnUninstall: false` is set, user preferences (`%APPDATA%\creatorkit-desktop\config.json`) and session storage are **preserved** across uninstall/reinstall upgrades.
- To fully remove local session data and saved server settings after uninstalling, manually delete `%APPDATA%\creatorkit-desktop` (or use **File → Clear Session / Log Out** before uninstalling).

---

## Build Instructions

From the repository root on Windows (with Node.js and the root repo dependencies already installed so `../node_modules/sharp` is available):

```powershell
cd desktop
npm install
npm run icon
npm run build:win
```

Outputs are written to `../dist/`:

- `dist/CreatorKit-Setup.exe`
- `dist/CreatorKit-Setup.exe.blockmap`
- `dist/win-unpacked/`

To skip certificate discovery during local unsigned builds:

```powershell
$env:CSC_IDENTITY_AUTO_DISCOVERY = "false"
npm run build:win
```

To verify the built installer's size and SHA-256 checksum from the repo root:

```powershell
node scripts/compute-checksum.mjs dist/CreatorKit-Setup.exe
```

---

## Code Signing & SmartScreen Removal

To eliminate the Windows Defender SmartScreen warning and show your verified publisher name during installation:

1. Obtain a **Windows Authenticode code-signing certificate** (OV or EV certificate, or Azure Trusted Signing) issued by a trusted Certificate Authority.
2. Provide the certificate to `electron-builder` via CI secrets (never commit `.pfx`/`.p12` files or passwords to Git):
   - `WIN_CSC_LINK` — path or base64-encoded `.pfx` / `.p12` certificate file
   - `WIN_CSC_KEY_PASSWORD` — certificate password
   - (Or configure Azure Trusted Signing / hardware token EV signing in CI.)
3. Remove `CSC_IDENTITY_AUTO_DISCOVERY=false` and re-run `npm run build:win`.
4. Verify the signature with `signtool verify /pa /v dist\CreatorKit-Setup.exe`.
5. Recompute and publish the new SHA-256 checksum in `src/lib/releases.ts` and your GitHub Release notes after signing (signing modifies the binary hash).

---

## Support

For installation issues or security reports, contact `biswaranjanpradhanbiswa86@gmail.com`.
