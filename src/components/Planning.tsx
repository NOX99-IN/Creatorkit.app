"use client";
import { useState } from "react";
import {
  ArrowDownUp,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  GripVertical,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  dayKey,
  parseDay,
  PLATFORMS,
  shiftDay,
  shortDate,
  timeLabel,
  weekStart,
  type Content,
  type Fields,
} from "@/lib/types";
import {
  ContentCard,
  Empty,
  Intro,
  Platform,
  SelectBox,
  StatusBadge,
  StatusTabs,
  Thumbnail,
} from "./ui";
import { useStudio } from "./studio-context";

export function Planner() {
  const { data, edit, remove } = useStudio();
  const [status, setStatus] = useState("All content"),
    [query, setQuery] = useState(""),
    [platform, setPlatform] = useState("All platforms"),
    [view, setView] = useState("grid"),
    [sort, setSort] = useState("Recently edited");
  const items = data.content
    .filter(
      (c) =>
        (status === "All content" || c.status === status) &&
        (platform === "All platforms" || c.platform === platform) &&
        `${c.title} ${c.category} ${c.tags.join(" ")}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Title A–Z"
        ? a.title.localeCompare(b.title)
        : sort === "Publishing date"
          ? (a.publishDate || "9999").localeCompare(b.publishDate || "9999")
          : b.updatedAt.localeCompare(a.updatedAt),
    );
  return (
    <div className="page-enter">
      <Intro
        eyebrow="CONTENT WORKSPACE"
        title="Content planner"
        description="From a first spark to a published story. Keep every idea moving."
      >
        <button
          className="btn primary"
          onClick={() => edit({ entity: "content" })}
        >
          <Plus size={16} />
          New content
        </button>
      </Intro>
      <div className="planner-toolbar">
        <label className="search-field">
          <Search size={15} />
          <input
            placeholder="Search content, tags, categories…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search content"
          />
        </label>
        <SelectBox
          label="Filter content platform"
          value={platform}
          onChange={setPlatform}
          items={["All platforms", ...PLATFORMS]}
        />
        <SelectBox
          label="Sort content"
          value={sort}
          onChange={setSort}
          items={["Recently edited", "Publishing date", "Title A–Z"]}
          icon={<ArrowDownUp size={14} />}
        />
        <div className="view-toggle">
          <button
            className={view === "grid" ? "on" : ""}
            aria-label="Grid view"
            onClick={() => setView("grid")}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            className={view === "list" ? "on" : ""}
            aria-label="List view"
            onClick={() => setView("list")}
          >
            <List size={16} />
          </button>
        </div>
      </div>
      <div className="planner-filters">
        <StatusTabs
          value={status}
          onChange={setStatus}
          count={data.content.length}
        />
        <span className="small muted">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>
      {!items.length ? (
        <Empty
          title={
            data.content.length
              ? "No content matches your filters"
              : "A blank canvas for your ideas"
          }
          text={
            data.content.length
              ? "Try a different search, platform, or status."
              : "Start with a title. You can add details, a thumbnail, and a publishing date as your idea develops."
          }
          action={
            data.content.length ? "Reset filters" : "Create your first idea"
          }
          onAction={() => {
            if (data.content.length) {
              setQuery("");
              setPlatform("All platforms");
              setStatus("All content");
            } else edit({ entity: "content" });
          }}
        />
      ) : view === "grid" ? (
        <div className="content-grid planner-grid">
          {items.map((c) => (
            <ContentCard item={c} key={c.id} />
          ))}
        </div>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Content</th>
                <th>Platform</th>
                <th>Status</th>
                <th>Publish date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td>
                    <button
                      className="table-content"
                      onClick={() => edit({ entity: "content", id: c.id })}
                    >
                      <Thumbnail item={c} mini />
                      {c.title}
                    </button>
                  </td>
                  <td>
                    <Platform name={c.platform} />
                  </td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>{shortDate(c.publishDate)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="icon-btn"
                        aria-label={`Edit ${c.title}`}
                        onClick={() => edit({ entity: "content", id: c.id })}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label={`Delete ${c.title}`}
                        onClick={() => remove("content", c.id, c.title)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
export function CalendarView() {
  const { data, edit, save, notify } = useStudio();
  const [cursor, setCursor] = useState(new Date()),
    [mode, setMode] = useState("Month"),
    [dragOver, setDragOver] = useState("");
  const start =
    mode === "Month"
      ? weekStart(new Date(cursor.getFullYear(), cursor.getMonth(), 1))
      : weekStart(cursor);
  const length =
    mode === "Month"
      ? Math.ceil(
          (((new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay() +
            6) %
            7) +
            new Date(
              cursor.getFullYear(),
              cursor.getMonth() + 1,
              0,
            ).getDate()) /
            7,
        ) * 7
      : 7;
  const days = Array.from({ length }, (_, i) => shiftDay(start, i));
  const shift = (n: number) =>
    setCursor(
      mode === "Week"
        ? shiftDay(cursor, n * 7)
        : new Date(cursor.getFullYear(), cursor.getMonth() + n, 1),
    );
  const create = (date: string) =>
    edit({
      entity: "content",
      initial: { status: "Scheduled", publishDate: date },
    });
  const move = async (id: string, date: string) => {
    setDragOver("");
    const c = data.content.find((c) => c.id === id);
    if (!c || c.publishDate === date) return;
    try {
      await save(
        "save",
        { ...c, publishDate: date } as unknown as Fields,
        "content",
        id,
      );
      notify(`Rescheduled to ${shortDate(date)}.`);
    } catch (e) {
      notify((e as Error).message, true);
    }
  };
  const event = (c: Content) => (
    <button
      className={`calendar-event event-${c.status.toLowerCase()}`}
      key={c.id}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", c.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragEnd={() => setDragOver("")}
      onClick={() => edit({ entity: "content", id: c.id })}
      title={`${timeLabel(c.publishTime)} · ${c.title}`}
    >
      <i className={`tab-dot dot-${c.status.toLowerCase()}`} />
      <span>{c.title}</span>
      {mode === "Week" && (
        <small>
          {timeLabel(c.publishTime)} · {c.platform}
        </small>
      )}
    </button>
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
  return (
    <div className="page-enter">
      <Intro
        eyebrow="PUBLISHING WORKSPACE"
        title="Content calendar"
        description="A little structure for your next big release."
      >
        <button className="btn primary" onClick={() => create(dayKey(cursor))}>
          <Plus size={16} />
          Schedule content
        </button>
      </Intro>
      <section className="panel calendar-panel">
        <div className="calendar-tools">
          <h2>
            <CalendarDays size={18} />
            {cursor.toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </h2>
          <div className="calendar-nav">
            <button
              className="icon-btn"
              onClick={() => shift(-1)}
              aria-label={`Previous ${mode.toLowerCase()}`}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              className="btn small-btn secondary"
              onClick={() => setCursor(new Date())}
            >
              Today
            </button>
            <button
              className="icon-btn"
              onClick={() => shift(1)}
              aria-label={`Next ${mode.toLowerCase()}`}
            >
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="segmented">
            {["Month", "Week"].map((m) => (
              <button
                key={m}
                className={m === mode ? "on" : ""}
                onClick={() => setMode(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="calendar-scroll">
          <div
            className={`calendar-grid ${mode === "Week" ? "week-mode" : ""}`}
          >
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="cal-day-name">
                {d}
              </div>
            ))}
            {days.map((d) => {
              const key = dayKey(d),
                entries = data.content
                  .filter((c) => c.publishDate === key)
                  .sort((a, b) => a.publishTime.localeCompare(b.publishTime));
              return (
                <div
                  key={key}
                  className={`cal-cell ${d.getMonth() !== cursor.getMonth() ? "outside" : ""} ${dragOver === key ? "drag-target" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(key);
                  }}
                  onDragLeave={() => setDragOver("")}
                  onDrop={(e) => {
                    e.preventDefault();
                    void move(e.dataTransfer.getData("text/plain"), key);
                  }}
                >
                  <div className="cal-cell-head">
                    <button
                      className={`cal-number ${key === dayKey() ? "is-today" : ""}`}
                      onClick={() => create(key)}
                      aria-label={`Schedule content for ${d.toDateString()}`}
                    >
                      {d.getDate()}
                    </button>
                    <button
                      className="cal-add"
                      onClick={() => create(key)}
                      aria-label={`Add content on ${key}`}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  {entries.map(event)}
                </div>
              );
            })}
          </div>
        </div>
        <div className="calendar-hint">
          <GripVertical size={14} />
          Drag a post to reschedule, or select it to edit its date.
        </div>
      </section>
      <div className="section-header below-section">
        <div className="section-title">
          <Clock3 size={17} />
          <h2>Upcoming releases</h2>
          <span className="tiny-badge">{upcoming.length}</span>
        </div>
      </div>
      {upcoming.length ? (
        <div className="panel release-list">
          {upcoming.slice(0, 8).map((c) => (
            <button
              key={c.id}
              onClick={() => edit({ entity: "content", id: c.id })}
            >
              <div className="date-block">
                <small>
                  {parseDay(c.publishDate!).toLocaleString("en-US", {
                    month: "short",
                  })}
                </small>
                <strong>{parseDay(c.publishDate!).getDate()}</strong>
              </div>
              <span className="release-title">
                {c.title}
                <small>
                  <Platform name={c.platform} /> · {timeLabel(c.publishTime)}
                </small>
              </span>
              <StatusBadge status={c.status} />
              <Pencil size={14} />
            </button>
          ))}
        </div>
      ) : (
        <Empty
          title="Your calendar is open"
          text="Schedule a new piece of content or add a date to an existing idea."
          action="Schedule content"
          onAction={() => create(dayKey())}
        />
      )}
    </div>
  );
}
