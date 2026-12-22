"use client";

import { ExternalLink, FolderUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { ErrorNote, Spinner } from "@/components/ui";
import { useLibrary } from "@/lib/library";
import type { ImportSummary } from "@/lib/types";

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

/** Bring a library in: the export ZIP, or a public username for a quick look. */
export function ImportPanel({ sample = false, onDone }: { sample?: boolean; onDone?: () => void }) {
  const { importZip, startWithFeed, startWithSample } = useLibrary();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"zip" | "feed" | "sample" | null>(null);
  const [error, setError] = useState<{ from: "zip" | "feed" | "sample"; text: string } | null>(null);
  const [over, setOver] = useState(false);
  const [name, setName] = useState("");
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  async function run(from: "zip" | "feed" | "sample", job: () => Promise<unknown>) {
    if (busy) return;
    setBusy(from);
    setError(null);
    try {
      await job();
      onDone?.();
      if (from !== "zip" || !onDone) {
        router.push("/");
        window.scrollTo(0, 0);
      }
    } catch (e) {
      setError({ from, text: e instanceof Error ? e.message : "That didn't work. Try again." });
    } finally {
      setBusy(null);
    }
  }
  const upload = (file?: File | null) => file && run("zip", async () => setSummary(await importZip(file)));

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.35fr_1fr] md:gap-5">
      <div className="panel">
        <h2 className="h2">Upload your export</h2>
        <p className="mt-2 text-dust">The full picture: your watchlist, ratings, diary and reviews.</p>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 marker:text-dust">
          <li>
            Open{" "}
            <a
              href="https://letterboxd.com/settings/data/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-ticket underline underline-offset-4"
            >
              Letterboxd&apos;s data settings
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>{" "}
            (under Settings, then Data) and choose Export your data.
          </li>
          <li>Drop the ZIP here. No need to unzip it.</li>
        </ol>
        <input
          ref={input}
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void upload(e.dataTransfer.files[0]);
          }}
          className={`mt-5 flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-5 font-semibold transition-colors ${
            over ? "border-ticket bg-velvet-700" : "border-velvet-500 bg-velvet-800 hover:border-ticket"
          }`}
        >
          {busy === "zip" ? (
            <Spinner label="Reading your films" />
          ) : (
            <>
              <FolderUp className="h-7 w-7 text-ticket" aria-hidden />
              <span>
                Choose your ZIP <span className="hidden font-normal text-dust md:inline">or drop it here</span>
              </span>
            </>
          )}
        </button>
        {summary && (
          <p role="status" className="mt-4">
            Added {count(summary.watched, "film")} seen, {count(summary.ratings, "rating")} and{" "}
            {count(summary.watchlist, "film")} on your watchlist.
          </p>
        )}
        {error?.from === "zip" && (
          <div className="mt-4">
            <ErrorNote>{error.text}</ErrorNote>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            void run("feed", () => startWithFeed(name.trim().replace(/^@/, "")));
          }}
        >
          <h2 className="text-[1.75rem] leading-none">Just use my username</h2>
          <p className="mt-2 text-dust">Quicker, but it only finds your latest diary entries, and no watchlist.</p>
          <label htmlFor="lb-username" className="mt-4 block text-sm font-medium">
            Letterboxd username
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="lb-username"
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              maxLength={60}
            />
            <button type="submit" className="btn-quiet shrink-0" disabled={busy !== null || !name.trim()}>
              {busy === "feed" ? <Spinner label="Fetching" /> : "Go"}
            </button>
          </div>
          {error?.from === "feed" && (
            <div className="mt-4">
              <ErrorNote>{error.text}</ErrorNote>
            </div>
          )}
        </form>
        {sample && (
          <div className="px-1">
            <button type="button" className="btn-text" disabled={busy !== null} onClick={() => run("sample", startWithSample)}>
              Look around with a sample library
            </button>
            {error?.from === "sample" && <ErrorNote>{error.text}</ErrorNote>}
          </div>
        )}
      </div>
    </div>
  );
}
