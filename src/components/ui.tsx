"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  Ellipsis,
  FolderOpen,
  Layers3,
  Pencil,
  Plus,
  Trash2,
  X,
  SquarePlay,
  BriefcaseBusiness,
} from "lucide-react";
const Linkedin = BriefcaseBusiness,
  Twitch = SquarePlay;
function Instagram({
  size = 14,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="16" height="16" rx="5" />
      <circle cx="10" cy="10" r="3.8" />
      <circle cx="14.8" cy="5.3" r=".9" fill="currentColor" stroke="none" />
    </svg>
  );
}
import {
  COVER_IMAGES,
  shortDate,
  type Content,
  type Fields,
  type Status,
} from "@/lib/types";
import { useStudio } from "./studio-context";

export function Brand() {
  return (
    <span className="brand">
      <svg
        className="brand-mark"
        width="33"
        height="35"
        viewBox="0 0 38 40"
        fill="none"
        aria-hidden="true"
      >
        <path d="M5 2.5 32.5 18 23.4 23.2 5 12.6Z" fill="#B28AFF" />
        <path d="m5 15.4 15.7 9L5 33.6z" fill="#9260EF" />
        <path d="m32.5 21.3-27.5 16v-5.6L23.5 21l4.4 2.5z" fill="#7547CF" />
      </svg>
      <span>
        Creator<span className="brand-kit">Kit</span>
      </span>
    </span>
  );
}
export function Avatar({
  src,
  name,
  size = 34,
}: {
  src?: string;
  name: string;
  size?: number;
}) {
  return src ? (
    <img
      className="avatar"
      src={src}
      alt={`${name}’s profile`}
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className="avatar avatar-initial"
      style={{ width: size, height: size }}
    >
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")}
    </span>
  );
}
export function Platform({
  name,
  label = true,
}: {
  name: string;
  label?: boolean;
}) {
  return (
    <span className={`platform platform-${name.toLowerCase()}`}>
      {name === "YouTube" ? (
        <svg width="15" height="13" viewBox="0 0 20 15" aria-hidden="true">
          <path
            d="M19.5 3c-.3-1.5-1-2.3-2.5-2.5C14.8.1 12.4 0 10 0S5.2.1 3 .5C1.5.7.8 1.5.5 3 .1 4.5 0 6 0 7.5S.1 10.5.5 12c.3 1.5 1 2.3 2.5 2.5 2.2.4 4.6.5 7 .5s4.8-.1 7-.5c1.5-.2 2.2-1 2.5-2.5.4-1.5.5-3 .5-4.5s-.1-3-.5-4.5Z"
            fill="#F26570"
          />
          <path d="m8 4.4 5.2 3.1L8 10.6Z" fill="#30191E" />
        </svg>
      ) : name === "Instagram" ? (
        <Instagram size={14} className="instagram-icon" />
      ) : name === "TikTok" ? (
        <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
          <path
            d="M11.5 2h2.8c.4 2.4 1.9 3.8 4 4v2.8c-1.6 0-3-.5-4-1.3v6.1a5.5 5.5 0 1 1-5.5-5.5v3.1a2.5 2.5 0 1 0 2.7 2.4Z"
            fill="currentColor"
          />
        </svg>
      ) : name === "LinkedIn" ? (
        <Linkedin size={14} />
      ) : name === "Twitch" ? (
        <Twitch size={14} />
      ) : name === "X" ? (
        <X size={14} />
      ) : (
        <Layers3 size={14} />
      )}{" "}
      {label && <span>{name}</span>}
    </span>
  );
}
export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`status-badge status-${status.toLowerCase()}`}>
    <i />
    {status}
  </span>
);
export function Thumbnail({
  item,
  mini = false,
}: {
  item: Pick<Content, "cover" | "title" | "category">;
  mini?: boolean;
}) {
  const cover = item.cover,
    src =
      COVER_IMAGES[cover] ||
      (cover?.startsWith("asset:") ? `/api/media/${cover.slice(6)}` : "");
  return (
    <div
      className={`thumbnail thumb-${COVER_IMAGES[cover] ? cover : src ? "upload" : "abstract"} ${mini ? "mini" : ""}`}
    >
      {src ? (
        <img src={src} alt={item.title} draggable={false} />
      ) : (
        <div className="abstract-art">
          <i />
          <b />
          <span />
        </div>
      )}
      {!mini && COVER_IMAGES[cover] && (
        <div className="cover-type" aria-hidden="true">
          <span className="cover-kicker">
            {cover === "desk"
              ? "STUDIO SERIES  /  01"
              : cover === "ai"
                ? "THE CREATOR SERIES"
                : "FIELD NOTES  /  03"}
          </span>
          <strong>
            {cover === "desk" ? (
              <>
                Desk
                <br />
                Setup.
              </>
            ) : cover === "ai" ? (
              <>
                The AI
                <br />
                Toolkit.
              </>
            ) : (
              <>
                Everyday
                <br />
                Carry.
              </>
            )}
          </strong>
          <span className="cover-caption">
            {cover === "desk"
              ? "A SPACE TO CREATE"
              : cover === "ai"
                ? "WORK SMARTER. CREATE MORE."
                : "THE CREATOR ESSENTIALS"}
          </span>
        </div>
      )}
      {!mini && !src && (
        <span className="abstract-label">
          {item.category || "CREATOR NOTES"}
        </span>
      )}
    </div>
  );
}
export function ContentCard({ item }: { item: Content }) {
  const { edit, remove } = useStudio();
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const click = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setMenu(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", click);
      document.removeEventListener("keydown", key);
    };
  }, [menu]);
  const open = () => edit({ entity: "content", id: item.id });
  return (
    <article className="content-card">
      <button
        className="card-image-button"
        onClick={open}
        aria-label={`Open ${item.title}`}
      >
        <Thumbnail item={item} />
        <span className="image-open">
          <ArrowUpRight size={17} />
        </span>
      </button>
      <div className="card-info">
        <div className="card-status-row">
          <StatusBadge status={item.status} />
          <div className="menu-anchor" ref={ref}>
            <button
              className="icon-btn card-more"
              onClick={() => setMenu(!menu)}
              aria-label={`More options for ${item.title}`}
              aria-expanded={menu}
            >
              <Ellipsis size={17} />
            </button>
            {menu && (
              <div className="popover menu-pop">
                <button
                  onClick={() => {
                    setMenu(false);
                    open();
                  }}
                >
                  <Pencil />
                  Edit content
                </button>
                <button
                  onClick={() => {
                    setMenu(false);
                    edit({
                      entity: "content",
                      initial: {
                        ...item,
                        title: `${item.title} (copy)`,
                        status: "Idea",
                      } as unknown as Fields,
                    });
                  }}
                >
                  <Copy />
                  Duplicate
                </button>
                <button
                  className="danger-text"
                  onClick={() => {
                    setMenu(false);
                    remove("content", item.id, item.title);
                  }}
                >
                  <Trash2 />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
        <button className="card-title" onClick={open}>
          {item.title}
        </button>
        <div className="card-meta">
          <Platform name={item.platform} />
          <span className="meta-divider" />
          <span>
            <CalendarDays size={12} />
            {item.publishDate ? shortDate(item.publishDate) : "Unscheduled"}
          </span>
        </div>
      </div>
    </article>
  );
}
export function Intro({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-intro">
      <div className="intro-copy">
        <div className="eyebrow">
          <span className="eyebrow-dash" />
          {eyebrow}
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="intro-actions">{children}</div>}
    </div>
  );
}
export function Empty({
  title,
  text,
  action,
  onAction,
  icon,
}: {
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
  icon?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon || <FolderOpen size={25} />}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <button className="btn secondary" onClick={onAction}>
          <Plus size={15} />
          {action}
        </button>
      )}
    </div>
  );
}
export function SelectBox({
  value,
  onChange,
  items,
  icon,
  label,
}: {
  value: string;
  onChange: (s: string) => void;
  items: string[];
  icon?: ReactNode;
  label: string;
}) {
  return (
    <span className="select-box">
      {icon}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {items.map((i) => (
          <option key={i}>{i}</option>
        ))}
      </select>
      <ChevronDown size={13} />
    </span>
  );
}
let openDialogCount = 0;
let previousBodyOverflow = "";
export function Modal({
  title,
  kicker,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  kicker?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null),
    close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    if (openDialogCount++ === 0)
      previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timeout = setTimeout(() => {
      const field = ref.current?.querySelector<HTMLElement>(
        "[autofocus], input:not([type=hidden]), textarea, select",
      );
      (field || ref.current)?.focus();
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      const layers = document.querySelectorAll("[data-dialog]");
      if (layers[layers.length - 1] !== ref.current) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
      }
      if (e.key === "Tab") {
        const all = [
          ...(ref.current?.querySelectorAll<HTMLElement>(
            'button:not(:disabled),input:not(:disabled),textarea,select,a[href],[tabindex="0"]',
          ) || []),
        ].filter((e) => e.offsetParent !== null);
        if (!all.length) return;
        if (e.shiftKey && document.activeElement === all[0]) {
          e.preventDefault();
          all.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === all.at(-1)) {
          e.preventDefault();
          all[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timeout);
      openDialogCount = Math.max(0, openDialogCount - 1);
      if (openDialogCount === 0)
        document.body.style.overflow = previousBodyOverflow;
      document.removeEventListener("keydown", onKey);
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        data-dialog
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${wide ? "modal-wide" : ""}`}
      >
        <div className="modal-header">
          <div>
            {kicker && <span className="eyebrow">{kicker}</span>}
            <h2>{title}</h2>
          </div>
          <button
            className="icon-btn close-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function StatusTabs({
  value,
  onChange,
  count,
}: {
  value: string;
  onChange: (s: string) => void;
  count?: number;
}) {
  return (
    <div className="status-tabs" aria-label="Filter by content status">
      {["All content", "Idea", "Draft", "Scheduled", "Published"].map((s) => (
        <button
          key={s}
          aria-pressed={value === s}
          onClick={() => onChange(s)}
          className={value === s ? "selected" : ""}
        >
          {s !== "All content" && (
            <i className={`tab-dot dot-${s.toLowerCase()}`} />
          )}{" "}
          {s === "Idea" ? "Ideas" : s === "Draft" ? "Drafts" : s}
          {s === "All content" && count !== undefined && (
            <span className="count-tag">{count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
export function CheckPill({
  selected,
  children,
  onClick,
}: {
  selected: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`check-pill ${selected ? "on" : ""}`}
      aria-pressed={selected}
      onClick={onClick}
    >
      {children}
      {selected && <Check size={13} />}
    </button>
  );
}
