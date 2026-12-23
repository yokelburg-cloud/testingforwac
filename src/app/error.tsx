"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="page">
      <h1 className="h1">The film snapped</h1>
      <p className="lede mt-4">Something went wrong on this page. Your library is safe.</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" className="btn-ticket" onClick={() => retry()}>
          Try again
        </button>
        <a href="/" className="btn-quiet">
          Go to Tonight
        </a>
      </div>
    </div>
  );
}
