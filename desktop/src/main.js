"use strict";

const { app, BrowserWindow, Menu, dialog, ipcMain, session, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const APP_USER_MODEL_ID = "app.creatorkit.desktop";
const SESSION_PARTITION = "persist:creatorkit";
const SUPPORT_EMAIL = "biswaranjanpradhanbiswa86@gmail.com";
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;
const DEFAULT_FALLBACK_URL = "http://127.0.0.1:3000";
const MIN_WIDTH = 360;
const MIN_HEIGHT = 640;
const DEFAULT_WIDTH = 1280;
const DEFAULT_HEIGHT = 820;
const UPDATE_TIMEOUT_MS = 8000;
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);
const TRUSTED_EXTERNAL_ORIGINS = new Set([
  "https://checkout.razorpay.com",
  "https://api.razorpay.com",
]);
const ALLOWED_PERMISSIONS = new Set(["clipboard-sanitized-write"]);

const OFFLINE_PATH = path.join(__dirname, "offline.html");
const OFFLINE_FILE_URL = normalizeFileUrl(pathToFileURL(OFFLINE_PATH).href);
const ICON_PATH = path.join(__dirname, "..", "assets", "icon.ico");

/** @type {BrowserWindow | null} */
let mainWindow = null;
/** @type {string | null} */
let lastLoadError = null;
/** @type {boolean} */
let isShowingOffline = false;
/** @type {ReturnType<typeof setTimeout> | null} */
let boundsSaveTimer = null;

function normalizeFileUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "file:") return "";
    parsed.search = "";
    parsed.hash = "";
    return decodeURIComponent(parsed.href).replace(/\\/g, "/").toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Validates and normalizes a CreatorKit server URL.
 * Allows https:// for any host, or http:// strictly for loopback hosts.
 * Rejects embedded credentials, non-http(s) schemes, and invalid URLs.
 */
function validateServerUrl(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password) return null;
  if (!parsed.hostname) return null;

  const hostname = parsed.hostname.toLowerCase();
  const isHttps = parsed.protocol === "https:";
  const isLoopbackHttp = parsed.protocol === "http:" && LOOPBACK_HOSTS.has(hostname);

  if (!isHttps && !isLoopbackHttp) return null;

  parsed.search = "";
  parsed.hash = "";
  const cleanPath = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "");
  return `${parsed.origin}${cleanPath}`;
}

function getDefaultServerUrl() {
  const fromEnv = validateServerUrl(process.env.CREATORKIT_APP_URL);
  return fromEnv || DEFAULT_FALLBACK_URL;
}

function getConfigPath() {
  return path.join(app.getPath("userData"), "config.json");
}

function sanitizeBounds(raw) {
  if (!raw || typeof raw !== "object") return null;
  const { x, y, width, height } = raw;
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  const safeWidth = Math.max(MIN_WIDTH, Math.min(3840, Math.round(width)));
  const safeHeight = Math.max(MIN_HEIGHT, Math.min(2160, Math.round(height)));
  const result = { width: safeWidth, height: safeHeight };
  if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 10000 && Math.abs(y) < 10000) {
    result.x = Math.round(x);
    result.y = Math.round(y);
  }
  return result;
}

function readConfig() {
  const defaults = {
    serverUrl: getDefaultServerUrl(),
    bounds: { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT },
  };
  try {
    const raw = fs.readFileSync(getConfigPath(), "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    const validUrl = validateServerUrl(parsed.serverUrl);
    const validBounds = sanitizeBounds(parsed.bounds);
    return {
      serverUrl: validUrl || defaults.serverUrl,
      bounds: validBounds || defaults.bounds,
    };
  } catch {
    return defaults;
  }
}

function writeConfig(nextConfig) {
  const configPath = getConfigPath();
  const dir = path.dirname(configPath);
  fs.mkdirSync(dir, { recursive: true });

  const safePayload = JSON.stringify(
    {
      serverUrl: validateServerUrl(nextConfig.serverUrl) || getDefaultServerUrl(),
      bounds: sanitizeBounds(nextConfig.bounds) || { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT },
    },
    null,
    2,
  );

  const tmpPath = `${configPath}.tmp`;
  try {
    fs.writeFileSync(tmpPath, safePayload, "utf8");
    fs.renameSync(tmpPath, configPath);
  } catch {
    fs.writeFileSync(configPath, safePayload, "utf8");
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup failure for temporary file.
    }
  }
}

/** @type {{ serverUrl: string, bounds: { width: number, height: number, x?: number, y?: number } }} */
let appConfig = {
  serverUrl: DEFAULT_FALLBACK_URL,
  bounds: { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT },
};

function getConfiguredOrigin() {
  try {
    return new URL(appConfig.serverUrl).origin;
  } catch {
    return new URL(DEFAULT_FALLBACK_URL).origin;
  }
}

function isSupabaseHost(parsed) {
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  return host.endsWith(".supabase.co") && host.length > ".supabase.co".length;
}

function isTrustedOrigin(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (parsed.origin === getConfiguredOrigin()) return true;
    if (TRUSTED_EXTERNAL_ORIGINS.has(parsed.origin)) return true;
    if (isSupabaseHost(parsed)) return true;
    return false;
  } catch {
    return false;
  }
}

function isOfflinePageUrl(rawUrl) {
  return normalizeFileUrl(rawUrl) === OFFLINE_FILE_URL;
}

function isAllowedExternalUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function isOfflineIpcSender(event) {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (event.sender !== mainWindow.webContents) return false;
  const frame = event.senderFrame;
  if (!frame || frame !== mainWindow.webContents.mainFrame) return false;
  return isOfflinePageUrl(frame.url || "");
}

function isAuthorizedIpcSender(event) {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (event.sender !== mainWindow.webContents) return false;
  const frame = event.senderFrame;
  if (!frame || frame !== mainWindow.webContents.mainFrame) return false;

  const frameUrl = frame.url || "";
  if (isOfflinePageUrl(frameUrl)) return true;
  try {
    const parsed = new URL(frameUrl);
    return parsed.origin === getConfiguredOrigin();
  } catch {
    return false;
  }
}

function parseSemver(version) {
  if (typeof version !== "string") return null;
  const match = version.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] || null,
  };
}

/**
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal (or null on invalid input).
 */
function compareSemver(aStr, bStr) {
  const a = parseSemver(aStr);
  const b = parseSemver(bStr);
  if (!a || !b) return null;
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (a.prerelease && !b.prerelease) return -1;
  if (!a.prerelease && b.prerelease) return 1;
  if (a.prerelease && b.prerelease) {
    return a.prerelease.localeCompare(b.prerelease);
  }
  return 0;
}

async function checkForUpdates(showDialogWhenCurrent = false) {
  const origin = getConfiguredOrigin();
  const currentVersion = app.getVersion();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPDATE_TIMEOUT_MS);

  try {
    const response = await fetch(`${origin}/api/version`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    const latestVersion = typeof data?.version === "string" ? data.version.trim() : "";
    const cmp = compareSemver(latestVersion, currentVersion);
    if (cmp === null) {
      throw new Error("Server returned an invalid version string.");
    }

    const rawDownloadPath =
      typeof data?.downloadPage === "string" &&
      data.downloadPage.startsWith("/") &&
      !data.downloadPage.startsWith("//")
        ? data.downloadPage
        : "/download";
    const downloadUrl = `${origin}${rawDownloadPath}`;
    const updateAvailable = cmp > 0;

    if (updateAvailable && mainWindow && !mainWindow.isDestroyed()) {
      const choice = await dialog.showMessageBox(mainWindow, {
        type: "info",
        title: "Update Available",
        message: `CreatorKit ${latestVersion} is available`,
        detail: `You are currently running version ${currentVersion}. Open the Download Centre in your browser to review release notes and download the latest installer?`,
        buttons: ["Open Download Centre", "Later"],
        defaultId: 0,
        cancelId: 1,
      });
      if (choice.response === 0 && isAllowedExternalUrl(downloadUrl)) {
        await shell.openExternal(downloadUrl);
      }
    } else if (showDialogWhenCurrent && mainWindow && !mainWindow.isDestroyed()) {
      await dialog.showMessageBox(mainWindow, {
        type: "info",
        title: "CreatorKit Updates",
        message: "You are up to date",
        detail: `CreatorKit ${currentVersion} matches the latest version reported by ${origin}.`,
        buttons: ["OK"],
      });
    }

    return {
      ok: true,
      currentVersion,
      latestVersion,
      updateAvailable,
      downloadUrl,
    };
  } catch (err) {
    const message =
      err && err.name === "AbortError"
        ? "Timed out while contacting the CreatorKit server."
        : `Could not reach ${origin}/api/version (${err instanceof Error ? err.message : "network error"}).`;

    if (showDialogWhenCurrent && mainWindow && !mainWindow.isDestroyed()) {
      await dialog.showMessageBox(mainWindow, {
        type: "warning",
        title: "Update Check Failed",
        message: "Unable to check for updates",
        detail: message,
        buttons: ["OK"],
      });
    }

    return {
      ok: false,
      currentVersion,
      latestVersion: null,
      updateAvailable: false,
      error: message,
    };
  } finally {
    clearTimeout(timer);
  }
}

function loadAppUrl() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  isShowingOffline = false;
  mainWindow.loadURL(appConfig.serverUrl).catch((err) => {
    lastLoadError = err instanceof Error ? err.message : "Connection failed";
    showOfflinePage();
  });
}

function showOfflinePage() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  isShowingOffline = true;
  mainWindow.loadFile(OFFLINE_PATH).catch(() => {
    // If local offline page somehow fails to load, avoid unhandled rejection loops.
  });
}

function openExternalSafely(rawUrl) {
  if (isAllowedExternalUrl(rawUrl)) {
    shell.openExternal(rawUrl).catch(() => {});
  }
}

async function promptChangeServerUrl() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (isShowingOffline) {
    mainWindow.webContents.focus();
    return;
  }
  const choice = await dialog.showMessageBox(mainWindow, {
    type: "question",
    title: "Change Server URL",
    message: "Switch CreatorKit server URL?",
    detail: `Current server:\n${appConfig.serverUrl}\n\nOpen the offline connection screen to enter a new HTTPS (or localhost) server URL?`,
    buttons: ["Configure URL", "Cancel"],
    defaultId: 0,
    cancelId: 1,
  });
  if (choice.response === 0) {
    lastLoadError = null;
    showOfflinePage();
  }
}

async function clearAppSession() {
  const ses = session.fromPartition(SESSION_PARTITION);
  // Best-effort server-side session revocation before clearing local partition storage.
  try {
    const logoutUrl = new URL("/api/session", appConfig.serverUrl).toString();
    await ses.fetch(logoutUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Offline or server unreachable; still proceed with local session cleanup.
  }
  await ses.clearStorageData({
    storages: ["cookies", "localstorage", "indexdb", "serviceworkers", "cachestorage"],
  });
  await ses.clearCache();
  lastLoadError = null;
  loadAppUrl();
}

function buildAppMenu() {
  const template = [
    {
      label: "File",
      submenu: [
        {
          label: "Reload",
          accelerator: "CmdOrCtrl+R",
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            if (isShowingOffline) {
              loadAppUrl();
            } else {
              mainWindow.webContents.reload();
            }
          },
        },
        {
          label: "Change Server URL",
          click: () => {
            promptChangeServerUrl().catch(() => {});
          },
        },
        {
          label: "Clear Session / Log Out",
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            dialog
              .showMessageBox(mainWindow, {
                type: "warning",
                title: "Clear Session",
                message: "Clear saved login session and cache?",
                detail: "You will be signed out of CreatorKit on this device and returned to the sign-in screen.",
                buttons: ["Clear Session", "Cancel"],
                defaultId: 1,
                cancelId: 1,
              })
              .then((res) => {
                if (res.response === 0) {
                  clearAppSession().catch(() => {});
                }
              })
              .catch(() => {});
          },
        },
        { type: "separator" },
        {
          label: "Exit",
          accelerator: "Alt+F4",
          click: () => app.quit(),
        },
      ],
    },
    {
      label: "View",
      submenu: [
        { role: "resetZoom", label: "Actual Size" },
        { role: "zoomIn", label: "Zoom In" },
        { role: "zoomOut", label: "Zoom Out" },
        { type: "separator" },
        { role: "togglefullscreen", label: "Toggle Fullscreen" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "Check for Updates",
          click: () => {
            checkForUpdates(true).catch(() => {});
          },
        },
        {
          label: "Open Download Centre",
          click: () => {
            openExternalSafely(`${getConfiguredOrigin()}/download`);
          },
        },
        {
          label: "Contact Support",
          click: () => {
            shell.openExternal(SUPPORT_MAILTO).catch(() => {});
          },
        },
        { type: "separator" },
        {
          label: "About CreatorKit",
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            dialog
              .showMessageBox(mainWindow, {
                type: "info",
                title: "About CreatorKit",
                message: `CreatorKit Desktop ${app.getVersion()}`,
                detail: [
                  "CreatorKit Desktop for Windows",
                  `Server: ${appConfig.serverUrl}`,
                  `Electron: ${process.versions.electron}`,
                  `Chromium: ${process.versions.chrome}`,
                  `Support: ${SUPPORT_EMAIL}`,
                ].join("\n"),
                buttons: ["OK"],
              })
              .catch(() => {});
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function configureSession() {
  const ses = session.fromPartition(SESSION_PARTITION);

  ses.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    if (!ALLOWED_PERMISSIONS.has(permission)) return false;
    try {
      return new URL(requestingOrigin).origin === getConfiguredOrigin();
    } catch {
      return false;
    }
  });

  ses.setPermissionRequestHandler((_webContents, permission, callback, details) => {
    if (!ALLOWED_PERMISSIONS.has(permission)) {
      callback(false);
      return;
    }
    const reqUrl = details?.requestingUrl || "";
    try {
      callback(new URL(reqUrl).origin === getConfiguredOrigin());
    } catch {
      callback(false);
    }
  });

  ses.on("will-download", (_event, item) => {
    item.once("done", (_doneEvent, state) => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const fileName = path.basename(item.getSavePath() || item.getFilename() || "file");
      if (state === "completed") {
        dialog
          .showMessageBox(mainWindow, {
            type: "info",
            title: "Download Complete",
            message: `Saved ${fileName}`,
            detail: "The file was saved safely and was not opened automatically.",
            buttons: ["OK"],
          })
          .catch(() => {});
      } else if (state === "interrupted") {
        dialog
          .showMessageBox(mainWindow, {
            type: "warning",
            title: "Download Interrupted",
            message: `Could not finish saving ${fileName}`,
            detail: "Please retry the download.",
            buttons: ["OK"],
          })
          .catch(() => {});
      }
    });
  });
}

function scheduleBoundsSave() {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isMaximized() || mainWindow.isMinimized()) {
    return;
  }
  if (boundsSaveTimer) clearTimeout(boundsSaveTimer);
  boundsSaveTimer = setTimeout(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const nextBounds = sanitizeBounds(mainWindow.getBounds());
    if (!nextBounds) return;
    appConfig.bounds = nextBounds;
    try {
      writeConfig(appConfig);
    } catch {
      // Non-fatal config write failure.
    }
  }, 400);
}

function registerIpcHandlers() {
  ipcMain.handle("desktop:get-info", (event) => {
    if (!isAuthorizedIpcSender(event)) {
      throw new Error("Unauthorized IPC sender");
    }
    return {
      name: "CreatorKit",
      version: app.getVersion(),
      platform: process.platform,
      serverUrl: appConfig.serverUrl,
      lastError: lastLoadError,
      isOffline: isShowingOffline,
      supportEmail: SUPPORT_EMAIL,
    };
  });

  ipcMain.handle("desktop:get-server-url", (event) => {
    if (!isAuthorizedIpcSender(event)) {
      throw new Error("Unauthorized IPC sender");
    }
    return appConfig.serverUrl;
  });

  ipcMain.handle("desktop:set-server-url", (event, rawUrl) => {
    if (!isOfflineIpcSender(event)) {
      throw new Error("Unauthorized IPC sender");
    }
    const valid = validateServerUrl(rawUrl);
    if (!valid) {
      return {
        ok: false,
        error: "Enter a valid https:// URL (or http://localhost / http://127.0.0.1 for local development).",
      };
    }
    appConfig.serverUrl = valid;
    lastLoadError = null;
    writeConfig(appConfig);
    return { ok: true, serverUrl: valid };
  });

  ipcMain.handle("desktop:retry", (event) => {
    if (!isOfflineIpcSender(event)) {
      throw new Error("Unauthorized IPC sender");
    }
    lastLoadError = null;
    loadAppUrl();
    return { ok: true };
  });

  ipcMain.handle("desktop:open-external", (event, rawUrl) => {
    if (!isAuthorizedIpcSender(event)) {
      throw new Error("Unauthorized IPC sender");
    }
    let allowed = false;
    try {
      const parsed = new URL(String(rawUrl || ""));
      const isLoopback =
        parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname === "::1";
      allowed =
        parsed.protocol === "https:" ||
        (parsed.protocol === "http:" && isLoopback);
    } catch {
      allowed = false;
    }
    if (!allowed) {
      return { ok: false, error: "Only https:// URLs (or localhost http://) can be opened externally." };
    }
    openExternalSafely(rawUrl);
    return { ok: true };
  });

  ipcMain.handle("desktop:check-updates", async (event) => {
    if (!isAuthorizedIpcSender(event)) {
      throw new Error("Unauthorized IPC sender");
    }
    return checkForUpdates(false);
  });

  ipcMain.handle("desktop:clear-session", async (event) => {
    if (!isOfflineIpcSender(event)) {
      throw new Error("Unauthorized IPC sender");
    }
    await clearAppSession();
    return { ok: true };
  });
}

function attachNavigationGuards(contents) {
  contents.setWindowOpenHandler(({ url }) => {
    if (isTrustedOrigin(url)) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          backgroundColor: "#0c0d15",
          autoHideMenuBar: true,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            webSecurity: true,
            allowRunningInsecureContent: false,
            devTools: !app.isPackaged,
            partition: SESSION_PARTITION,
            preload: undefined,
          },
        },
      };
    }
    if (isAllowedExternalUrl(url)) {
      openExternalSafely(url);
    }
    return { action: "deny" };
  });

  contents.on("will-navigate", (event, targetUrl) => {
    if (isOfflinePageUrl(targetUrl)) return;
    if (isTrustedOrigin(targetUrl)) return;
    event.preventDefault();
    if (targetUrl === SUPPORT_MAILTO || isAllowedExternalUrl(targetUrl)) {
      shell.openExternal(targetUrl).catch(() => {});
    }
  });
}

function createMainWindow() {
  const winBounds = appConfig.bounds || { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT };

  mainWindow = new BrowserWindow({
    width: winBounds.width,
    height: winBounds.height,
    ...(typeof winBounds.x === "number" && typeof winBounds.y === "number"
      ? { x: winBounds.x, y: winBounds.y }
      : {}),
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    backgroundColor: "#0c0d15",
    title: "CreatorKit",
    icon: ICON_PATH,
    show: false,
    autoHideMenuBar: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      devTools: !app.isPackaged,
      partition: SESSION_PARTITION,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  mainWindow.once("ready-to-show", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  mainWindow.on("resize", scheduleBoundsSave);
  mainWindow.on("move", scheduleBoundsSave);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame) return;
    // Ignore aborted navigations (e.g. redirects, manual reload).
    if (errorCode === -3) return;
    if (isOfflinePageUrl(validatedURL)) return;
    lastLoadError = errorDescription || `Error ${errorCode}`;
    showOfflinePage();
  });

  mainWindow.webContents.on("page-title-updated", (_event, title) => {
    if (!title && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setTitle("CreatorKit");
    }
  });

  loadAppUrl();
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.setAppUserModelId(APP_USER_MODEL_ID);

  app.on("second-instance", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on("web-contents-created", (_event, contents) => {
    contents.on("will-attach-webview", (event) => {
      event.preventDefault();
    });
    attachNavigationGuards(contents);
  });

  app.whenReady().then(() => {
    appConfig = readConfig();
    configureSession();
    registerIpcHandlers();
    buildAppMenu();
    createMainWindow();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
}
