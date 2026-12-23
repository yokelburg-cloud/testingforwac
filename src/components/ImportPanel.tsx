"use client";

import { ExternalLink, FolderUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { AskFirst, ErrorNote, Shown, Spinner } from "@/components/ui";
import { closeKeyboard } from "@/lib/ios";
import { Replaces, useLibrary } from "@/lib/library";
import type { ImportSummary } from "@/lib/types";

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

/** Bring a library in: the export ZIP, or a public username for a quick look. */
export function ImportPanel({ sample = false, onDone }: { sample?: boolean; onDone?: () => void }) {
  const { profile, importZip, startWithFeed, startWithSample, restoreBackup } = useLibrary();
  const real = profile !== null && profile.origin !== "sample";
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"zip" | "feed" | "sample" | null>(null);
  const [error, setError] = useState<{ from: "zip" | "feed" | "sample"; text: string } | null>(null);
  const [ask, setAsk] = useState<{ from: "zip" | "feed" | "sample"; text: string; yes: () => void } | null>(null);
  const [over, setOver] = useState(false);
  const [name, setName] = useState("");
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  async function run(from: "zip" | "feed" | "sample", job: (sure: boolean) => Promise<unknown>, sure = false) {
    if (busy) return;
    setBusy(from);
    setError(null);
    setAsk(null);
    try {
      await job(sure);
      onDone?.();
      if (from !== "zip" || !onDone) {
        router.push("/");
        window.scrollTo(0, 0);
      }
    } catch (e) {
      if (e instanceof Replaces) setAsk({ from, text: e.message, yes: () => void run(from, job, true) });
      else setError({ from, text: e instanceof Error ? e.message : "That didn't work. Try again." });
    } finally {
      setBusy(null);
    }
  }
  const upload = (file?: File | null) =>
    file &&
    run("zip", async (sure) => {
      if (/\.json$/i.test(file.name)) await restoreBackup(file, sure);
      else setSummary(await importZip(file, sure));
    });
  const question = ask && (
    <Shown>
      <AskFirst text={ask.text} onYes={ask.yes} onNo={() => setAsk(null)} />
    </Shown>
  );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.35fr_1fr] md:gap-5">
      {!real && (
        // Until the films have loaded, `real` can't tell, so go by the mark set before first paint.
        <div className={`${profile ? "" : "if-new "}if-ios-tab panel md:col-span-2`}>
          <h2 className="h2">Put it on your Home Screen first</h2>
          <p className="mt-2 text-dust">
            Safari can clear a site you haven&apos;t opened for a while. The app on your Home Screen keeps its own films, so bring them in there, not here.
          </p>
          <ol className="mt-4 list-decimal space-y-1.5 pl-5 marker:text-dust">
            <li>Get your export, using the link below. If your phone shows no export button, do it on a computer, send yourself the ZIP and save it in Files, under Downloads.</li>
            <li>Come back to this page and tap Share (it may be behind the &hellip; button), then Add to Home Screen. Leave Open as Web App on.</li>
            <li>Open the new icon and choose your ZIP there.</li>
          </ol>
        </div>
      )}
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
          <li>
            Choose the ZIP below. No need to unzip it.<span className="if-ios"> It&apos;s in Files, under Downloads.</span>
            <span className="hidden md:inline"> If your Mac has already unzipped it, right-click the folder, choose Compress and use the new ZIP.</span>
          </li>
        </ol>
        <input
          ref={input}
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed,.json,application/json"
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
        <p className="mt-3 text-sm text-dust">Saved a backup from this app? Choose that file here instead.</p>
        {ask?.from === "zip" && question}
        {summary && (
          <p role="status" className="mt-4">
            Added {count(summary.watched, "film")} seen, {count(summary.ratings, "rating")} and{" "}
            {count(summary.watchlist, "film")} on your watchlist.
          </p>
        )}
        {error?.from === "zip" && (
          <Shown>
            <ErrorNote>{error.text}</ErrorNote>
          </Shown>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            closeKeyboard();
            void run("feed", (sure) => startWithFeed(name.trim().replace(/^@/, ""), sure));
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
          {ask?.from === "feed" && question}
          {error?.from === "feed" && (
            <Shown>
              <ErrorNote>{error.text}</ErrorNote>
            </Shown>
          )}
        </form>
        {sample && !real && (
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
