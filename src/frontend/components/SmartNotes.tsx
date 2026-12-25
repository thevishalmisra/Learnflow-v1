"use client";

import { useEffect, useState } from "react";
import type { VideoControls } from "../utils/youtube";

type Note = { id: string; seconds: number; text: string };
type Bookmark = { id: string; seconds: number };
type SavedNotes = { notes: Note[]; bookmarks: Bookmark[]; summary: string };
const empty: SavedNotes = { notes: [], bookmarks: [], summary: "" };
const control =
  "rounded-md border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700";

function formatTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const remainder = String(seconds % 60).padStart(2, "0");
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${remainder}`
    : `${minutes}:${remainder}`;
}

function parseTime(value: string) {
  const parts = value.trim().split(":");
  if (
    parts.length < 2 ||
    parts.length > 3 ||
    parts.some(
      (part, index) =>
        !/^\d{1,6}$/.test(part) || (index > 0 && Number(part) >= 60),
    )
  )
    return null;
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
}

function isNote(value: unknown): value is Note {
  if (!value || typeof value !== "object") return false;
  const note = value as Partial<Note>;
  return (
    typeof note.id === "string" &&
    typeof note.text === "string" &&
    typeof note.seconds === "number" &&
    Number.isSafeInteger(note.seconds) &&
    note.seconds >= 0
  );
}

function isBookmark(value: unknown): value is Bookmark {
  if (!value || typeof value !== "object") return false;
  const bookmark = value as Partial<Bookmark>;
  return (
    typeof bookmark.id === "string" &&
    typeof bookmark.seconds === "number" &&
    Number.isSafeInteger(bookmark.seconds) &&
    bookmark.seconds >= 0
  );
}

export default function SmartNotes({
  videoId,
  controls,
}: {
  videoId: string;
  controls: VideoControls | null;
}) {
  const storageKey = `learnflow:smart-notes:${videoId}`;
  const [saved, setSaved] = useState<SavedNotes>(empty);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [timestamp, setTimestamp] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [request, setRequest] = useState<AbortController | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const data = raw ? JSON.parse(raw) : null;
      if (Array.isArray(data?.notes)) {
        setSaved({
          notes: data.notes.filter(isNote),
          bookmarks: Array.isArray(data.bookmarks)
            ? data.bookmarks.filter(isBookmark)
            : [],
          summary: typeof data.summary === "string" ? data.summary : "",
        });
      }
    } catch {
      setStorageError(true);
    }
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => () => request?.abort(), [request]);

  function save(next: SavedNotes) {
    setSaved(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function clearDraft() {
    setDraft("");
    setTimestamp("");
    setEditing(null);
  }

  function saveNote(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    const time = timestamp.trim()
      ? parseTime(timestamp)
      : controls?.getCurrentTime();
    if (time == null || !Number.isFinite(time) || time < 0) {
      setError(
        "Enter a timestamp in M:SS or H:MM:SS format, or wait for the player to connect.",
      );
      return;
    }
    const note = {
      id: editing ?? crypto.randomUUID(),
      seconds: Math.floor(time),
      text: draft.trim(),
    };
    const notes = saved.notes
      .filter(({ id }) => id !== note.id)
      .concat(note)
      .sort((a, b) => a.seconds - b.seconds);
    save({ ...saved, notes, summary: "" });
    setError("");
    clearDraft();
  }

  function addBookmark() {
    const time = controls?.getCurrentTime();
    if (time == null || !Number.isFinite(time) || time < 0) {
      setError(
        "Wait for the video player to connect before adding a bookmark.",
      );
      return;
    }
    const seconds = Math.floor(time);
    if (saved.bookmarks.some((bookmark) => bookmark.seconds === seconds)) {
      setError(`A bookmark already exists at ${formatTime(seconds)}.`);
      return;
    }
    const bookmarks = saved.bookmarks
      .concat({ id: crypto.randomUUID(), seconds })
      .sort((a, b) => a.seconds - b.seconds);
    save({ ...saved, bookmarks });
    setError("");
  }

  async function downloadPdf() {
    setExporting(true);
    setError("");
    try {
      const { exportNotesPdf } = await import("../utils/exportNotesPdf");
      await exportNotesPdf(
        videoId,
        saved.notes.map(({ seconds, text }) => ({
          timestamp: formatTime(seconds),
          text,
        })),
        saved.summary,
      );
    } catch {
      setError("Could not download the PDF. Try again.");
    } finally {
      setExporting(false);
    }
  }

  async function summarize() {
    const controller = new AbortController();
    setRequest(controller);
    setSummarizing(true);
    setError("");
    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "notes",
          message: saved.notes
            .map(({ seconds, text }) => `[${formatTime(seconds)}] ${text}`)
            .join("\n"),
        }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok || typeof data.response !== "string") {
        throw new Error(
          data.error || "Gemini could not summarize these notes.",
        );
      }
      if (!controller.signal.aborted)
        save({ ...saved, summary: data.response });
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error ? cause.message : "Could not summarize notes.",
        );
    } finally {
      if (!controller.signal.aborted) {
        setSummarizing(false);
        setRequest(null);
      }
    }
  }

  return (
    <section className="space-y-4 rounded-lg bg-white p-6 text-gray-900 shadow-lg dark:bg-gray-800 dark:text-gray-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Smart Notes</h2>
        <button
          type="button"
          className={control}
          disabled={!loaded || !controls}
          onClick={addBookmark}
        >
          🔖 Bookmark current time
        </button>
      </div>
      <form className="space-y-3" onSubmit={saveNote}>
        <label className="block text-sm font-medium">
          Note
          <textarea
            required
            maxLength={4000}
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 bg-transparent p-2 dark:border-gray-600"
          />
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm font-medium">
            Timestamp
            <input
              value={timestamp}
              onChange={(event) => setTimestamp(event.target.value)}
              placeholder={controls ? "Current video time" : "M:SS"}
              className="mt-1 block w-44 rounded-md border border-gray-300 bg-transparent p-2 dark:border-gray-600"
            />
          </label>
          <button
            type="submit"
            disabled={!loaded || summarizing || !draft.trim()}
            className={control}
          >
            {editing ? "Save changes" : "Add note"}
          </button>
          {editing && (
            <button type="button" onClick={clearDraft} className={control}>
              Cancel
            </button>
          )}
        </div>
      </form>
      {storageError && (
        <p role="status" className="text-sm">
          Browser storage is unavailable. Export your notes to keep a copy.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      {saved.bookmarks.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold">Bookmarks</h3>
          <ul className="flex flex-wrap gap-2">
            {saved.bookmarks.map((bookmark) => (
              <li
                key={bookmark.id}
                className="flex items-center overflow-hidden rounded-md border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30"
              >
                <a
                  href={`https://www.youtube.com/watch?v=${videoId}&t=${bookmark.seconds}s`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 font-mono text-sm font-semibold text-amber-800 hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/50"
                  onClick={(event) => {
                    if (
                      !controls ||
                      event.ctrlKey ||
                      event.metaKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    controls.seekTo(bookmark.seconds, true);
                    event.preventDefault();
                  }}
                >
                  🔖 {formatTime(bookmark.seconds)}
                </a>
                <button
                  type="button"
                  aria-label={`Delete bookmark at ${formatTime(bookmark.seconds)}`}
                  className="border-l border-amber-300 px-3 py-2 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900/50"
                  onClick={() =>
                    save({
                      ...saved,
                      bookmarks: saved.bookmarks.filter(
                        ({ id }) => id !== bookmark.id,
                      ),
                    })
                  }
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {saved.notes.length > 0 && (
        <>
          <ul className="space-y-3">
            {saved.notes.map((note) => (
              <li
                key={note.id}
                className="rounded-md border border-gray-200 p-3 dark:border-gray-600"
              >
                <a
                  href={`https://www.youtube.com/watch?v=${videoId}&t=${note.seconds}s`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono font-semibold text-green-700 underline dark:text-green-300"
                  onClick={(event) => {
                    if (
                      !controls ||
                      event.ctrlKey ||
                      event.metaKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    controls.seekTo(note.seconds, true);
                    event.preventDefault();
                  }}
                >
                  {formatTime(note.seconds)}
                </a>
                <p className="mt-2 whitespace-pre-wrap break-words">
                  {note.text}
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    disabled={summarizing}
                    className={control}
                    onClick={() => {
                      setEditing(note.id);
                      setDraft(note.text);
                      setTimestamp(formatTime(note.seconds));
                      setError("");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={summarizing}
                    className={control}
                    onClick={() => {
                      if (editing === note.id) clearDraft();
                      save({
                        ...saved,
                        notes: saved.notes.filter(({ id }) => id !== note.id),
                        summary: "",
                      });
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={summarizing}
              className={control}
              onClick={summarize}
            >
              {summarizing ? "Summarizing…" : "Generate AI summary"}
            </button>
            <button
              type="button"
              className={control}
              disabled={exporting}
              onClick={downloadPdf}
            >
              {exporting ? "Preparing PDF…" : "Download PDF"}
            </button>
          </div>
          {saved.summary && (
            <div className="rounded-md bg-gray-100 p-4 dark:bg-gray-700">
              <h3 className="font-semibold">AI summary</h3>
              <p className="mt-2 whitespace-pre-wrap break-words">
                {saved.summary}
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
