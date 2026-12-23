"use client";
import WorkspaceSkeleton from "@/components/WorkspaceSkeleton";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  CircleCheck,
  CircleUserRound,
  Command,
  FileText,
  FolderClosed,
  Hash,
  Image as ImageIcon,
  Layers3,
  LayoutDashboard,
  Lightbulb,
  LoaderCircle,
  LogIn,
  LogOut,
  Menu,
  PanelLeft,
  PanelsTopLeft,
  Plus,
  Search,
  Settings2,
  Sparkles,
  SquarePen,
  Trash2,
  UserRoundPlus,
  X,
  Zap,
} from "lucide-react";
import {
  dayKey,
  PAGE_NAMES,
  shortDate,
  timeLabel,
  type Editor,
  type Entity,
  type Fields,
  type Page,
  type Workspace,
} from "@/lib/types";
import { api, StudioContext } from "./studio-context";
import { Avatar, Brand, Modal, Platform } from "./ui";
import Dashboard, { ActivityRow } from "./Dashboard";
import { CalendarView, Planner } from "./Planning";
import { AssetsView, HashtagsView, ScriptsView } from "./Libraries";
import AnalyticsView from "./Analytics";
import SettingsView from "./Settings";
import EditorDialog from "./Editor";
import AuthForm from "./Auth";
import WorkspaceSearch from "./Search";
const navMain = [
  { p: "overview" as const, name: "Overview", icon: LayoutDashboard },
  { p: "planner" as const, name: "Content planner", icon: PanelsTopLeft },
  { p: "calendar" as const, name: "Calendar", icon: CalendarDays },
  {
    p: "analytics" as const,
    name: "Analytics",
    icon: ChartNoAxesColumnIncreasing,
  },
];
const navLib = [
  { p: "scripts" as const, name: "Script manager", icon: FileText },
  { p: "hashtags" as const, name: "Hashtag manager", icon: Hash },
  { p: "assets" as const, name: "Media library", icon: ImageIcon },
];
type Initial = Page | "signin" | "signup";
export default function Studio({
  initialPage = "overview",
}: {
  initialPage?: Initial;
}) {
  const isAuth = initialPage === "signin" || initialPage === "signup";
  const [data, setData] = useState<Workspace | null>(null),
    [page, setPage] = useState<Page>(isAuth ? "overview" : initialPage),
    [entryAuth, setEntryAuth] = useState<"signin" | "signup" | null>(
      isAuth ? initialPage : null,
    ),
    [loading, setLoading] = useState(!isAuth),
    [loadError, setLoadError] = useState(""),
    [retry, setRetry] = useState(0);
  const [editor, setEditor] = useState<Editor | null>(null),
    [deleting, setDeleting] = useState<{
      entity: Entity;
      id: string;
      title: string;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [deleteError, setDeleteError] = useState("");
  const [mobile, setMobile] = useState(false),
    [menu, setMenu] = useState(""),
    [overlay, setOverlay] = useState<
      "search" | "activity" | "notifications" | "signin" | "signup" | null
    >(null),
    [toast, setToast] = useState<{ message: string; error: boolean } | null>(
      null,
    );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string, error = false) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, error });
    timer.current = setTimeout(() => setToast(null), 4200);
  }, []);
  useEffect(() => {
    if (isAuth) return;
    let alive = true;
    api("/api/session", { action: "bootstrap" })
      .then((r) => {
        if (!alive) return;
        if (r.signedOut) setEntryAuth("signin");
        else setData(r.workspace);
        setLoadError("");
      })
      .catch((e) => {
        if (alive) setLoadError(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [isAuth, retry]);
  useEffect(() => {
    const fn = () => {
      const s = window.location.pathname.replace(/^\/app\/?/, "").replace(/^\//, "");
      if (s === "signin" || s === "signup") setEntryAuth(s);
      else {
        setEntryAuth(null);
        setPage(s in PAGE_NAMES ? (s as Page) : "overview");
      }
      setEditor(null);
      setOverlay(null);
      setMenu("");
      setMobile(false);
    };
    window.addEventListener("popstate", fn);
    return () => window.removeEventListener("popstate", fn);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = data?.settings.theme || "dark";
  }, [data?.settings.theme]);
  useEffect(() => {
    document.title = `${entryAuth ? "Your account" : PAGE_NAMES[page]} · CreatorKit`;
  }, [page, entryAuth]);
  useEffect(() => {
    if (!menu) return;
    const click = (e: MouseEvent) => {
      if (!(e.target as Element).closest("[data-menu-root]")) setMenu("");
    };
    document.addEventListener("mousedown", click);
    return () => document.removeEventListener("mousedown", click);
  }, [menu]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!data || entryAuth) return;
      const input = (e.target as HTMLElement).closest(
        "input,textarea,select,[contenteditable]",
      );
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOverlay((o) => (o === "search" ? null : "search"));
        setMenu("");
        return;
      }
      if (e.key === "Escape") {
        setMobile(false);
        setMenu("");
      }
      if (
        !input &&
        !overlay &&
        !editor &&
        !deleting &&
        !e.ctrlKey &&
        !e.metaKey &&
        e.key.toLowerCase() === "n"
      ) {
        e.preventDefault();
        setEditor({ entity: "content", initial: { status: "Idea" } });
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [data, entryAuth, overlay, editor, deleting]);
  const activeOwner = data?.profile.id;
  useEffect(() => {
    if (!activeOwner || entryAuth) return;
    let alive = true;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/workspace", { cache: "no-store" });
        if (!alive) return;
        if (res.status === 401) {
          setData(null);
          setEntryAuth("signin");
          setEditor(null);
          setOverlay(null);
          return;
        }
        if (res.ok) {
          const result = await res.json();
          if (!alive) return;
          if (result.workspace.profile.id !== activeOwner) {
            setEditor(null);
            setDeleting(null);
            setOverlay(null);
          }
          setData(result.workspace);
        }
      } catch {
        /* Existing work remains available during transient network errors. */
      }
    };
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener("focus", refresh);
    };
  }, [activeOwner, entryAuth]);
  const navigate = (p: Page) => {
    setPage(p);
    setMobile(false);
    setMenu("");
    setOverlay(null);
    setEditor(null);
    window.history.pushState({}, "", p === "overview" ? "/app" : `/app/${p}`);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const edit = (e: Editor) => {
    setMenu("");
    setOverlay(null);
    setMobile(false);
    setEditor(e);
  };
  const remove = (entity: Entity, id: string, title: string) => {
    setDeleteError("");
    setDeleting({ entity, id, title });
  };
  const save = async (
    action: string,
    values: Fields = {},
    entity?: Entity,
    id?: string,
  ) => {
    setBusy(true);
    try {
      const r = await api("/api/workspace", { action, values, entity, id });
      setData(r.workspace);
    } finally {
      setBusy(false);
    }
  };
  const upload = async (file: File, folder = "Uploads") => {
    if (file.size > 5 * 1024 * 1024)
      throw new Error("Choose an image smaller than 5 MB.");
    const form = new FormData();
    form.set("file", file);
    form.set("folder", folder);
    const response = await fetch("/api/media", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Upload failed.");
    setData((await api("/api/workspace")).workspace);
    return result.asset.id as string;
  };
  const loggedIn = (d: Workspace) => {
    setData(d);
    setEntryAuth(null);
    setOverlay(null);
    navigate("overview");
    notify(
      d.profile.isDemo
        ? "Your private demo workspace is ready."
        : `Welcome to your studio, ${d.profile.name.split(" ")[0]}.`,
    );
  };
  const logout = async () => {
    try {
      await api("/api/session", { action: "logout" });
      setData(null);
      setMenu("");
      setOverlay(null);
      setEntryAuth("signin");
      setMobile(false);
      setToast(null);
      history.pushState({}, "", "/signin");
    } catch (e) {
      notify((e as Error).message, true);
    }
  };
  const openAuth = (type: "signin" | "signup") => {
    setMenu("");
    setMobile(false);
    setOverlay(type);
  };
  if (loading)
    return (
      <div className="loading-shell">
        <div className="loading-brand">
          <Brand />
        </div>
        <div className="loading-center">
          <WorkspaceSkeleton />
        </div>
      </div>
    );
  if (loadError)
    return (
      <div className="auth-page">
        <div className="panel load-error">
          <Brand />
          <CircleAlert size={28} />
          <h1>Let’s reconnect your studio.</h1>
          <p>{loadError}</p>
          <button
            className="btn primary"
            onClick={() => setRetry((r) => r + 1)}
          >
            Try again
          </button>
        </div>
      </div>
    );
  if (entryAuth || !data)
    return (
      <main className="auth-page">
        <div className="auth-decoration" />
        <div className="auth-card">
          <AuthForm
            key={entryAuth}
            initialMode={entryAuth || "signin"}
            standalone
            onSuccess={loggedIn}
            onDemo={async () =>
              loggedIn(
                (await api("/api/session", { action: "demo" })).workspace,
              )
            }
          />
        </div>
      </main>
    );
  const unread = data.activities.some(
    (a) =>
      !data.settings.readAt ||
      new Date(a.createdAt) > new Date(data.settings.readAt),
  );
  const accountMenu = (
    <div className="popover menu-pop account-menu">
      <div className="menu-info">
        <strong>{data.profile.name}</strong>
        <small>{data.profile.email || "Private demo workspace"}</small>
      </div>
      <button onClick={() => navigate("settings")}>
        <Settings2 />
        Profile & settings
      </button>
      {data.profile.isDemo && (
        <>
          <button onClick={() => openAuth("signup")}>
            <UserRoundPlus />
            Create an account
          </button>
          <button onClick={() => openAuth("signin")}>
            <LogIn />
            Sign in
          </button>
        </>
      )}
      <div className="menu-rule" />
      <button onClick={() => void logout()}>
        <LogOut />
        Sign out
      </button>
    </div>
  );
  const upcoming = data.content
    .filter(
      (c) =>
        c.publishDate && c.publishDate >= dayKey() && c.status !== "Published",
    )
    .sort((a, b) =>
      (a.publishDate! + a.publishTime).localeCompare(
        b.publishDate! + b.publishTime,
      ),
    );
  const nav = (items: typeof navMain | typeof navLib) =>
    items.map((n) => (
      <Link
        key={n.p}
        href={n.p === "overview" ? "/app" : `/app/${n.p}`}
        onClick={(e) => {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            navigate(n.p);
          }
        }}
        className={`nav-item ${page === n.p ? "active" : ""}`}
        aria-current={page === n.p ? "page" : undefined}
      >
        <n.icon size={17} />
        <span>{n.name}</span>
        {page === n.p && <i className="nav-active-dot" />}
      </Link>
    ));
  return (
    <StudioContext.Provider
      value={{
        data,
        page,
        navigate,
        edit,
        remove,
        notify,
        save,
        upload,
        busy,
        showActivity: () => setOverlay("activity"),
        openAuth,
        logout,
      }}
    >
      <div className="app-shell">
        {mobile && (
          <button
            className="mobile-scrim"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
        )}
        <aside className={`sidebar ${mobile ? "is-open" : ""}`}>
          <Link
            className="brand-link"
            href="/app"
            onClick={(e) => {
              e.preventDefault();
              navigate("overview");
            }}
            aria-label="CreatorKit overview"
          >
            <Brand />
          </Link>
          <div className="sidebar-main">
            <div className="workspace-switch-wrap" data-menu-root>
              <button
                className="workspace-switch"
                onClick={() => setMenu(menu === "workspace" ? "" : "workspace")}
                aria-expanded={menu === "workspace"}
              >
                <span className="workspace-icon">
                  <Layers3 size={19} />
                </span>
                <span>
                  <strong>{data.settings.workspaceName}</strong>
                  <small>
                    {data.profile.isDemo
                      ? "Demo workspace"
                      : "Personal workspace"}
                  </small>
                </span>
                <ChevronsUpDown size={13} />
              </button>
              {menu === "workspace" && (
                <div className="popover menu-pop workspace-pop">
                  <div className="menu-info">
                    <small>CURRENT WORKSPACE</small>
                    <strong>{data.settings.workspaceName}</strong>
                  </div>
                  <button onClick={() => navigate("settings")}>
                    <Settings2 />
                    Workspace settings
                  </button>
                  {data.profile.isDemo && (
                    <button onClick={() => openAuth("signup")}>
                      <Plus />
                      Create personal studio
                    </button>
                  )}
                  <button onClick={() => openAuth("signin")}>
                    <LogIn />
                    Sign in to another account
                  </button>
                </div>
              )}
            </div>
            <div className="nav-group">
              <span className="nav-label">WORKSPACE</span>
              {nav(navMain)}
            </div>
            <div className="nav-group library-nav">
              <span className="nav-label">CREATIVE LIBRARY</span>
              {nav(navLib)}
            </div>
          </div>
          <div className="sidebar-bottom">
            <button
              className="quick-capture"
              onClick={() =>
                edit({ entity: "content", initial: { status: "Idea" } })
              }
            >
              <span className="capture-lines" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="capture-kicker">
                <Zap size={12} />
                QUICK CAPTURE
              </span>
              <strong>Got a fresh idea?</strong>
              <span className="capture-action">
                Add an idea
                <ArrowUpRight size={13} />
              </span>
              <kbd>N</kbd>
            </button>
            <Link
              className={`nav-item settings-nav ${page === "settings" ? "active" : ""}`}
              href="/app/settings"
              onClick={(e) => {
                e.preventDefault();
                navigate("settings");
              }}
            >
              <Settings2 size={17} />
              Settings
            </Link>
            <div className="sidebar-profile" data-menu-root>
              <button
                className="profile-switch"
                onClick={() => setMenu(menu === "profile" ? "" : "profile")}
                aria-expanded={menu === "profile"}
              >
                <Avatar
                  name={data.profile.name}
                  src={data.profile.avatar}
                  size={34}
                />
                <span>
                  <strong>{data.profile.name}</strong>
                  <small>Creator account</small>
                </span>
                <ChevronsUpDown size={14} />
              </button>
              {menu === "profile" && accountMenu}
            </div>
          </div>
        </aside>
        <div className="workspace-main">
          <header className="topbar">
            <div className="breadcrumbs">
              <button
                className="mobile-menu icon-btn"
                onClick={() => setMobile(true)}
                aria-label="Open navigation"
              >
                <Menu size={20} />
              </button>
              <PanelLeft size={16} className="desktop-panel-icon" />
              <span className="crumb-divider" />
              <span className="workspace-crumb">Workspace</span>
              <ChevronRight size={12} />
              <strong>{PAGE_NAMES[page]}</strong>
            </div>
            <div className="topbar-actions">
              <button
                className="search-trigger"
                onClick={() => setOverlay("search")}
              >
                <Search size={14} />
                <span>Search workspace...</span>
                <kbd>⌘ K</kbd>
              </button>
              <button
                className="notification-btn icon-btn"
                aria-label="Open notifications"
                onClick={() => {
                  setOverlay("notifications");
                  if (unread)
                    void save("read").catch((e) => notify(e.message, true));
                }}
              >
                <Bell size={17} />
                {unread && <i />}
              </button>
              <span className="topbar-divider" />
              <div className="top-account" data-menu-root>
                <button
                  className="avatar-button"
                  onClick={() =>
                    setMenu(menu === "top-account" ? "" : "top-account")
                  }
                  aria-label="Open account menu"
                >
                  <Avatar
                    name={data.profile.name}
                    src={data.profile.avatar}
                    size={29}
                  />
                  <ChevronDown size={12} />
                </button>
                {menu === "top-account" && accountMenu}
              </div>
            </div>
          </header>
          <main className="page-content" id="main-content" key={page}>
            {page === "overview" ? (
              <Dashboard />
            ) : page === "planner" ? (
              <Planner />
            ) : page === "calendar" ? (
              <CalendarView />
            ) : page === "scripts" ? (
              <ScriptsView />
            ) : page === "hashtags" ? (
              <HashtagsView />
            ) : page === "assets" ? (
              <AssetsView />
            ) : page === "analytics" ? (
              <AnalyticsView />
            ) : (
              <SettingsView />
            )}
          </main>
        </div>
      </div>
      {editor && (
        <EditorDialog
          key={`${editor.entity}-${editor.id || "new"}-${JSON.stringify(editor.initial || {})}`}
          editor={editor}
          onClose={() => setEditor(null)}
        />
      )}
      {overlay === "search" && (
        <WorkspaceSearch onClose={() => setOverlay(null)} />
      )}
      {overlay === "activity" && (
        <Modal
          title="Workspace activity"
          kicker="ACTIVITY LOG"
          onClose={() => setOverlay(null)}
        >
          <div className="modal-scroll all-activities">
            {data.activities.map((a) => (
              <ActivityRow item={a} key={a.id} />
            ))}
            {!data.activities.length && (
              <p className="quiet-empty">Your first change will appear here.</p>
            )}
          </div>
        </Modal>
      )}
      {overlay === "notifications" && (
        <Modal
          title="Notifications"
          kicker="WORKSPACE UPDATES"
          onClose={() => setOverlay(null)}
        >
          <div className="modal-scroll notifications-body">
            <div className="notification-section-title">
              <CalendarDays size={16} />
              <h3>Upcoming deadlines</h3>
            </div>
            {upcoming.slice(0, 4).map((c) => (
              <button
                className="notification-item"
                key={c.id}
                onClick={() => edit({ entity: "content", id: c.id })}
              >
                <span className="library-icon tone-blue">
                  <CalendarDays size={16} />
                </span>
                <span>
                  <strong>{c.title}</strong>
                  <small>
                    {shortDate(c.publishDate)} · {timeLabel(c.publishTime)} ·{" "}
                    {c.platform}
                  </small>
                </span>
                <ChevronRight size={14} />
              </button>
            ))}
            {!upcoming.length && (
              <p className="quiet-empty">
                You’re all caught up. No upcoming deadlines.
              </p>
            )}
            <div className="notification-section-title">
              <Activity size={16} />
              <h3>Recent changes</h3>
            </div>
            {data.activities.slice(0, 5).map((a) => (
              <ActivityRow key={a.id} item={a} />
            ))}
            {!data.activities.length && (
              <p className="quiet-empty">No recent changes yet.</p>
            )}
          </div>
        </Modal>
      )}
      {(overlay === "signin" || overlay === "signup") && (
        <Modal
          title={overlay === "signin" ? "Sign in" : "Create an account"}
          onClose={() => setOverlay(null)}
        >
          <div className="modal-scroll">
            <AuthForm initialMode={overlay} onSuccess={loggedIn} />
          </div>
        </Modal>
      )}
      {deleting && (
        <Modal
          title="Delete this item?"
          kicker="CONFIRM DELETION"
          onClose={() => {
            if (!busy) setDeleting(null);
          }}
        >
          <div className="delete-confirm">
            <span className="delete-illustration">
              <Trash2 size={24} />
            </span>
            <p>
              <strong>“{deleting.title}”</strong> will be permanently removed
              from your workspace. This can’t be undone.
            </p>
            {deleteError && <div className="form-error">{deleteError}</div>}
          </div>
          <div className="modal-actions">
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>
            <button
              className="btn danger"
              disabled={busy}
              onClick={async () => {
                try {
                  await save("delete", {}, deleting.entity, deleting.id);
                  if (editor?.id === deleting.id) setEditor(null);
                  setDeleting(null);
                  notify("Item deleted from your workspace.");
                } catch (e) {
                  setDeleteError((e as Error).message);
                }
              }}
            >
              {busy ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <Trash2 size={15} />
              )}
              Delete item
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className={`toast ${toast.error ? "error" : ""}`} role="status">
          {toast.error ? <CircleAlert size={17} /> : <CircleCheck size={17} />}
          <span>{toast.message}</span>
          <button
            className="icon-btn"
            aria-label="Dismiss message"
            onClick={() => setToast(null)}
          >
            <X size={13} />
          </button>
        </div>
      )}
    </StudioContext.Provider>
  );
}
