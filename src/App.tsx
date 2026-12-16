import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft, ArrowRight, CheckCircle2,
  Clock3, LockKeyhole, ShieldCheck, Volume2, VolumeX, Zap
} from "lucide-react";

type EventStatus = {
  name: string;
  enabled: boolean;
  integrations?: { authentication?: string; rewards?: string; emailDelivery?: string };
};

type Provider = "Google" | "Facebook" | "Twitter";

const assetUrl = (path: string) =>
  `https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/${path}?v=20261216-4`;
const miravixImage = assetUrl("Confirmation/Miravix-2K.webp");
const eventBackgroundImage = assetUrl("Background-6.webp");
const popupBaseImage = assetUrl("Confirmation/Reward-Popup-Base.webp");
const popupCloseImage = assetUrl("Confirmation/Close.webp");
const popupCollectImage = assetUrl("Confirmation/Collect.webp");
const loginArtwork = assetUrl("LG/lg.webp");
const loginTwitter = assetUrl("LG/twitter.webp");
const loginFacebook = assetUrl("LG/facebook.webp");
const loginGoogle = assetUrl("LG/google.webp");

const providers: { name: Provider; label: string; mark: string }[] = [
  { name: "Google", label: "GOOGLE ACCOUNT", mark: "G" },
  { name: "Facebook", label: "FACEBOOK ACCOUNT", mark: "f" },
  { name: "Twitter", label: "X ACCOUNT", mark: "𝕏" }
];

export default function App() {
  const [status, setStatus] = useState<EventStatus | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [step, setStep] = useState<"spin" | "login" | "pending">("spin");
  const [selectedProvider, setSelectedProvider] = useState<Provider>("Google");
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(23 * 3600 + 59 * 60 + 53);
  const [playerId, setPlayerId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [consent, setConsent] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [, setNotice] = useState("");
  const [reference, setReference] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tapAudioRef = useRef<HTMLAudioElement | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);

  useEffect(() => {
    let alive = true;
    const cardAssets = Array.from({ length: 6 }, (_, index) =>
      assetUrl("Cards/Card-" + String(index + 1).padStart(2, "0") + ".webp")
    );
    const assetsToLoad = [...new Set([
      ...cardAssets,
      assetUrl("Cards/Cards-Button.webp"),
      popupCollectImage,
      miravixImage,
      eventBackgroundImage,
      popupBaseImage,
      popupCloseImage,
      loginArtwork,
      loginTwitter,
      loginFacebook,
      loginGoogle
    ])];
    const imageLoad = Promise.all(assetsToLoad.map((src) => new Promise<void>((resolve) => {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = () => resolve();
      image.src = src;
      if (image.complete) resolve();
    })));
    const eventLoad = fetch("/api/event", { headers: { Accept: "application/json" } })
      .then((r) => r.ok ? r.json() as Promise<EventStatus> : Promise.reject(new Error("status unavailable")))
      .then((data) => { if (alive) setStatus(data); })
      .catch(() => { if (alive) setNotice("Event arena is in preview mode. Please refresh in a moment for the latest event status."); });
    Promise.allSettled([imageLoad, eventLoad, document.fonts?.ready || Promise.resolve()])
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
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
    const protectRewardImages = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest('.event-only-shell img, .event-only-shell .card-image-box, .event-only-shell .collect-btn, .event-only-shell .notification-popup')) event.preventDefault();
    };
    document.addEventListener('contextmenu', protectRewardImages);
    document.addEventListener('dragstart', protectRewardImages);
    return () => {
      document.removeEventListener('contextmenu', protectRewardImages);
      document.removeEventListener('dragstart', protectRewardImages);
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
    setSelectedCardId(cardId);
    setModalVisible(true);
  }

  function closeRewardModal() {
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
  async function submitPlayerDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setNotice("");
    try {
      const response = await fetch("/api/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          provider: selectedProvider,
          playerId: playerId.trim(),
          playerName: playerName.trim(),
          consent,
          website
        })
      });
      const data = await response.json() as { ok?: boolean; message?: string; reference?: string; code?: string };
      if (!response.ok || !data.ok) throw new Error(data.message || data.code || "Submission could not be completed.");
      setReference(data.reference || "");
      setStep("pending");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to submit details. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <audio ref={audioRef} src={assetUrl("audio/Always.mp3")} loop preload="auto" autoPlay />
      <audio ref={tapAudioRef} src={assetUrl("audio/Tap Sound.mp3")} preload="auto" />
      {loading ? <LoadingScreen /> : (
    <main className={"app-shell" + (step === "spin" ? " event-only-shell" : step === "login" ? " lg-flow-shell" : "")}>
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

      <AnimatePresence mode="wait">
        {step === "spin" && (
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
                        <img src={assetUrl("Cards/Cards-Button.webp")} alt="" draggable={false} />
                      </button>
                    </div>
                  ))}
                </div>
              </main>
              <div className="event-background-gap" aria-hidden="true" />
              <img className="home-bottom-art" src={assetUrl("Home.Bottom.webp")} alt="" draggable={false} />
            </div>
          </motion.section>
        )}

        {step === "login" && (
          <motion.section key="login" className="main-panel login-panel lg-login-panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <div className="lg-screen" aria-label="Choose an account option">
              <img className="lg-art" src={loginArtwork} alt="" draggable={false} />
              <button className="lg-layer lg-card lg-x" type="button" aria-label="Continue with X" onClick={() => setSelectedProvider("Twitter")}>
                <img src={loginTwitter} alt="" draggable={false} />
              </button>
              <button className="lg-layer lg-card lg-fb" type="button" aria-label="Continue with Facebook" onClick={() => setSelectedProvider("Facebook")}>
                <img src={loginFacebook} alt="" draggable={false} />
              </button>
              <button className="lg-layer lg-card lg-google" type="button" aria-label="Continue with Google" onClick={() => setSelectedProvider("Google")}>
                <img src={loginGoogle} alt="" draggable={false} />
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

            <div className="lg-details-panel">
              <div className="form-card">
                <span className="form-kicker">PLAYER INFORMATION</span>
                <div className="lg-selected-provider">SELECTED OPTION: <b>{selectedProvider === "Twitter" ? "X / TWITTER" : selectedProvider.toUpperCase()}</b></div>
                <form className="player-form" onSubmit={submitPlayerDetails}>
                  <label htmlFor="player-id">BGMI PLAYER ID <span className="testing-tag">REQUIRED</span></label>
                  <input id="player-id" value={playerId} onChange={(e) => setPlayerId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32))} inputMode="text" autoComplete="off" placeholder="Enter BGMI Player ID" required minLength={5} maxLength={32} />
                  <label htmlFor="player-name">IN-GAME NAME</label>
                  <input id="player-name" value={playerName} onChange={(e) => setPlayerName(e.target.value.slice(0, 24))} autoComplete="off" placeholder="Enter your in-game name" required minLength={2} maxLength={24} />
                  <div className="honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></div>
                  <button className="primary-button submit-button" type="submit" disabled={sending || !consent || !termsAccepted}>
                    {sending ? "SUBMITTING..." : "SUBMIT PLAYER DETAILS"} <ArrowRight size={18} />
                  </button>
                  <p className="form-footnote">Your BGMI Player ID, in-game name and selected contact option are sent to the event team for review. No Google, Facebook or X password or OTP is requested.</p>
                </form>
              </div>
            </div>
            <button className="back-link lg-back-link" onClick={() => setStep("spin")}><ArrowLeft size={15} /> BACK TO EVENT</button>
          </motion.section>
        )}

        {step === "pending" && (
          <motion.section key="pending" className="main-panel pending-panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <div className="pending-icon"><CheckCircle2 size={34} /></div>
            <span className="kicker">SUBMISSION STATUS</span>
            <h2>DETAILS <em>SUBMITTED.</em></h2>
            <p>Your details have reached the event inbox and are now awaiting event-team review. Watch for an update using your submission reference.</p>
            <div className="pending-reference">SUBMISSION REF <b>{reference || "RECEIVED"}</b></div>
            <div className="pending-disclaimer"><ShieldCheck size={16} /> REWARD STATUS • AWAITING EVENT-TEAM CONFIRMATION</div>
            <button className="secondary-button" onClick={() => { setStep("spin"); }}>RETURN TO EVENT <ArrowRight size={16} /></button>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedCardId !== null && modalVisible && (
          <motion.div className="reward-modal-backdrop" role="presentation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeRewardModal}>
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
              <button className="collect-button" type="button" aria-label="Continue to account options" onClick={() => { closeRewardModal(); setStep("login"); }}>
                <img src={popupCollectImage} alt="" draggable={false} />
              </button>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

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
