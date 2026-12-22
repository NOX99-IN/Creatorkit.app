"use client";
import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CornerDownLeft,
  FileText,
  Hash,
  Image as ImageIcon,
  Layers3,
  Search as SearchIcon,
} from "lucide-react";
import { PAGE_NAMES, type Entity, type Page } from "@/lib/types";
import { useStudio } from "./studio-context";
import { Modal } from "./ui";
export default function WorkspaceSearch({ onClose }: { onClose: () => void }) {
  const { data, navigate, edit } = useStudio();
  const [q, setQ] = useState(""),
    [selected, setSelected] = useState(0);
  const all: { title: string; type: string; go: () => void }[] = (
    Object.entries(PAGE_NAMES) as [Page, string][]
  ).map(([page, title]) => ({ title, type: "Page", go: () => navigate(page) }));
  const add = (
    items: { id: string; title?: string; name?: string }[],
    entity: Entity,
  ) =>
    items.forEach((i) =>
      all.push({
        title: i.title || i.name || "",
        type: entity,
        go: () => edit({ entity, id: i.id }),
      }),
    );
  add(data.content, "content");
  add(data.scripts, "script");
  add(data.collections, "collection");
  add(data.assets, "asset");
  add(data.analytics, "analytics");
  const matches = all
    .filter((r) =>
      `${r.title} ${r.type}`.toLowerCase().includes(q.toLowerCase()),
    )
    .slice(0, q ? 30 : 10);
  const open = (i: number) => {
    if (matches[i]) {
      onClose();
      matches[i].go();
    }
  };
  return (
    <Modal title="Search workspace" onClose={onClose}>
      <div className="command-search">
        <SearchIcon size={20} />
        <input
          autoFocus
          placeholder="Find a page, content, script, or asset…"
          aria-label="Search all workspace records"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSelected(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSelected(Math.min(selected + 1, matches.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSelected(Math.max(0, selected - 1));
            }
            if (e.key === "Enter") {
              e.preventDefault();
              e.stopPropagation();
              open(selected);
            }
          }}
        />
      </div>
      <div className="command-results">
        <span className="nav-label">
          {q ? "SEARCH RESULTS" : "QUICK NAVIGATION"}
        </span>
        {matches.map((r, i) => {
          const Icon =
            r.type === "collection"
              ? Hash
              : r.type === "script"
                ? FileText
                : r.type === "asset"
                  ? ImageIcon
                  : Layers3;
          return (
            <button
              key={`${r.type}-${r.title}-${i}`}
              onMouseEnter={() => setSelected(i)}
              className={i === selected ? "selected" : ""}
              onClick={() => open(i)}
            >
              <Icon size={16} />
              <span>{r.title}</span>
              <small>{r.type}</small>
              <ArrowRight size={13} />
            </button>
          );
        })}
        {!matches.length && (
          <p className="quiet-empty">
            No matches for “{q}”. Try another title or page name.
          </p>
        )}
      </div>
      <div className="command-footer">
        <span>
          <ArrowUp size={11} />
          <ArrowDown size={11} /> to navigate
        </span>
        <span>
          <CornerDownLeft size={12} /> to open
        </span>
        <span>
          <kbd>esc</kbd> to close
        </span>
      </div>
    </Modal>
  );
}
