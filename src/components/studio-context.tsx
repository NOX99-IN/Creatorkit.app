"use client";
import { createContext, useContext } from "react";
import type { Workspace, Page, Editor, Fields, Entity } from "@/lib/types";
export async function api(url: string, body?: unknown) {
  const response = await fetch(
    url,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "The request failed. Please try again.");
  return result;
}
export interface StudioApi {
  data: Workspace;
  page: Page;
  navigate: (p: Page) => void;
  edit: (e: Editor) => void;
  remove: (entity: Entity, id: string, title: string) => void;
  notify: (message: string, error?: boolean) => void;
  save: (
    action: string,
    values?: Fields,
    entity?: Entity,
    id?: string,
  ) => Promise<void>;
  upload: (file: File, folder?: string) => Promise<string>;
  busy: boolean;
  showActivity: () => void;
  openAuth: (mode: "signin" | "signup") => void;
  logout: () => Promise<void>;
}
export const StudioContext = createContext<StudioApi | null>(null);
export function useStudio() {
  const studio = useContext(StudioContext);
  if (!studio) throw new Error("Workspace unavailable");
  return studio;
}
