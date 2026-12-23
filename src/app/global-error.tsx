"use client";

/**
 * Shown when something fails around the page rather than in it, such as code
 * that couldn't download on a weak signal. The layout and its styles are gone
 * by then, so this brings its own.
 */
export default function GlobalError() {
  return (
    <html lang="en-GB">
      <body style={{ margin: 0, minHeight: "100vh", background: "#1a0409", color: "#fff1ec", font: "1.125rem/1.5 system-ui, sans-serif" }}>
        <title>That didn&apos;t load</title>
        <main style={{ maxWidth: "32rem", margin: "0 auto", padding: "5rem 1.5rem" }}>
          <h1 style={{ margin: 0, fontSize: "2.25rem", fontWeight: 700, lineHeight: 1.1 }}>That didn&apos;t load</h1>
          <p style={{ margin: "1rem 0 1.75rem" }}>You may have lost signal. Your films are still on this device.</p>
          <button
            type="button"
            onClick={() => location.reload()}
            style={{ minHeight: "3rem", padding: "0 1.75rem", border: 0, borderRadius: "0.375rem", background: "#ffb9c4", color: "#2b0710", font: "600 1.0625rem system-ui, sans-serif" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
