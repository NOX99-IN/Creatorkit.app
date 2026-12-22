"use client";
import { useId, useState, type CSSProperties } from "react";
import {
  Activity as ActivityIcon,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  FilePenLine,
  FileText,
  Hash,
  Image as ImageIcon,
  Layers3,
  Lightbulb,
  Plus,
  Radio,
  Sparkles,
} from "lucide-react";
import {
  ago,
  dayKey,
  parseDay,
  shiftDay,
  shortDate,
  timeLabel,
  weekStart,
  type Activity,
  type Content,
  type Status,
} from "@/lib/types";
import { useStudio } from "./studio-context";
import {
  ContentCard,
  Empty,
  Intro,
  Platform,
  SelectBox,
  StatusTabs,
} from "./ui";

const metricDefs = [
  {
    status: "Idea",
    title: "Content ideas",
    note: "In your idea bank",
    icon: Lightbulb,
    color: "#b29af7",
    tone: "violet",
  },
  {
    status: "Scheduled",
    title: "Scheduled",
    note: "Ready to go live",
    icon: CalendarDays,
    color: "#81a7fb",
    tone: "blue",
  },
  {
    status: "Published",
    title: "Published",
    note: "Out in the world",
    icon: CircleCheck,
    color: "#6fc9ac",
    tone: "green",
  },
  {
    status: "Draft",
    title: "Drafts",
    note: "Work in progress",
    icon: FilePenLine,
    color: "#d6ac70",
    tone: "amber",
  },
] as const;
export function smoothPath(points: number[][]) {
  return points.reduce((s, p, i, a) => {
    if (!i) return `M${p[0]},${p[1]}`;
    const prev = a[i - 1],
      before = a[i - 2] || prev,
      after = a[i + 1] || p;
    return (
      s +
      ` C${prev[0] + (p[0] - before[0]) / 6},${prev[1] + (p[1] - before[1]) / 6} ${p[0] - (after[0] - prev[0]) / 6},${p[1] - (after[1] - prev[1]) / 6} ${p[0]},${p[1]}`
    );
  }, "");
}
function Sparkline({ items, color }: { items: Content[]; color: string }) {
  const gradient = useId().replace(/:/g, "");
  const timestamps = items
    .map((c) => new Date(c.createdAt).getTime())
    .sort((a, b) => a - b);
  const first = (timestamps[0] ?? 0) - 3600000,
    last = (timestamps.at(-1) ?? 7200000) + 3600000;
  const values = Array.from(
    { length: 15 },
    (_, i) =>
      timestamps.filter((t) => t <= first + ((last - first) * i) / 14).length,
  );
  const top = Math.max(...values, 1);
  const points = values.map((v, i) => [i * 8, 37 - (v / top) * 26]);
  const line = smoothPath(points);
  return (
    <svg
      viewBox="-2 0 116 45"
      className="sparkline"
      role="img"
      aria-label={`Cumulative creation history, ${items.length} items: ${values.join(", ")}`}
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".24" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L112,45 L0,45 Z`} fill={`url(#${gradient})`} />
      <path
        d={line}
        stroke={color}
        fill="none"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function ActivityRow({
  item,
  compact = false,
}: {
  item: Activity;
  compact?: boolean;
}) {
  const { data, edit, navigate } = useStudio();
  const Icon =
    item.entity === "script"
      ? FileText
      : item.entity === "asset"
        ? ImageIcon
        : item.entity === "collection"
          ? Hash
          : item.title.toLowerCase().includes("schedul")
            ? CalendarCheck2
            : item.title.toLowerCase().includes("draft")
              ? FilePenLine
              : item.title.toLowerCase().includes("idea")
                ? Lightbulb
                : item.entity === "analytics"
                  ? ActivityIcon
                  : CheckCheck;
  const tone =
    Icon === CalendarCheck2
      ? "blue"
      : Icon === FilePenLine
        ? "amber"
        : Icon === Lightbulb
          ? "violet"
          : "green";
  const sources = {
    content: data.content,
    script: data.scripts,
    collection: data.collections,
    asset: data.assets,
    analytics: data.analytics,
  };
  const available =
    item.entity === "settings" ||
    Boolean(
      item.entityId &&
        sources[item.entity]?.some((d) => d.id === item.entityId),
    );
  const open = () => {
    if (item.entity === "settings") return navigate("settings");
    if (available && item.entityId)
      edit({ entity: item.entity, id: item.entityId });
  };
  return (
    <button
      className={`activity-row ${compact ? "compact" : ""}`}
      onClick={open}
      disabled={!available}
      title={available ? `Open ${item.detail}` : "This item has been removed"}
    >
      <span className={`activity-icon tone-${tone}`}>
        <Icon size={15} />
      </span>
      <span className="activity-copy">
        <strong>{item.title}</strong>
        <span>{item.detail}</span>
      </span>
      <time>{ago(item.createdAt)}</time>
    </button>
  );
}
function WeeklySchedule() {
  const { data, edit, navigate } = useStudio();
  const [selected, setSelected] = useState(dayKey());
  const [week, setWeek] = useState(weekStart(new Date()));
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(week, i));
  const scheduled = data.content
    .filter((c) => c.publishDate === selected)
    .sort((a, b) => a.publishTime.localeCompare(b.publishTime));
  const change = (n: number) => {
    setWeek(shiftDay(week, n * 7));
    setSelected(dayKey(shiftDay(parseDay(selected), n * 7)));
  };
  return (
    <section className="panel weekly-panel">
      <div className="panel-heading">
        <h2>
          <CalendarDays size={17} />
          Weekly schedule
        </h2>
        <div className="week-control">
          <button
            className="icon-btn"
            aria-label="Previous week"
            onClick={() => change(-1)}
          >
            <ChevronLeft size={14} />
          </button>
          <span>
            {shortDate(dayKey(week))} –{" "}
            {days[6].getMonth() === week.getMonth()
              ? days[6].getDate()
              : shortDate(dayKey(days[6]))}
          </span>
          <button
            className="icon-btn"
            aria-label="Next week"
            onClick={() => change(1)}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <div className="week-days">
        {days.map((d) => {
          const key = dayKey(d),
            posts = data.content.filter((c) => c.publishDate === key);
          return (
            <button
              key={key}
              aria-label={d.toDateString()}
              aria-pressed={selected === key}
              className={`week-day ${key === selected ? "selected" : ""} ${key === dayKey() ? "today" : ""}`}
              onClick={() => setSelected(key)}
            >
              <small>
                {d.toLocaleDateString("en-US", { weekday: "short" })}
              </small>
              <strong>{d.getDate()}</strong>
              <span className="day-dots">
                {posts.slice(0, 3).map((p) => (
                  <i key={p.id} className={`dot-${p.status.toLowerCase()}`} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="schedule-list">
        {scheduled.length ? (
          scheduled.slice(0, 2).map((c) => (
            <button
              key={c.id}
              className="schedule-row"
              onClick={() => edit({ entity: "content", id: c.id })}
            >
              <span className={`schedule-line dot-${c.status.toLowerCase()}`} />
              <span className="schedule-copy">
                <strong>{c.title}</strong>
                <span>
                  <Platform name={c.platform} />
                  <i /> <Clock3 size={11} />
                  {timeLabel(c.publishTime)}
                </span>
              </span>
              <ArrowUpRight size={15} />
            </button>
          ))
        ) : (
          <button
            className="schedule-empty"
            onClick={() =>
              edit({
                entity: "content",
                initial: { status: "Scheduled", publishDate: selected },
              })
            }
          >
            <Plus size={15} />
            Schedule something for this day
          </button>
        )}
      </div>
      <button
        className="panel-footer-link"
        onClick={() => navigate("calendar")}
      >
        Open calendar <ArrowRight size={13} />
      </button>
    </section>
  );
}
export default function Dashboard() {
  const { data, navigate, edit, showActivity } = useStudio();
  const [filter, setFilter] = useState("All content");
  const [period, setPeriod] = useState("This month");
  const now = new Date();
  const cutoff =
    period === "This month"
      ? new Date(now.getFullYear(), now.getMonth(), 1)
      : period === "Last 7 days"
        ? shiftDay(now, -7)
        : new Date(0);
  const stats = data.content.filter((c) => new Date(c.createdAt) >= cutoff);
  const visible = data.content
    .filter((c) => filter === "All content" || c.status === filter)
    .slice(0, 3);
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
  return (
    <div className="page-enter">
      <Intro
        eyebrow="CREATOR DASHBOARD"
        title="Workspace overview"
        description="Your content, schedule, and creative momentum at a glance."
      >
        <SelectBox
          value={period}
          onChange={setPeriod}
          items={["This month", "Last 7 days", "All time"]}
          icon={<CalendarDays size={14} />}
          label="Dashboard reporting period"
        />
        <button
          className="btn primary"
          onClick={() => edit({ entity: "content" })}
        >
          <Plus size={16} />
          New content
        </button>
      </Intro>
      <div className="stats-grid">
        {metricDefs.map((def) => {
          const values = stats.filter((c) => c.status === def.status);
          return (
            <button
              style={{ "--metric-color": def.color } as CSSProperties}
              className={`stat-card tone-${def.tone}`}
              key={def.title}
              onClick={() =>
                setFilter(filter === def.status ? "All content" : def.status)
              }
              aria-label={`Filter ${def.title}: ${values.length}`}
            >
              <span className="stat-label">
                <span className="stat-icon">
                  <def.icon size={16} />
                </span>
                {def.title}
              </span>
              <span className="stat-value-row">
                <strong>{values.length}</strong>
                <Sparkline items={values} color={def.color} />
              </span>
              <span className="stat-note">{def.note}</span>
            </button>
          );
        })}
      </div>
      <section className="pipeline-section">
        <div className="section-header">
          <div className="section-title">
            <span className="section-symbol">
              <Layers3 size={18} />
            </span>
            <h2>Content pipeline</h2>
            <span className="tiny-badge">{data.content.length}</span>
          </div>
          <button className="text-btn" onClick={() => navigate("planner")}>
            View planner <ArrowRight size={14} />
          </button>
        </div>
        <StatusTabs value={filter} onChange={setFilter} />
        <div className="content-grid">
          {visible.map((c) => (
            <ContentCard item={c} key={c.id} />
          ))}
        </div>
        {!visible.length && (
          <Empty
            title={
              data.content.length
                ? `No ${filter.toLowerCase()} content yet`
                : "Your next great idea starts here"
            }
            text="Give an idea a title, choose a platform, and make it your next project."
            action="Create content"
            onAction={() =>
              edit({
                entity: "content",
                initial: { status: filter === "All content" ? "Idea" : filter },
              })
            }
          />
        )}
      </section>
      <div className="overview-bottom">
        <WeeklySchedule />
        <section className="panel recent-panel">
          <div className="panel-heading">
            <h2>
              <Radio size={17} />
              Recent activity
            </h2>
            <span className="live-label">
              <i />
              Live
            </span>
          </div>
          <div className="activity-list">
            {data.activities.slice(0, 3).map((a) => (
              <ActivityRow item={a} compact key={a.id} />
            ))}
            {!data.activities.length && (
              <p className="quiet-empty">
                Your saved changes will appear here.
              </p>
            )}
          </div>
          <button className="panel-footer-link" onClick={showActivity}>
            All activity <ArrowRight size={13} />
          </button>
        </section>
      </div>
      <section className="panel deadlines-panel">
        <div className="panel-heading">
          <h2>
            <Clock3 size={17} />
            Upcoming deadlines
          </h2>
          <span className="muted small">Next in your workflow</span>
        </div>
        {upcoming.length ? (
          <div className="deadline-grid">
            {upcoming.slice(0, 3).map((c) => (
              <button
                key={c.id}
                onClick={() => edit({ entity: "content", id: c.id })}
              >
                <span className="date-block">
                  <small>
                    {parseDay(c.publishDate!).toLocaleString("en-US", {
                      month: "short",
                    })}
                  </small>
                  <strong>{parseDay(c.publishDate!).getDate()}</strong>
                </span>
                <span>
                  <strong>{c.title}</strong>
                  <small>
                    <Platform name={c.platform} />
                  </small>
                </span>
                <ArrowUpRight size={14} />
              </button>
            ))}
          </div>
        ) : (
          <p className="quiet-empty">
            No upcoming deadlines. Add a publishing date to a content item to
            see it here.
          </p>
        )}
      </section>
      <div className="workspace-foot">
        <span>
          <span className="sync-dot" />
          All changes saved
        </span>
        <span>
          <Sparkles size={11} />
          Made for your creative flow
        </span>
      </div>
    </div>
  );
}
