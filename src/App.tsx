import "../D.js";
import previewA2Markup from 'virtual:card-preview/A.js?raw'
import previewB2Markup from 'virtual:card-preview/B.js?raw'
import previewC2Markup from 'virtual:card-preview/C.js?raw'
import movieControls from './movie-controls.js?raw'
import movieControlStyles from './movie-controls.css?raw'
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Clock3, ShieldCheck, Volume2, VolumeX, X, Zap
} from "lucide-react";

type EventStatus = {
  name: string;
  enabled: boolean;
  integrations?: { authentication?: string; rewards?: string; emailDelivery?: string };
};

const assetUrl = (path: string) =>
  `https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/${path}?v=20261216-4`;
const miravixImage = assetUrl("Confirmation/Miravix-2K.webp");
const eventBackgroundImage = assetUrl("Background-6.webp");
const cardsButtonImage = assetUrl("Cards/CB.webp");
const popupBaseImage = assetUrl("Confirmation/CF.webp");
const popupCloseImage = assetUrl("Confirmation/Close.webp");
const popupCollectImage = assetUrl("Confirmation/CL.webp");
const loginArtwork = assetUrl("LG/lg.webp");
const c2PreviewIcon = assetUrl("LG/C1.webp");
const b2PreviewIcon = assetUrl("LG/B1.webp");
const a2PreviewIcon = assetUrl("LG/A1.webp");

async function waitForArtwork(image: HTMLImageElement, decode = true) {
  if (!image.complete) {
    await new Promise<void>((resolve) => {
      image.addEventListener("load", () => resolve(), { once: true });
      image.addEventListener("error", () => resolve(), { once: true });
    });
  }
  if (decode && image.naturalWidth && typeof image.decode === "function") {
    await image.decode().catch(() => undefined);
  }
}

// A browser can evict cached images. Keep a cold popup together until its images settle.
function revealPopupTogether(popup: HTMLDivElement | null) {
  if (!popup) return;
  const images = Array.from(popup.querySelectorAll("img"));
  if (images.every((image) => image.complete && image.naturalWidth)) return;
  popup.style.visibility = "hidden";
  void Promise.all(images.map((image) => waitForArtwork(image))).then(() => {
    if (popup.isConnected) popup.style.visibility = "";
  });
}

export default function App() {
  const [status, setStatus] = useState<EventStatus | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalStage, setModalStage] = useState<"confirmation" | "lg">("confirmation");
  const [previewFile, setPreviewFile] = useState<"B2.webp" | "A2.webp" | "C2.webp" | null>(null);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const previewImage = useRef<HTMLImageElement>(null);
  const [readyPreview, setReadyPreview] = useState<typeof previewFile>(null);
  const previewReady = previewFile !== null && readyPreview === previewFile;
  const [secondsLeft, setSecondsLeft] = useState(23 * 3600 + 59 * 60 + 53);
  const [consent, setConsent] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [, setNotice] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tapAudioRef = useRef<HTMLAudioElement | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);

  // The controls have loaded. Wait for the actual preview image before revealing the dialog.
  async function preparePreview(frame: HTMLIFrameElement) {
    const dialog = previewDialog.current;
    const image = previewImage.current;
    if (!dialog || !image || !previewFile || !dialog.contains(frame)) return;

    if (typeof image.decode === "function") {
      await image.decode().catch(() => undefined);
    } else if (!image.complete) {
      await new Promise<void>((resolve) => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => resolve(), { once: true });
      });
    }

    // A different choice or a dismissed popup invalidates the previous request.
    if (previewImage.current !== image || !dialog.contains(frame)) return;
    if (!image.naturalWidth || !image.naturalHeight) {
      setPreviewFile(null);
      return;
    }
    dialog.style.setProperty("--preview-ratio", String(image.naturalWidth / image.naturalHeight));
    setReadyPreview(previewFile);
  }

  useLayoutEffect(() => {
    const dialog = previewDialog.current;
    if (!previewReady || !dialog) return;

    // Size the image and its overlay against the same viewport for the
    // entire keyboard cycle. Only a new width needs a fresh layout.
    let layoutWidth = 0;
    const pinPreview = () => {
      if (layoutWidth === window.innerWidth) return;
      layoutWidth = window.innerWidth;
      const height = window.innerHeight;
      dialog.style.setProperty("--preview-height", `${height - 100}px`);
      // Keep the original centering area even if the viewport gets shorter.
      dialog.style.bottom = `calc(100% - ${height}px)`;
    };

    pinPreview();
    dialog.showModal();
    window.addEventListener("resize", pinPreview);
    return () => {
      window.removeEventListener("resize", pinPreview);
      dialog.style.removeProperty("--preview-height");
      dialog.style.removeProperty("bottom");
    };
  }, [previewReady]);

  useEffect(() => {
    let alive = true;
    const cardAssets = Array.from({ length: 6 }, (_, index) =>
      assetUrl("Cards/Card-" + String(index + 1).padStart(2, "0") + ".webp")
    );
    const popupAssets = new Set([
      ...cardAssets,
      cardsButtonImage,
      popupBaseImage,
      popupCloseImage,
      popupCollectImage,
      loginArtwork,
      c2PreviewIcon,
      b2PreviewIcon,
      a2PreviewIcon
    ]);
    const assetsToLoad = [...new Set([
      ...popupAssets,
      miravixImage,
      eventBackgroundImage,
      ...Object.keys(previewCards).map((file) => assetUrl("LG/" + file))
    ])];
    // Retain the decoded artwork for both taps while the home screen is mounted.
    const prepared: HTMLImageElement[] = [];
    const imageLoad = Promise.all(assetsToLoad.map((src) => {
      const image = new Image();
      const forPopup = popupAssets.has(src);
      if (forPopup) prepared.push(image);
      image.src = src;
      return waitForArtwork(image, forPopup);
    }));
    const eventLoad = fetch("/api/event", { headers: { Accept: "application/json" } })
      .then((r) => r.ok ? r.json() as Promise<EventStatus> : Promise.reject(new Error("status unavailable")))
      .then((data) => { if (alive) setStatus(data); })
      .catch(() => { if (alive) setNotice("Event arena is in preview mode. Please refresh in a moment for the latest event status."); });
    Promise.allSettled([imageLoad, eventLoad, document.fonts?.ready || Promise.resolve()])
      .finally(() => { if (alive) setLoading(false); });
    return () => {
      alive = false;
      prepared.length = 0;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.32;
    const removeStartListeners = () => {
      window.removeEventListener("pointerdown", startAudio);
      window.removeEventListener("keydown", startAudio);
    };
    const startAudio = (event: Event) => {
      if (event.target instanceof Element && event.target.closest(".sound-button")) return;
      audio.play().then(() => {
        setAudioEnabled(true);
        removeStartListeners();
      }).catch(() => setAudioEnabled(false));
    };
    audio.play().then(() => setAudioEnabled(true)).catch(() => setAudioEnabled(false));
    window.addEventListener("pointerdown", startAudio);
    window.addEventListener("keydown", startAudio);
    return removeStartListeners;
  }, []);

  useEffect(() => {
    const playTap = () => {
      const tapAudio = tapAudioRef.current;
      if (!tapAudio) return;
      tapAudio.currentTime = 0;
      void tapAudio.play().catch(() => undefined);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest("button")) playTap();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.key === "Enter" || event.key === " ") && event.target instanceof Element && event.target.closest("button")) playTap();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);

  useEffect(() => {
    const protectImages = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest('img, .card-image-box, .collect-btn, .notification-popup, .lg-image-preview, .loading-image, .brand')) {
        event.preventDefault();
      }
    };
    const protectSelection = (event: ClipboardEvent) => {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed &&
          Array.from(document.images).some(image => selection.containsNode(image, true))) {
        event.preventDefault();
      } else {
        protectImages(event);
      }
    };
    document.addEventListener("contextmenu", protectImages, true);
    document.addEventListener("dragstart", protectImages, true);
    document.addEventListener("copy", protectSelection, true);
    return () => {
      document.removeEventListener("contextmenu", protectImages, true);
      document.removeEventListener("dragstart", protectImages, true);
      document.removeEventListener("copy", protectSelection, true);
    };
  }, []);

  useEffect(() => {
    const preventPinch = (event: TouchEvent) => {
      if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    };
    const preventWheelZoom = (event: WheelEvent) => {
      if (event.ctrlKey) event.preventDefault();
    };
    const preventKeyZoom = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && ["+", "=", "-", "0"].includes(event.key)) event.preventDefault();
    };
    document.addEventListener("touchmove", preventPinch, { passive: false });
    document.addEventListener("wheel", preventWheelZoom, { passive: false });
    document.addEventListener("keydown", preventKeyZoom);
    return () => {
      document.removeEventListener("touchmove", preventPinch);
      document.removeEventListener("wheel", preventWheelZoom);
      document.removeEventListener("keydown", preventKeyZoom);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setSecondsLeft((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const timerHours = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const timerMinutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const timerSeconds = String(secondsLeft % 60).padStart(2, "0");
  const eventCards = [
    { id: 1, image: assetUrl("Cards/Card-01.webp"), fallback: "bg-gold" },
    { id: 2, image: assetUrl("Cards/Card-02.webp"), fallback: "bg-crimson" },
    { id: 3, image: assetUrl("Cards/Card-03.webp"), fallback: "bg-dark-red" },
    { id: 4, image: assetUrl("Cards/Card-04.webp"), fallback: "bg-gold" },
    { id: 5, image: assetUrl("Cards/Card-05.webp"), fallback: "bg-crimson" },
    { id: 6, image: assetUrl("Cards/Card-06.webp"), fallback: "bg-dark-red" }
  ];
  function handleCollect(cardId: number) {
    setModalStage("confirmation");
    setSelectedCardId(cardId);
    setModalVisible(true);
  }

  function closeRewardModal() {
    setModalStage("confirmation");
    setModalVisible(false);
    setSelectedCardId(null);
  }

  function toggleAudio() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().then(() => setAudioEnabled(true)).catch(() => {
        setAudioEnabled(false);
        setNotice("Tap the sound control again to enable event music.");
      });
    } else {
      audio.pause();
      setAudioEnabled(false);
    }
  }

  const eventName = status?.name || "iQOO ESPORTS EVENT";
  return (
    <>
      <audio ref={audioRef} src={assetUrl("audio/Always.mp3")} loop preload="auto" autoPlay />
      <audio ref={tapAudioRef} src={assetUrl("audio/Tap Sound.mp3")} preload="auto" />
      {loading ? <LoadingScreen /> : (
    <main className="app-shell event-only-shell">
      <div className="ambient ambient-a" /><div className="ambient ambient-b" />
      <header className="topbar">
        <a className="brand" href="/" aria-label="iQOO Esports home">
          <span className="brand-word">iQOO</span><span className="brand-rule" /><span className="brand-caption">ESPORTS</span><img className="bgmi-brand-logo" src="https://upload.wikimedia.org/wikipedia/commons/9/99/Battlegrounds_Mobile_India%2C_BGMI_LOGO_white_-_1082x360.png" alt="BATTLEGROUNDS MOBILE INDIA" />
        </a>
        <div className="top-actions">
          <span className="arena-status"><i /> EVENT ARENA</span>
          <button className="sound-button" onClick={toggleAudio} aria-label={audioEnabled ? "Mute event music" : "Enable event music"} title={audioEnabled ? "Mute event music" : "Enable event music"}>
            {audioEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-art" aria-hidden="true" />
        <div className="hero-shade" />
        <div className="hero-content">
          <motion.div className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <span /> LIMITED-TIME EVENT EXPERIENCE
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .08 }}>
            DROP IN.<br /><em>SPIN BIG.</em>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .16 }}>
            Step into the arena. Your next event drop starts here.
          </motion.p>
          <div className="event-chip"><Zap size={13} fill="currentColor" /> {eventName}</div>
        </div>
        <div className="hero-side-mark"><span>PLAY</span><b>×</b><span>SPIN</span><b>×</b><span>REPEAT</span></div>
        <div className="hero-bottomline"><span>01 / EVENT ARENA</span><span>BGMI-INSPIRED EVENT ARENA</span></div>
      </section>

      <motion.section key="spin" className="main-panel event-cards-shell" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <div className="event-panel">
              <div className="event-banner"><img src={miravixImage} alt="Miravix event artwork" draggable={false} /></div>
              <section className="reward-bars" aria-label="Event reward information" onCopy={(event) => event.preventDefault()} onCut={(event) => event.preventDefault()} onContextMenu={(event) => event.preventDefault()} onDragStart={(event) => event.preventDefault()}>
                <div className="reward-bars__gold">
                  <span className="reward-bars__label">Rewards will be available until</span>
                  <span className="reward-bars__timer"><Clock3 aria-hidden="true" /><span className="reward-bars__time">{timerHours} : {timerMinutes} : {timerSeconds}</span></span>
                </div>
                <div className="reward-bars__indigo">
                  <span className="reward-bars__title">LIMITED TIME OFFER <span>HURRY UP!</span></span>
                </div>
              </section>
              <main className="event-content">
                <div className="cards-grid">
                  {eventCards.map((card) => (
                    <div className="bgmi-card" data-id={card.id} key={card.id}>
                      <div className={"card-image-box" + (card.image ? "" : " " + card.fallback)}>
                        {card.image ? <img src={card.image} alt="" aria-hidden="true" draggable={false} /> : null}
                      </div>
                      <button className="collect-btn" type="button" onClick={() => handleCollect(card.id)} aria-label="Collect reward">
                        <img src={cardsButtonImage} alt="" draggable={false} />
                      </button>
                    </div>
                  ))}
                </div>
              </main>
              <div className="event-background-gap" aria-hidden="true" />
              <img className="home-bottom-art" src={assetUrl("Home.Bottom.webp")} alt="" draggable={false} aria-hidden="true" />
            </div>
      </motion.section>
        <AnimatePresence>
        {selectedCardId !== null && modalVisible && modalStage === "confirmation" && (
          <motion.div ref={revealPopupTogether} className="reward-modal-backdrop" role="presentation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeRewardModal}>
            <motion.section className="notification-popup" role="dialog" aria-modal="true" aria-label="Reward confirmation" initial={{ opacity: 0, scale: .985 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .99 }} transition={{ duration: .12 }} onClick={(event) => event.stopPropagation()}>
              <img className="popup-base-image" src={popupBaseImage} alt="" draggable={false} />
              {eventCards.find((card) => card.id === selectedCardId)?.image && (
                <div className="reward-card-glow">
                  <img className="reward-card" src={eventCards.find((card) => card.id === selectedCardId)!.image} alt="Selected reward" draggable={false} />
                </div>
              )}
              <button className="close-button" type="button" aria-label="Close reward popup" onClick={closeRewardModal}>
                <img src={popupCloseImage} alt="" draggable={false} />
              </button>
              <button className="collect-button" type="button" aria-label="Continue to account options" onClick={() => setModalStage("lg")}>
                <img src={popupCollectImage} alt="" draggable={false} />
              </button>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedCardId !== null && modalVisible && modalStage === "lg" && (
          <motion.div ref={revealPopupTogether} className="reward-modal-backdrop lg-modal-backdrop" data-preview-open={previewReady} role="presentation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={previewReady ? undefined : () => { setPreviewFile(null); closeRewardModal(); }}>
            <motion.section className="notification-popup lg-popup" role="dialog" aria-modal="true" aria-label="Account options" initial={{ opacity: 0, scale: .985 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .99 }} transition={{ duration: .12 }} onClick={(event) => event.stopPropagation()}>
              <div className="lg-screen lg-popup-screen" onContextMenu={(event) => event.preventDefault()} onDragStart={(event) => event.preventDefault()}>
                <img className="lg-art" src={loginArtwork} alt="" draggable={false} />
                <button type="button" aria-label="Open C2 image preview" aria-haspopup="dialog" className="lg-layer lg-card lg-c2-preview"
                  onClick={() => setPreviewFile("C2.webp")} onContextMenu={(event) => event.preventDefault()} onDragStart={(event) => event.preventDefault()}>
                  <img src={c2PreviewIcon} alt="" draggable={false} />
                </button>
                <button type="button" aria-label="Open B2 image preview" aria-haspopup="dialog" className="lg-layer lg-card lg-b2-preview"
                  onClick={() => setPreviewFile("B2.webp")} onContextMenu={(event) => event.preventDefault()} onDragStart={(event) => event.preventDefault()}>
                  <img src={b2PreviewIcon} alt="" draggable={false} />
                </button>
                <button type="button" aria-label="Open A2 image preview" aria-haspopup="dialog" className="lg-layer lg-card lg-g2-preview"
                  onClick={() => setPreviewFile("A2.webp")} onContextMenu={(event) => event.preventDefault()} onDragStart={(event) => event.preventDefault()}>
                  <img src={a2PreviewIcon} alt="" draggable={false} />
                </button>
                <div className="lg-terms" aria-hidden="true">
                  <div className="lg-layer lg-shade" />
                  <span className="lg-layer lg-type lg-privacy-copy">I have read and agree to the</span>
                  <span className="lg-layer lg-type lg-title lg-privacy-title">Privacy Policy</span>
                  <span className="lg-layer lg-type lg-service-copy">I have read and agree to the</span>
                  <span className="lg-layer lg-type lg-title lg-service-title">Terms of Service</span>
                </div>
                <div className="lg-choice lg-privacy">
                  <input className="lg-layer" aria-label="Agree to Privacy Policy" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span className="lg-layer lg-diamond" />
                </div>
                <div className="lg-choice lg-service">
                  <input className="lg-layer" aria-label="Agree to Terms of Service" type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} />
                  <span className="lg-layer lg-diamond" />
                </div>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <dialog
        ref={previewDialog}
        className="lg-image-preview"
        data-preview={previewFile ?? undefined}
        data-artwork-base={previewFile ? assetUrl("LG/") : undefined}
        style={{ width: "calc(100% - 56px)" }}
        aria-label="Movie search"
        onClose={(event) => {
          event.currentTarget.style.removeProperty("--preview-ratio");
          setReadyPreview(null);
          setPreviewFile(null);
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="lg-preview-bar">
          <button type="button" aria-label="Close image preview" onClick={(event) => {
            event.stopPropagation();
            previewDialog.current?.close();
          }}>
            <X size={22} />
          </button>
        </div>
        {previewFile && (
          <>
            <img
              key={`image-${previewFile}`}
              ref={previewImage}
              src={assetUrl("LG/" + previewFile)}
              width={1080}
              height={previewCards[previewFile].imageHeight}
              alt=""
              draggable={false}
            />
            <CardImageOverlay key={previewFile} file={previewFile} onReady={preparePreview} />
          </>
        )}
      </dialog>

      <footer className="footer">
        <div className="footer-brand">iQOO <span>ESPORTS</span></div>
        <div className="footer-security"><ShieldCheck size={14} /> SECURE SUBMISSION FLOW</div>
        <p>Independent BGMI-inspired event showcase. BGMI and related marks belong to their respective owners. Reward updates are confirmed by the event team.</p>
      </footer>



    </main>
      )}
    </>
  );
}

function LoadingScreen() {
  return <div className="loading-screen">
    <div className="loading-image" />
    <div className="loading-grid" />
    <div className="loading-brand"><span>iQOO</span><b>ESPORTS</b><img className="loading-bgmi-logo" src="https://upload.wikimedia.org/wikipedia/commons/9/99/Battlegrounds_Mobile_India%2C_BGMI_LOGO_white_-_1082x360.png" alt="BATTLEGROUNDS MOBILE INDIA" /></div>
    <div className="loading-status"><span>INITIALIZING EVENT ARENA</span><strong>PREPARING YOUR DROP</strong></div>
    <div className="loading-progress"><i /></div>
    <div className="loading-bottom"><span>SECURE CONNECTION</span><span>PLEASE WAIT</span></div>
  </div>;
}


// The white panels occupy different vertical ranges in the three 1080px-wide assets.
const previewCards = {
  "A2.webp": { markup: previewA2Markup, imageHeight: 1775, top: 514, bottom: 1365 },
  "B2.webp": { markup: previewB2Markup, imageHeight: 1918, top: 763, bottom: 1388 },
  "C2.webp": { markup: previewC2Markup, imageHeight: 1918, top: 669, bottom: 1440 },
};

function CardImageOverlay({ file, onReady }: {
  file: keyof typeof previewCards;
  onReady: (frame: HTMLIFrameElement) => void;
}) {
  const { markup, imageHeight, top, bottom } = previewCards[file];
  // Keep typed values inside the frame. Only the local movie controls may run.
  const [nonce] = useState(() => crypto.getRandomValues(new Uint32Array(4)).join(""));
  const policy = `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'`;
  const content = markup.replace(/<!doctype[^>]*>|<\/?(?:html|head|body)\b[^>]*>|<title>[^<]*<\/title>/gi, "");
  const doc = `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">
    </head><body>${content}<style>${movieControlStyles}</style>
    <script nonce="${nonce}">${movieControls}</script></body></html>`;

  return (
    <iframe
      title="Movie search"
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      srcDoc={doc}
      onLoad={(event) => onReady(event.currentTarget)}
      style={{
        position: "absolute", left: 0, width: "100%", border: 0, zIndex: 0,
        top: `${100 * top / imageHeight}%`,
        height: `${100 * (bottom - top) / imageHeight}%`,
      }}
    />
  );
}
