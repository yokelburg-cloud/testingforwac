"use client";

import { useRef, useState } from "react";

import { ErrorNote, Spinner } from "@/components/ui";
import { closeKeyboard } from "@/lib/ios";
import { useLibrary, type Friend } from "@/lib/library";

/** Add a friend by public username, or from their export for the whole library. */
export function AddFriend({ onAdded }: { onAdded?: (f: Friend) => void }) {
  const { addFriend, addFriendZip } = useLibrary();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<"name" | "zip" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  async function run(kind: "name" | "zip", job: () => Promise<Friend>) {
    if (busy) return;
    setBusy(kind);
    setError(null);
    setDone(null);
    try {
      const f = await job();
      setName("");
      const n = new Set(f.films.filter((x) => x.entry_type !== "watchlist").map((x) => x.film_slug)).size;
      setDone(`Added ${f.username}, with ${n} ${n === 1 ? "film" : "films"} seen.`);
      onAdded?.(f);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't add them. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          closeKeyboard();
          void run("name", () => addFriend(name.trim().replace(/^@/, "")));
        }}
      >
        <label htmlFor="friend-name" className="mb-1.5 block font-medium">
          Their Letterboxd username
        </label>
        <div className="flex max-w-md gap-2">
          <input id="friend-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" maxLength={60} />
          <button type="submit" className="btn-quiet shrink-0" disabled={busy !== null || !name.trim()}>
            {busy === "name" ? <Spinner label="Adding" /> : "Add"}
          </button>
        </div>
      </form>
      <input
        ref={file}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void run("zip", () => addFriendZip(f, name.trim()));
        }}
      />
      <p className="mt-2.5 max-w-md text-sm text-dust">
        A public username gives only their latest films, and no watchlist. For everything,{" "}
        <button type="button" className="font-medium text-ticket underline underline-offset-4" disabled={busy !== null} onClick={() => file.current?.click()}>
          {busy === "zip" ? "reading their export" : "add their export ZIP"}
        </button>
        .
      </p>
      {error && (
        <div className="mt-3 max-w-md">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      <p role="status" className={done ? "mt-3" : "sr-only"}>
        {done}
      </p>
    </div>
  );
}
