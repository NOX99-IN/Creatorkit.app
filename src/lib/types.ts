export const PLATFORMS = [
  "YouTube",
  "Instagram",
  "TikTok",
  "LinkedIn",
  "Twitch",
  "X",
  "Other",
] as const;
export const STATUSES = ["Idea", "Draft", "Scheduled", "Published"] as const;
export type Status = (typeof STATUSES)[number];
export type Page =
  | "overview"
  | "planner"
  | "calendar"
  | "scripts"
  | "hashtags"
  | "assets"
  | "analytics"
  | "settings";
export type Entity =
  | "content"
  | "script"
  | "collection"
  | "asset"
  | "analytics";
export type Fields = Record<
  string,
  string | number | boolean | string[] | null
>;
export interface Content {
  id: string;
  title: string;
  description: string;
  platform: string;
  category: string;
  tags: string[];
  cover: string;
  createdAt: string;
  updatedAt: string;
  status: Status;
  publishDate: string | null;
  publishTime: string;
}
export interface Script {
  id: string;
  title: string;
  folder: string;
  hook: string;
  intro: string;
  body: string;
  conclusion: string;
  isTemplate: boolean;
  updatedAt: string;
  createdAt: string;
}
export interface Collection {
  id: string;
  title: string;
  category: string;
  tags: string[];
  updatedAt: string;
}
export interface Asset {
  id: string;
  name: string;
  folder: string;
  mime: string;
  size: number;
  createdAt: string;
}
export interface Metric {
  id: string;
  title: string;
  platform: string;
  date: string;
  contentId: string | null;
  views: number;
  likes: number;
  comments: number;
  followers: number;
}
export interface Activity {
  id: string;
  entity: Entity | "settings";
  title: string;
  detail: string;
  entityId: string | null;
  createdAt: string;
}
export interface Workspace {
  profile: {
    id: string;
    name: string;
    email: string | null;
    bio: string;
    avatar: string;
    isDemo: boolean;
    provider: string;
    role?: string;
    status?: string;
    plan?: string;
    planStatus?: string;
    planRenewsAt?: string | null;
  };
  settings: {
    theme: string;
    platforms: string[];
    workspaceName: string;
    readAt: string | null;
  };
  content: Content[];
  scripts: Script[];
  collections: Collection[];
  assets: Asset[];
  analytics: Metric[];
  activities: Activity[];
}
export interface Editor {
  entity: Entity;
  id?: string;
  initial?: Fields;
}
export const PAGE_NAMES: Record<Page, string> = {
  overview: "Overview",
  planner: "Content planner",
  calendar: "Calendar",
  scripts: "Script manager",
  hashtags: "Hashtag manager",
  assets: "Media library",
  analytics: "Analytics",
  settings: "Settings",
};
export const COVER_IMAGES: Record<string, string> = {
  desk: "/images/desk-studio.jpg",
  ai: "/images/ai-toolkit.jpg",
  camera: "/images/everyday-carry.jpg",
};
export const dayKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseDay = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00`);
export function shiftDay(d: Date, num: number) {
  const c = new Date(d);
  c.setDate(c.getDate() + num);
  return c;
}
export function weekStart(d: Date) {
  return shiftDay(d, -((d.getDay() + 6) % 7));
}
export const shortDate = (s: string | null, year = false) =>
  s
    ? parseDay(s).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        ...(year ? { year: "numeric" as const } : {}),
      })
    : "No date set";
export function timeLabel(s: string) {
  const [h, m] = s.split(":").map(Number);
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}
export function ago(s: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(s).getTime()) / 60000),
  );
  return minutes < 1
    ? "Just now"
    : minutes < 60
      ? `${minutes}m ago`
      : minutes < 1440
        ? `${Math.floor(minutes / 60)}h ago`
        : `${Math.floor(minutes / 1440)}d ago`;
}
