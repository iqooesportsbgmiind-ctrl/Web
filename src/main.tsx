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

type ImmediateCollabLoader = {
  button: HTMLElement;
  buttonVisibility: string;
  clip: HTMLElement | null;
  clipHidden: boolean;
  loader: SVGSVGElement;
  observer: MutationObserver;
  validationTimer: number | null;
  safetyTimer: number;
  fetchStarted: boolean;
};

let immediateCollabLoader: ImmediateCollabLoader | null = null;

function isSButton(button: HTMLElement) {
  const image = button.querySelector<HTMLImageElement>("img");
  if (!image) return false;
  try {
    return new URL(image.currentSrc || image.src, location.href).pathname.endsWith("/S.webp");
  } catch {
    return false;
  }
}

function createImmediateCollabSpinner() {
  const svg = (tag: string) => document.createElementNS("http://www.w3.org/2000/svg", tag);
  const ring = svg("svg") as SVGSVGElement;
  ring.dataset.immediateCollabLoader = "";
  ring.setAttribute("viewBox", "-122 -122 244 244");
  ring.setAttribute("role", "status");
  ring.setAttribute("aria-label", "Loading");
  ring.setAttribute("stroke-width", "7");
  ring.setAttribute("stroke-linecap", "round");
  ring.style.cssText = `
    position: absolute; left: 50%; top: calc(50% + 10px); transform: translate(-50%, -50%);
    width: min(20%, 80px); height: auto; max-height: 60%; opacity: 0.8; pointer-events: none;
    filter: drop-shadow(0 0 1px rgba(0, 0, 0, .45));
  `;

  for (let index = 0; index < 24; index++) {
    const spoke = svg("path");
    spoke.setAttribute("d", "M59 0H118");
    spoke.setAttribute("transform", `rotate(${146 + index * 15})`);
    const pulse = svg("animate");
    pulse.setAttribute("attributeName", "stroke");
    pulse.setAttribute("values", "#fff;#fff;#191919;#191919;#fff");
    pulse.setAttribute("keyTimes", "0;0.3;0.46;0.98;1");
    pulse.setAttribute("dur", "1200ms");
    pulse.setAttribute("begin", `${(index - 24) * 50}ms`);
    pulse.setAttribute("repeatCount", "indefinite");
    spoke.append(pulse);
    ring.append(spoke);
  }
  return ring;
}

function stopImmediateCollabLoader(restoreForm: boolean) {
  const state = immediateCollabLoader;
  if (!state) return;
  immediateCollabLoader = null;
  if (state.validationTimer !== null) window.clearTimeout(state.validationTimer);
  window.clearTimeout(state.safetyTimer);
  state.observer.disconnect();
  state.loader.remove();
  if (restoreForm) {
    state.button.style.visibility = state.buttonVisibility;
    if (state.clip) state.clip.hidden = state.clipHidden;
  }
}

function startImmediateCollabLoader(button: HTMLElement) {
  if (!isSButton(button)) return null;
  if (immediateCollabLoader?.button === button) return immediateCollabLoader;
  stopImmediateCollabLoader(true);

  const pictures = button.parentElement;
  const panel = pictures?.parentElement;
  if (!(pictures instanceof HTMLElement) || !(panel instanceof HTMLElement)) return null;

  const fields = panel.querySelector<HTMLIFrameElement>('iframe[title="Player details"]');
  const clip = fields?.parentElement?.parentElement instanceof HTMLElement
    ? fields.parentElement.parentElement
    : null;
  const loader = createImmediateCollabSpinner();
  const observer = new MutationObserver(() => {
    const regularLoader = pictures.querySelector('svg[role="status"]:not([data-immediate-collab-loader])');
    if (regularLoader) stopImmediateCollabLoader(false);
  });
  const safetyTimer = window.setTimeout(() => stopImmediateCollabLoader(true), 20000);

  immediateCollabLoader = {
    button,
    buttonVisibility: button.style.visibility,
    clip,
    clipHidden: clip?.hidden ?? false,
    loader,
    observer,
    validationTimer: null,
    safetyTimer,
    fetchStarted: false,
  };

  button.style.visibility = "hidden";
  if (clip) clip.hidden = true;
  observer.observe(pictures, { childList: true });
  pictures.append(loader);
  return immediateCollabLoader;
}

// Show the existing processing state on the same click, before validation/email latency is visible.
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLElement>('span.collect-button[role="button"]');
  if (!button || !isSButton(button)) return;

  const state = startImmediateCollabLoader(button);
  if (!state) return;
  state.validationTimer = window.setTimeout(() => {
    if (!state.fetchStarted) stopImmediateCollabLoader(true);
  }, 1000);
}, true);

const nativeFetch = window.fetch.bind(window);
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const request = input instanceof Request ? input : null;
  const method = (init?.method || request?.method || "GET").toUpperCase();
  const url = new URL(request?.url || String(input), location.href);
  const collabSubmit = method === "POST" && url.origin === location.origin && url.pathname === "/api/collab-submit";
  if (!collabSubmit) return nativeFetch(input, init);

  const button = document.querySelector<HTMLElement>('dialog.lg-image-preview[open] span.collect-button[role="button"]');
  const state = immediateCollabLoader || (button ? startImmediateCollabLoader(button) : null);
  if (state) {
    state.fetchStarted = true;
    if (state.validationTimer !== null) {
      window.clearTimeout(state.validationTimer);
      state.validationTimer = null;
    }
  }

  try {
    const response = await nativeFetch(input, init);
    if (!response.ok) stopImmediateCollabLoader(true);
    return response;
  } catch (error) {
    stopImmediateCollabLoader(true);
    throw error;
  }
}) as typeof window.fetch;

window.addEventListener("collab:submit-error", () => stopImmediateCollabLoader(true));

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