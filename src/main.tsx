import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

const collabPreviewBySignal = {
  "movie:A2:next": { game: "A", preview: "A2.webp" },
  "movie:B2:search": { game: "B", preview: "B2.webp" },
  "movie:C2:open": { game: "C", preview: "C2.webp" },
} as const;

type CollabGame = "A" | "B" | "C";
type CollabWindow = Window & {
  __ACTIVE_COLLAB_GAME__?: CollabGame;
  __COLLAB_SOURCES__?: Record<CollabGame, { movie?: string; category?: string }>;
};

// Preserve the validated movie/category from the sandboxed preview for the later S.webp submit.
window.addEventListener("message", (event) => {
  const data = event.data;
  if (event.origin !== "null" || !data || typeof data !== "object") return;

  const signal = typeof data.type === "string" ? data.type : "";
  const selection = collabPreviewBySignal[signal as keyof typeof collabPreviewBySignal];
  if (!selection || typeof data.movie !== "string" || typeof data.category !== "string") return;

  const dialog = document.querySelector<HTMLDialogElement>(
    `dialog.lg-image-preview[open][data-preview="${selection.preview}"][data-artwork-base]`
  );
  const frame = dialog?.querySelector<HTMLIFrameElement>("iframe");
  if (!frame || frame.contentWindow !== event.source) return;

  const movie = data.movie.trim();
  const category = data.category.trim();
  if (!movie || !category) return;

  const collabWindow = window as CollabWindow;
  collabWindow.__COLLAB_SOURCES__ ||= { A: {}, B: {}, C: {} };
  collabWindow.__ACTIVE_COLLAB_GAME__ = selection.game;
  collabWindow.__COLLAB_SOURCES__[selection.game] = { movie, category };
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><App /></React.StrictMode>
);

// Install the offline cache after rendering so the first-visit loading screen remains visible.
if ("serviceWorker" in navigator) {
  void navigator.serviceWorker.register("/service-worker.js").catch(() => undefined);
}