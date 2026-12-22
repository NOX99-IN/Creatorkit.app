"use client";
import { useId, useState } from "react";
import {
  Activity,
  BarChart3,
  CalendarDays,
  Eye,
  Heart,
  MessageCircle,
  Pencil,
  Plus,
  TrendingUp,
  Trash2,
  Users,
} from "lucide-react";
import {
  dayKey,
  PLATFORMS,
  shiftDay,
  shortDate,
  type Metric,
} from "@/lib/types";
import { useStudio } from "./studio-context";
import { Empty, Intro, Platform, SelectBox } from "./ui";
import { smoothPath } from "./Dashboard";
type MetricKey = "views" | "likes" | "comments" | "followers";
const defs = [
  { key: "views" as const, name: "Views", icon: Eye, tone: "violet" },
  { key: "likes" as const, name: "Likes", icon: Heart, tone: "pink" },
  {
    key: "comments" as const,
    name: "Comments",
    icon: MessageCircle,
    tone: "blue",
  },
  {
    key: "followers" as const,
    name: "New followers",
    icon: Users,
    tone: "green",
  },
];
const format = (n: number) =>
  Intl.NumberFormat("en-US", {
    notation: n > 9999 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(n);
function PerformanceChart({
  data,
  metric,
}: {
  data: Metric[];
  metric: MetricKey;
}) {
  const id = useId().replace(/:/g, ""),
    [hover, setHover] = useState<number | null>(null);
  const groups = new Map<string, number>();
  data.forEach((m) =>
    groups.set(m.date, (groups.get(m.date) || 0) + m[metric]),
  );
  const entries = [...groups.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  );
  const max = Math.max(...entries.map((e) => e[1]), 1);
  const pts = entries.map(([, v], i) => [
    entries.length === 1 ? 415 : 55 + (i / (entries.length - 1)) * 720,
    189 - (v / max) * 150,
  ]);
  const line = smoothPath(pts);
  return (
    <div className="performance-chart">
      <svg
        viewBox="0 0 810 230"
        role="img"
        aria-label={`${metric} by reporting date`}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9f7bf5" stopOpacity=".25" />
            <stop offset="100%" stopColor="#9f7bf5" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((n) => (
          <g key={n}>
            <line
              x1="55"
              x2="775"
              y1={39 + n * 37.5}
              y2={39 + n * 37.5}
              stroke="var(--border)"
              strokeDasharray="3 5"
            />
            <text
              x="42"
              y={43 + n * 37.5}
              textAnchor="end"
              fill="var(--muted)"
              fontSize="11"
            >
              {format(Math.round(max * (1 - n / 4)))}
            </text>
          </g>
        ))}
        <path
          d={`${line} L${pts.at(-1)?.[0]},190 L${pts[0]?.[0]},190 Z`}
          fill={`url(#${id})`}
        />
        <path d={line} stroke="#aa83fc" strokeWidth="2.7" fill="none" />
        {pts.map(([x, y], i) => (
          <g
            key={entries[i][0]}
            tabIndex={0}
            aria-label={`${shortDate(entries[i][0])}: ${entries[i][1]} ${metric}`}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(hover === i ? null : i)}
          >
            <circle
              cx={x}
              cy={y}
              r={hover === i ? 6 : 4}
              fill="#b89aff"
              stroke="var(--panel)"
              strokeWidth="2"
            />
            <circle cx={x} cy={y} r="18" fill="transparent" />
            {(entries.length < 10 ||
              i % Math.ceil(entries.length / 7) === 0) && (
              <text
                x={x}
                y="217"
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="11"
              >
                {shortDate(entries[i][0])}
              </text>
            )}
          </g>
        ))}
        {hover !== null && pts[hover] && (
          <g>
            <rect
              x={Math.max(2, Math.min(640, pts[hover][0] - 70))}
              y={Math.max(3, pts[hover][1] - 32)}
              width="150"
              height="25"
              rx="6"
              fill="var(--raised)"
              stroke="var(--border)"
            />
            <text
              x={Math.max(2, Math.min(640, pts[hover][0] - 70)) + 75}
              y={Math.max(3, pts[hover][1] - 32) + 17}
              textAnchor="middle"
              fill="var(--text)"
              fontSize="11"
            >
              {shortDate(entries[hover][0])} · {format(entries[hover][1])}{" "}
              {metric}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
export default function AnalyticsView() {
  const { data, edit, remove } = useStudio();
  const [period, setPeriod] = useState("Last 30 days"),
    [platform, setPlatform] = useState("All platforms"),
    [metric, setMetric] = useState<MetricKey>("views");
  const cutoff =
    period === "All time"
      ? "0000"
      : dayKey(shiftDay(new Date(), period === "Last 7 days" ? -6 : -29));
  const rows = data.analytics.filter(
    (m) =>
      m.date >= cutoff &&
      (platform === "All platforms" || m.platform === platform),
  );
  const total = (key: MetricKey) => rows.reduce((s, m) => s + m[key], 0),
    engagement = total("views")
      ? ((total("likes") + total("comments")) / total("views")) * 100
      : 0;
  return (
    <div className="page-enter">
      <Intro
        eyebrow="WORKSPACE INSIGHTS"
        title="Performance analytics"
        description="Real numbers. Clear insights. Track the impact of your content."
      >
        <button
          className="btn primary"
          onClick={() => edit({ entity: "analytics" })}
        >
          <Plus size={16} />
          Log performance
        </button>
      </Intro>
      <div className="library-toolbar">
        <span className="manual-label">
          <span className="sync-dot" />
          Manually tracked
        </span>
        <div className="toolbar-end">
          <SelectBox
            label="Analytics platform"
            items={["All platforms", ...PLATFORMS]}
            value={platform}
            onChange={setPlatform}
          />
          <SelectBox
            label="Analytics reporting period"
            items={["Last 30 days", "Last 7 days", "All time"]}
            value={period}
            onChange={setPeriod}
            icon={<CalendarDays size={14} />}
          />
        </div>
      </div>
      <div className="stats-grid analytics-stats">
        {defs.map((d) => (
          <button
            key={d.key}
            className={`stat-card tone-${d.tone} ${metric === d.key ? "metric-selected" : ""}`}
            onClick={() => setMetric(d.key)}
          >
            <span className="stat-label">
              <span className="stat-icon">
                <d.icon size={16} />
              </span>
              {d.name}
            </span>
            <span className="stat-value-row">
              <strong>{format(total(d.key))}</strong>
            </span>
            <span className="stat-note">{period}</span>
          </button>
        ))}
      </div>
      <section className="panel analytics-panel">
        <div className="panel-heading">
          <h2>
            <TrendingUp size={17} />
            {defs.find((d) => d.key === metric)?.name} over time
          </h2>
          <span className="engagement-badge">
            <Activity size={13} />
            {engagement.toFixed(1)}% engagement
          </span>
        </div>
        {rows.length ? (
          <PerformanceChart data={rows} metric={metric} />
        ) : (
          <Empty
            icon={<BarChart3 size={27} />}
            title="Your performance story starts here"
            text={
              data.analytics.length
                ? "No entries match this period and platform. Change the filters or add an entry."
                : "Add your first performance entry to see a chart of your actual views, likes, comments, and audience growth."
            }
            action="Log performance"
            onAction={() => edit({ entity: "analytics" })}
          />
        )}
      </section>
      <div className="section-header below-section">
        <div className="section-title">
          <h2>Performance log</h2>
          <span className="tiny-badge">{rows.length}</span>
        </div>
        <span className="small muted">
          Engagement = (likes + comments) ÷ views
        </span>
      </div>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Content / entry</th>
              <th>Date</th>
              <th>Views</th>
              <th>Likes</th>
              <th>Comments</th>
              <th>Followers</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td>
                  <button
                    className="metric-row-title"
                    onClick={() => edit({ entity: "analytics", id: m.id })}
                  >
                    {m.title}
                    <Platform name={m.platform} />
                  </button>
                </td>
                <td>{shortDate(m.date)}</td>
                <td>{format(m.views)}</td>
                <td>{format(m.likes)}</td>
                <td>{format(m.comments)}</td>
                <td>{format(m.followers)}</td>
                <td>
                  <div className="row-actions">
                    <button
                      className="icon-btn"
                      aria-label={`Edit ${m.title}`}
                      onClick={() => edit({ entity: "analytics", id: m.id })}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      className="icon-btn"
                      aria-label={`Delete ${m.title}`}
                      onClick={() => remove("analytics", m.id, m.title)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <p className="quiet-empty">No performance entries in this view.</p>
        )}
      </div>
    </div>
  );
}
