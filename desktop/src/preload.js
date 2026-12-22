"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("creatorKitDesktop", Object.freeze({
  isDesktop: true,
  platform: process.platform,
  getInfo: () => ipcRenderer.invoke("desktop:get-info"),
  getServerUrl: () => ipcRenderer.invoke("desktop:get-server-url"),
  setServerUrl: (url) => ipcRenderer.invoke("desktop:set-server-url", typeof url === "string" ? url : ""),
  retry: () => ipcRenderer.invoke("desktop:retry"),
  openExternal: (url) => ipcRenderer.invoke("desktop:open-external", typeof url === "string" ? url : ""),
  checkUpdates: () => ipcRenderer.invoke("desktop:check-updates"),
  clearSession: () => ipcRenderer.invoke("desktop:clear-session"),
}));
