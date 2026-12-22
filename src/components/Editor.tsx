"use client";
import { useState, type FormEvent } from "react";
import {
  BookOpen,
  Check,
  FilePenLine,
  ImagePlus,
  LoaderCircle,
  Save,
  Trash2,
} from "lucide-react";
import {
  dayKey,
  PLATFORMS,
  STATUSES,
  type Editor,
  type Fields,
} from "@/lib/types";
import { useStudio } from "./studio-context";
import { Field, Modal, Thumbnail } from "./ui";

export default function EditorDialog({
  editor,
  onClose,
}: {
  editor: Editor;
  onClose: () => void;
}) {
  const { data, save, busy, notify, remove } = useStudio();
  const src = {
    content: data.content,
    script: data.scripts,
    collection: data.collections,
    asset: data.assets,
    analytics: data.analytics,
  }[editor.entity];
  const record = src.find((x) => x.id === editor.id) as unknown as
    | Fields
    | undefined;
  const values: Fields = { ...(record || {}), ...editor.initial };
  const get = (key: string, fallback = "") => String(values[key] ?? fallback);
  const [error, setError] = useState(""),
    [status, setStatus] = useState(get("status", "Idea")),
    [cover, setCover] = useState(get("cover")),
    [linked, setLinked] = useState(get("contentId")),
    [metricTitle, setMetricTitle] = useState(get("title")),
    [metricPlatform, setMetricPlatform] = useState(
      get("platform", data.settings.platforms[0] || "YouTube"),
    );
  const label = {
    content: "content",
    script: "script",
    collection: "collection",
    asset: "asset",
    analytics: "performance entry",
  }[editor.entity];
  const title =
    editor.entity === "analytics" && !editor.id
      ? "Log performance"
      : `${editor.id ? "Edit" : "New"} ${label}`;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries()) as Fields;
    const draft =
      ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value ===
      "draft";
    if (editor.entity === "content") {
      payload.status = draft ? "Draft" : status;
      payload.cover = cover;
    }
    if (editor.entity === "script")
      payload.isTemplate = form.get("isTemplate") === "on";
    try {
      await save("save", payload, editor.entity, editor.id);
      notify(
        draft
          ? "Content saved to drafts."
          : `${label[0].toUpperCase() + label.slice(1)} ${editor.id ? "updated" : "created"}.`,
      );
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Modal
      title={title}
      kicker={
        editor.entity === "content"
          ? "CONTENT PLANNER"
          : editor.entity === "script"
            ? "SCRIPT STUDIO"
            : "YOUR WORKSPACE"
      }
      onClose={() => {
        if (!busy) onClose();
      }}
      wide={editor.entity === "script"}
    >
      <form onSubmit={submit} className="editor-form">
        <div className="modal-scroll form-stack">
          {editor.entity === "content" && (
            <>
              <Field label="Content title">
                <input
                  name="title"
                  defaultValue={get("title")}
                  placeholder="Give your next idea a title"
                  autoFocus
                  required
                  maxLength={180}
                />
              </Field>
              <div className="field-pair">
                <Field label="Platform">
                  <select
                    name="platform"
                    defaultValue={get(
                      "platform",
                      data.settings.platforms[0] || "YouTube",
                    )}
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Status">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    name="status"
                  >
                    {STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Description">
                <textarea
                  name="description"
                  defaultValue={get("description")}
                  rows={3}
                  maxLength={20000}
                  placeholder="Outline the story, key points, or creative direction…"
                />
              </Field>
              <div className="field-pair">
                <Field label="Publishing date">
                  <input
                    type="date"
                    name="publishDate"
                    defaultValue={get("publishDate")}
                    required={status === "Scheduled" || status === "Published"}
                  />
                </Field>
                <Field label="Publishing time">
                  <input
                    type="time"
                    name="publishTime"
                    defaultValue={get("publishTime", "10:00")}
                    required
                  />
                </Field>
              </div>
              <div className="field-pair">
                <Field label="Category">
                  <input
                    name="category"
                    maxLength={80}
                    defaultValue={get("category")}
                    placeholder="e.g. Studio, Tutorial"
                    list="content-categories"
                  />
                  <datalist id="content-categories">
                    {[
                      ...new Set(
                        data.content.map((c) => c.category).filter(Boolean),
                      ),
                    ].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </datalist>
                </Field>
                <Field label="Tags">
                  <input
                    name="tags"
                    defaultValue={
                      Array.isArray(values.tags)
                        ? values.tags.join(", ")
                        : get("tags")
                    }
                    placeholder="gear, creator, workflow"
                  />
                </Field>
              </div>
              <div className="field">
                <span>Thumbnail cover</span>
                <div className="cover-picker">
                  {["", "desk", "ai", "camera"].map((c) => (
                    <button
                      key={c}
                      className={cover === c ? "chosen" : ""}
                      onClick={() => setCover(c)}
                      type="button"
                      aria-label={`Select ${c || "no"} cover`}
                      aria-pressed={cover === c}
                    >
                      {c ? (
                        <Thumbnail
                          item={{ cover: c, title: c, category: "" }}
                          mini
                        />
                      ) : (
                        <span className="no-cover">
                          <ImagePlus size={16} />
                          No cover
                        </span>
                      )}
                      {cover === c && (
                        <span className="cover-check">
                          <Check size={11} />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {data.assets.length > 0 && (
                  <select
                    aria-label="Choose cover from your media library"
                    value={cover.startsWith("asset:") ? cover : ""}
                    onChange={(e) => setCover(e.target.value)}
                  >
                    <option value="">Choose an image from your library…</option>
                    {data.assets.map((a) => (
                      <option key={a.id} value={`asset:${a.id}`}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </>
          )}
          {editor.entity === "script" && (
            <>
              <Field label="Script title">
                <input
                  name="title"
                  defaultValue={get("title")}
                  placeholder="Name your script"
                  maxLength={180}
                  required
                  autoFocus
                />
              </Field>
              <div className="field-pair">
                <Field label="Folder">
                  <input
                    name="folder"
                    defaultValue={get("folder", "Unfiled")}
                    maxLength={80}
                    list="script-folders"
                    placeholder="Choose or create a folder"
                  />
                  <datalist id="script-folders">
                    {[...new Set(data.scripts.map((s) => s.folder))].map(
                      (f) => (
                        <option key={f}>{f}</option>
                      ),
                    )}
                  </datalist>
                </Field>
                <label className="checkbox-label template-checkbox">
                  <input
                    type="checkbox"
                    name="isTemplate"
                    defaultChecked={values.isTemplate === true}
                  />
                  <BookOpen size={15} />
                  Save as a template
                </label>
              </div>
              {[
                [
                  "hook",
                  "Opening hook",
                  "The first line that makes someone stop scrolling.",
                  2,
                ],
                [
                  "intro",
                  "Introduction",
                  "Set the scene and introduce your story.",
                  3,
                ],
                [
                  "body",
                  "Main content",
                  "Write the narrative, talking points, and shot notes.",
                  7,
                ],
                [
                  "conclusion",
                  "Conclusion & call to action",
                  "Leave your audience with one clear takeaway.",
                  3,
                ],
              ].map(([key, name, placeholder, rows]) => (
                <Field key={key} label={String(name)}>
                  <textarea
                    name={String(key)}
                    rows={Number(rows)}
                    placeholder={String(placeholder)}
                    defaultValue={get(String(key))}
                    maxLength={key === "body" ? 50000 : 12000}
                  />
                </Field>
              ))}
            </>
          )}
          {editor.entity === "collection" && (
            <>
              <Field label="Collection name">
                <input
                  name="title"
                  defaultValue={get("title")}
                  maxLength={180}
                  placeholder="e.g. Behind the scenes"
                  required
                  autoFocus
                />
              </Field>
              <Field label="Category">
                <input
                  name="category"
                  defaultValue={get("category", "General")}
                  list="tag-categories"
                  maxLength={80}
                />
                <datalist id="tag-categories">
                  {[...new Set(data.collections.map((c) => c.category))].map(
                    (c) => (
                      <option key={c}>{c}</option>
                    ),
                  )}
                </datalist>
              </Field>
              <Field
                label="Hashtags"
                hint="Separate hashtags with spaces or commas. Add up to 60."
              >
                <textarea
                  name="tags"
                  defaultValue={
                    Array.isArray(values.tags)
                      ? values.tags.map((t) => `#${t}`).join(" ")
                      : ""
                  }
                  placeholder="#creatorlife #studiotour #behindthescenes"
                  rows={5}
                  required
                />
              </Field>
            </>
          )}
          {editor.entity === "asset" && (
            <>
              <div className="asset-preview">
                <img src={`/api/media/${editor.id}`} alt={get("name")} />
              </div>
              <Field label="Asset name">
                <input
                  name="name"
                  defaultValue={get("name")}
                  maxLength={180}
                  required
                />
              </Field>
              <Field label="Folder">
                <input
                  name="folder"
                  defaultValue={get("folder", "Uploads")}
                  maxLength={80}
                  list="asset-folders"
                />
                <datalist id="asset-folders">
                  {[...new Set(data.assets.map((a) => a.folder))].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </datalist>
              </Field>
              <p className="form-hint">
                This image is private and only accessible in your workspace.
              </p>
            </>
          )}
          {editor.entity === "analytics" && (
            <>
              <div className="info-banner">
                <FilePenLine size={16} />
                <span>
                  Log new activity for a reporting period, rather than lifetime
                  totals. Your charts update from these entries.
                </span>
              </div>
              <Field label="Link to content">
                <select
                  name="contentId"
                  value={linked}
                  onChange={(e) => {
                    setLinked(e.target.value);
                    const c = data.content.find((c) => c.id === e.target.value);
                    if (c) {
                      setMetricTitle(c.title);
                      setMetricPlatform(c.platform);
                    }
                  }}
                >
                  <option value="">Workspace-wide entry</option>
                  {data.content.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Entry title">
                <input
                  name="title"
                  value={metricTitle}
                  onChange={(e) => setMetricTitle(e.target.value)}
                  placeholder="e.g. Weekly YouTube performance"
                  required
                  maxLength={180}
                />
              </Field>
              <div className="field-pair">
                <Field label="Reporting date">
                  <input
                    type="date"
                    name="date"
                    defaultValue={get("date", dayKey())}
                    required
                    max={dayKey()}
                  />
                </Field>
                <Field label="Platform">
                  <select
                    name="platform"
                    value={metricPlatform}
                    onChange={(e) => setMetricPlatform(e.target.value)}
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="field-pair">
                {[
                  ["views", "Views"],
                  ["likes", "Likes"],
                  ["comments", "Comments"],
                  ["followers", "New followers / subscribers"],
                ].map(([key, label]) => (
                  <Field label={label} key={key}>
                    <input
                      type="number"
                      name={key}
                      defaultValue={get(key, "0")}
                      min="0"
                      max="2147483647"
                      step="1"
                      required
                    />
                  </Field>
                ))}
              </div>
            </>
          )}
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
        </div>
        <div className="modal-actions">
          {editor.id && (
            <button
              type="button"
              className="icon-btn delete-btn"
              aria-label={`Delete ${label}`}
              disabled={busy}
              onClick={() =>
                remove(
                  editor.entity,
                  editor.id!,
                  get(editor.entity === "asset" ? "name" : "title"),
                )
              }
            >
              <Trash2 size={16} />
            </button>
          )}
          <span className="spacer" />
          {editor.entity === "content" && status !== "Draft" ? (
            <button
              type="submit"
              name="intent"
              value="draft"
              disabled={busy}
              className="btn secondary"
              formNoValidate
            >
              Save as draft
            </button>
          ) : (
            <button
              type="button"
              className="btn secondary"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </button>
          )}
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" size={15} />
            ) : (
              <Save size={15} />
            )}{" "}
            {busy
              ? "Saving…"
              : editor.id
                ? "Save changes"
                : editor.entity === "analytics"
                  ? "Save entry"
                  : `Create ${label}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
