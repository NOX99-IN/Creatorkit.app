"use client";
import { useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  FileText,
  Folder,
  FolderOpen,
  Hash,
  Image as ImageIcon,
  Layers3,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { ago, shortDate, type Fields } from "@/lib/types";
import { effectiveLimits } from "@/lib/plans";
import { useStudio } from "./studio-context";
import { Empty, Intro, SelectBox } from "./ui";

export function ScriptsView() {
  const { data, edit, remove } = useStudio();
  const [filter, setFilter] = useState("All scripts"),
    [folder, setFolder] = useState("All folders"),
    [query, setQuery] = useState("");
  const items = data.scripts.filter(
    (s) =>
      (filter !== "Templates" || s.isTemplate) &&
      (folder === "All folders" || s.folder === folder) &&
      s.title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="page-enter">
      <Intro
        eyebrow="CREATIVE LIBRARY"
        title="Script manager"
        description="Give your stories a structure, from the opening hook to the final frame."
      >
        <button
          className="btn primary"
          onClick={() => edit({ entity: "script" })}
        >
          <Plus size={16} />
          New script
        </button>
      </Intro>
      <div className="library-toolbar">
        <div className="segmented">
          {["All scripts", "Templates"].map((v) => (
            <button
              className={v === filter ? "on" : ""}
              key={v}
              onClick={() => setFilter(v)}
            >
              {v === "Templates" ? (
                <BookOpen size={14} />
              ) : (
                <FileText size={14} />
              )}{" "}
              {v}
            </button>
          ))}
        </div>
        <div className="toolbar-end">
          <label className="search-field">
            <Search size={14} />
            <input
              aria-label="Search scripts"
              placeholder="Search scripts…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <SelectBox
            label="Script folder"
            value={folder}
            onChange={setFolder}
            items={[
              "All folders",
              ...new Set(data.scripts.map((s) => s.folder)),
            ]}
            icon={<Folder size={14} />}
          />
        </div>
      </div>
      {items.length ? (
        <div className="library-grid">
          {items.map((s) => {
            const count = [s.hook, s.intro, s.body, s.conclusion]
              .join(" ")
              .trim()
              .split(/\s+/)
              .filter(Boolean).length;
            return (
              <article className="panel library-card script-card" key={s.id}>
                <div className="library-card-top">
                  <span
                    className={`library-icon ${s.isTemplate ? "tone-blue" : "tone-violet"}`}
                  >
                    {s.isTemplate ? (
                      <BookOpen size={20} />
                    ) : (
                      <FileText size={20} />
                    )}
                  </span>
                  <span className="folder-badge">
                    <Folder size={11} />
                    {s.folder}
                  </span>
                </div>
                <button
                  className="library-title"
                  onClick={() => edit({ entity: "script", id: s.id })}
                >
                  {s.title}
                </button>
                <p className="script-excerpt">
                  {s.hook ||
                    s.intro ||
                    s.body ||
                    "Your script is ready for its opening line."}
                </p>
                <div className="script-info">
                  <span>{count} words</span>
                  <i />{" "}
                  <span>{Math.max(1, Math.ceil(count / 150))} min read</span>
                  {s.isTemplate && (
                    <span className="template-tag">Template</span>
                  )}
                </div>
                <div className="library-card-footer">
                  <button
                    className="text-btn"
                    onClick={() =>
                      s.isTemplate
                        ? edit({
                            entity: "script",
                            initial: {
                              ...s,
                              isTemplate: false,
                              title: `${s.title} — new script`,
                              folder: "Unfiled",
                            } as unknown as Fields,
                          })
                        : edit({ entity: "script", id: s.id })
                    }
                  >
                    {s.isTemplate ? "Use template" : "Open script"}
                    <ArrowUpRight size={14} />
                  </button>
                  <span className="spacer" />
                  <button
                    className="icon-btn"
                    onClick={() => edit({ entity: "script", id: s.id })}
                    aria-label={`Edit ${s.title}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => remove("script", s.id, s.title)}
                    aria-label={`Delete ${s.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty
          icon={<FileText />}
          title={
            filter === "Templates"
              ? "Build a reusable script template"
              : "No scripts here yet"
          }
          text={
            filter === "Templates"
              ? "Create a script and enable “Save as a template” to reuse its structure."
              : "Create a script or try another folder or search."
          }
          action="New script"
          onAction={() =>
            edit({
              entity: "script",
              initial: { isTemplate: filter === "Templates" },
            })
          }
        />
      )}
    </div>
  );
}
export function HashtagsView() {
  const { data, edit, remove, notify } = useStudio();
  const [category, setCategory] = useState("All categories"),
    [copied, setCopied] = useState(""),
    [query, setQuery] = useState("");
  const items = data.collections.filter(
    (c) =>
      (category === "All categories" || c.category === category) &&
      `${c.title} ${c.tags.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const copy = async (id: string, tags: string[]) => {
    try {
      await navigator.clipboard.writeText(tags.map((t) => `#${t}`).join(" "));
      setCopied(id);
      notify(`${tags.length} hashtags copied to clipboard.`);
      setTimeout(() => setCopied(""), 2200);
    } catch {
      notify(
        "Clipboard access was blocked. Open the collection to select and copy your tags.",
        true,
      );
    }
  };
  return (
    <div className="page-enter">
      <Intro
        eyebrow="CREATIVE LIBRARY"
        title="Hashtag manager"
        description="Thoughtfully curated tags, ready for your next post."
      >
        <button
          className="btn primary"
          onClick={() => edit({ entity: "collection" })}
        >
          <Plus size={16} />
          New collection
        </button>
      </Intro>
      <div className="library-toolbar">
        <span className="section-title">
          <Layers3 size={16} />
          <h2>Your collections</h2>
          <span className="tiny-badge">{data.collections.length}</span>
        </span>
        <div className="toolbar-end">
          <label className="search-field">
            <Search size={14} />
            <input
              aria-label="Search hashtag collections"
              placeholder="Search collections or tags…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <SelectBox
            value={category}
            onChange={setCategory}
            label="Hashtag category"
            items={[
              "All categories",
              ...new Set(data.collections.map((c) => c.category)),
            ]}
          />
        </div>
      </div>
      {items.length ? (
        <div className="library-grid">
          {items.map((c, i) => (
            <article className="panel library-card" key={c.id}>
              <div className="library-card-top">
                <span
                  className={`library-icon tone-${["violet", "green", "blue"][i % 3]}`}
                >
                  <Hash size={22} />
                </span>
                <span className="folder-badge">{c.category}</span>
              </div>
              <button
                className="library-title"
                onClick={() => edit({ entity: "collection", id: c.id })}
              >
                {c.title}
              </button>
              <p className="small muted">
                {c.tags.length} hashtags · Updated{" "}
                {ago(c.updatedAt).toLowerCase()}
              </p>
              <div className="tag-cloud">
                {c.tags.map((t) => (
                  <span key={t}>#{t}</span>
                ))}
              </div>
              <div className="library-card-footer">
                <button className="text-btn" onClick={() => copy(c.id, c.tags)}>
                  {copied === c.id ? <Check size={14} /> : <Copy size={14} />}{" "}
                  {copied === c.id ? "Copied!" : "Copy hashtags"}
                </button>
                <span className="spacer" />
                <button
                  className="icon-btn"
                  aria-label={`Edit ${c.title}`}
                  onClick={() => edit({ entity: "collection", id: c.id })}
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="icon-btn"
                  aria-label={`Delete ${c.title}`}
                  onClick={() => remove("collection", c.id, c.title)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          icon={<Hash />}
          title="No collections found"
          text="Save a group of hashtags by topic, platform, or campaign, then copy them in one click."
          action="Create a collection"
          onAction={() => edit({ entity: "collection" })}
        />
      )}
    </div>
  );
}
export function AssetsView() {
  const { data, edit, notify, upload, remove } = useStudio();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false),
    [over, setOver] = useState(false),
    [folder, setFolder] = useState("All folders");
  const files = async (list: FileList | File[]) => {
    if (!list.length || uploading) return;
    setUploading(true);
    let successes = 0;
    try {
      for (const file of Array.from(list)) {
        await upload(file, folder === "All folders" ? "Uploads" : folder);
        successes++;
      }
      notify(
        `${successes} ${successes === 1 ? "image" : "images"} added to your library.`,
      );
    } catch (e) {
      notify((e as Error).message, true);
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  };
  const items = data.assets.filter(
      (a) => folder === "All folders" || a.folder === folder,
    ),
    used = data.assets.reduce((s, a) => s + a.size, 0);
  return (
    <div className="page-enter">
      <Intro
        eyebrow="CREATIVE LIBRARY"
        title="Media library"
        description="A private home for your thumbnails, photos, and creative assets."
      >
        <button
          className="btn primary"
          disabled={uploading}
          onClick={() => input.current?.click()}
        >
          <Upload size={15} />
          Upload images
        </button>
      </Intro>
      <input
        type="file"
        ref={input}
        className="sr-only"
        multiple
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => e.target.files && void files(e.target.files)}
      />
      <button
        className={`upload-zone ${over ? "over" : ""}`}
        disabled={uploading}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void files(e.dataTransfer.files);
        }}
      >
        <span className="upload-icon">
          {uploading ? (
            <LoaderCircle className="spin" size={24} />
          ) : (
            <Upload size={24} />
          )}
        </span>
        <strong>
          {uploading ? "Preparing your images…" : "Drop your images here"}
        </strong>
        <span>
          or <b>browse files</b> · JPG, PNG, WebP · Up to 5 MB each
        </span>
      </button>
      <div className="library-toolbar">
        <div className="section-title">
          <FolderOpen size={17} />
          <h2>All assets</h2>
          <span className="tiny-badge">{data.assets.length}</span>
        </div>
        <div className="toolbar-end">
          <span className="small muted">
            {(used / 1048576).toFixed(1)} /{" "}
            {effectiveLimits(
              data.profile.plan,
              data.profile.planStatus,
              data.profile.planRenewsAt,
            ).storageLabel}
          </span>
          <SelectBox
            label="Media folder"
            value={folder}
            onChange={setFolder}
            items={[
              "All folders",
              ...new Set(data.assets.map((a) => a.folder)),
            ]}
          />
        </div>
      </div>
      {items.length ? (
        <div className="library-grid">
          {items.map((a) => (
            <article className="panel asset-card" key={a.id}>
              <button
                className="asset-thumb"
                onClick={() => edit({ entity: "asset", id: a.id })}
              >
                <img src={`/api/media/${a.id}`} alt={a.name} />
                <span className="image-open">
                  <ArrowUpRight size={17} />
                </span>
              </button>
              <div className="asset-info">
                <button
                  className="library-title"
                  onClick={() => edit({ entity: "asset", id: a.id })}
                >
                  {a.name}
                </button>
                <p className="small muted">
                  {Math.round(a.size / 1024)} KB · {shortDate(a.createdAt)}
                </p>
                <div className="asset-footer">
                  <span className="folder-badge">
                    <Folder size={12} />
                    {a.folder}
                  </span>
                  <span className="spacer" />
                  <button
                    className="icon-btn"
                    aria-label={`Edit ${a.name}`}
                    onClick={() => edit({ entity: "asset", id: a.id })}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`Delete ${a.name}`}
                    onClick={() => remove("asset", a.id, a.name)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          icon={<ImageIcon />}
          title="Your library is ready"
          text="Upload your first image. You can use it as a content cover or profile picture."
          action="Upload an image"
          onAction={() => input.current?.click()}
        />
      )}
    </div>
  );
}
