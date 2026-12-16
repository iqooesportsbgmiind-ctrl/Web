import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft, ArrowRight, CheckCircle2,
  LockKeyhole, ShieldCheck, Volume2, VolumeX, X, Zap
} from "lucide-react";

type EventStatus = {
  name: string;
  enabled: boolean;
  integrations?: { authentication?: string; rewards?: string; emailDelivery?: string };
};

type Provider = "Google" | "Facebook" | "Twitter";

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
  const [floatingCard, setFloatingCard] = useState<{ id: number; left: number; top: number; width: number; height: number } | null>(null);
  const modalTimerRef = useRef<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(23 * 3600 + 59 * 60 + 53);
  const [playerId, setPlayerId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [reference, setReference] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tapAudioRef = useRef<HTMLAudioElement | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);

  useEffect(() => {
    let alive = true;
    const cardAssets = Array.from({ length: 6 }, (_, index) =>
      "https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Card-" + String(index + 1).padStart(2, "0") + ".webp"
    );
    const assetsToLoad = [
      ...cardAssets,
      "https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/Cards-Button.webp",
      "https://upload.wikimedia.org/wikipedia/commons/9/99/Battlegrounds_Mobile_India%2C_BGMI_LOGO_white_-_1082x360.png",
      "https://static.wixstatic.com/media/75a354_044ccfbabec0424d811f7c8be8f75fef~mv2.jpg/v1/fill/w_1000%2Ch_523%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01/75a354_044ccfbabec0424d811f7c8be8f75fef~mv2.jpg"
    ];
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
      if (target instanceof Element && target.closest('.event-only-shell .card-image-box img, .event-only-shell .collect-btn img')) event.preventDefault();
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
  const assetBase = "https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Cards/";
  const eventCards = [
    { id: 1, image: assetBase + "Card-01.webp", fallback: "bg-gold" },
    { id: 2, image: assetBase + "Card-02.webp", fallback: "bg-crimson" },
    { id: 3, image: assetBase + "Card-03.webp", fallback: "bg-dark-red" },
    { id: 4, image: assetBase + "Card-04.webp", fallback: "bg-gold" },
    { id: 5, image: assetBase + "Card-05.webp", fallback: "bg-crimson" },
    { id: 6, image: assetBase + "Card-06.webp", fallback: "bg-dark-red" }
  ];
  function handleCollect(cardId: number, event: MouseEvent<HTMLButtonElement>) {
    if (floatingCard) return;
    const imageBox = event.currentTarget.closest(".bgmi-card")?.querySelector(".card-image-box");
    const rect = imageBox?.getBoundingClientRect();
    if (!rect) { setSelectedCardId(cardId); setModalVisible(true); return; }
    setSelectedCardId(cardId);
    setModalVisible(false);
    setFloatingCard({ id: cardId, left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    if (modalTimerRef.current !== null) window.clearTimeout(modalTimerRef.current);
    modalTimerRef.current = window.setTimeout(() => {
      setFloatingCard(null);
      setModalVisible(true);
      modalTimerRef.current = null;
    }, 220);
  }

  function closeRewardModal() {
    if (modalTimerRef.current !== null) window.clearTimeout(modalTimerRef.current);
    modalTimerRef.current = null;
    setFloatingCard(null);
    setModalVisible(false);
    setSelectedCardId(null);
  }

  useEffect(() => () => { if (modalTimerRef.current !== null) window.clearTimeout(modalTimerRef.current); }, []);

  function confirmCollect() {
    if (selectedCardId === null) return;
    closeRewardModal();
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
      <audio ref={audioRef} src="https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/audio/Always.mp3" loop preload="auto" autoPlay />
      <audio ref={tapAudioRef} src="https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/audio/Tap%20Sound.mp3" preload="auto" />
      {loading ? <LoadingScreen /> : (
    <main className={"app-shell" + (step === "spin" ? " event-only-shell" : "")}>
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
              <div className="event-banner" aria-label="Event artwork image slot" />
              <header className="top-timer-bar">
                <div className="bar-left">
                  <span className="bar-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#1c1100" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 5 16 12 9 19" /></svg></span>
                  <span className="bar-title">Rewards will be available until</span>
                </div>
                <div className="bar-right">
                  <svg className="alarm-icon" viewBox="0 0 24 24" fill="none" stroke="#1c1100" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="7.5" /><path d="M12 9.2V13l2.4 1.6" /><path d="M5.2 4.2L2.8 6.6" /><path d="M18.8 4.2l2.4 2.4" /><path d="M7.5 19.6L6 21.5" /><path d="M16.5 19.6L18 21.5" /></svg>
                  <span className="timer-text">{timerHours} : {timerMinutes} : {timerSeconds}</span>
                </div>
              </header>
              <main className="event-content">
                <div className="event-ribbon"><h2>LIMITED TIME EVENT HURRY UP!</h2></div>
                <div className="cards-grid">
                  {eventCards.map((card) => (
                    <div className="bgmi-card" data-id={card.id} key={card.id}>
                      <div className={"card-image-box" + (card.image ? "" : " " + card.fallback)}>
                        {card.image ? <img src={card.image} alt="" aria-hidden="true" draggable={false} /> : null}
                      </div>
                      <button className="collect-btn" type="button" onClick={(event) => handleCollect(card.id, event)} disabled={floatingCard !== null} aria-label="Collect reward">
                        <img src={assetBase + "Cards-Button.webp"} alt="" draggable={false} />
                      </button>
                    </div>
                  ))}
                </div>
              </main>
            </div>
          </motion.section>
        )}

        {step === "login" && (
          <motion.section key="login" className="main-panel login-panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <button className="back-link" onClick={() => setStep("spin")}><ArrowLeft size={15} /> BACK TO EVENT</button>
            <div className="section-heading login-heading">
              <div><span className="kicker">PLAYER DETAILS</span><h2>PLAYER <em>VERIFICATION</em></h2></div>
              <div className="round-status"><i /> PLAYER ACCOUNT</div>
            </div>
            <div className="login-grid">
              <div className="login-intro">
                <div className="login-emblem"><LockKeyhole size={28} /></div>
                <h3>ONE MORE<br /><em>STEP.</em></h3>
                <p>Choose an account option and enter your BGMI player details. The selected option is a contact preference, not a social sign-in.</p>
                <div className="privacy-note"><ShieldCheck size={16} /><span>Your Google, Facebook or X password and OTP are never requested.</span></div>
              </div>
              <div className="form-card">
                <span className="form-kicker">SELECT LOGIN METHOD</span>
                <div className="provider-list">
                  {providers.map((provider) => (
                    <button type="button" key={provider.name} className={"provider-button" + (selectedProvider === provider.name ? " selected" : "")} onClick={() => setSelectedProvider(provider.name)}>
                      <span className={"provider-mark provider-" + provider.name.toLowerCase()}>{provider.mark}</span>
                      <span>{provider.label}</span>
                      {selectedProvider === provider.name && <CheckCircle2 size={17} className="provider-check" />}
                    </button>
                  ))}
                </div>
                <form className="player-form" onSubmit={submitPlayerDetails}>
                  <div className="form-kicker">BGMI PLAYER INFORMATION</div>
                  <label htmlFor="player-id">BGMI PLAYER ID <span className="testing-tag">REQUIRED</span></label>
                  <input id="player-id" value={playerId} onChange={(e) => setPlayerId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32))} inputMode="text" autoComplete="off" placeholder="Enter BGMI Player ID" required minLength={5} maxLength={32} />
                  <label htmlFor="player-name">IN-GAME NAME</label>
                  <input id="player-name" value={playerName} onChange={(e) => setPlayerName(e.target.value.slice(0, 24))} autoComplete="off" placeholder="Enter your in-game name" required minLength={2} maxLength={24} />
                  <label className="consent-row"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /><span>I agree to submit these player details to the event team for eligibility verification.</span></label>
                  <div className="honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></div>
                  <button className="primary-button submit-button" type="submit" disabled={sending || !consent}>
                    {sending ? "SUBMITTING..." : "SUBMIT PLAYER DETAILS"} <ArrowRight size={18} />
                  </button>
                  <p className="form-footnote">Your BGMI Player ID, in-game name and selected contact option are sent to the event team for review. No player profile is created on this page.</p>
                </form>
              </div>
            </div>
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
        {selectedCardId !== null && (
          <motion.div className="reward-modal-backdrop" role="presentation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeRewardModal}>
            {floatingCard && (() => {
              const card = eventCards.find((item) => item.id === floatingCard.id);
              return (
                <motion.div className={"floating-reward-card " + (card?.fallback || "bg-crimson")}
                  initial={{ left: floatingCard.left, top: floatingCard.top, width: floatingCard.width, height: floatingCard.height }}
                  animate={{ left: "calc(50% - 34px)", top: "14vh", width: 68, height: 73 }}
                  transition={{ duration: .22, ease: [0.2, 0.8, 0.3, 1] }}
                  onClick={(event) => event.stopPropagation()}>
                  {card?.image ? <img src={card.image} alt="" /> : null}
                </motion.div>
              );
            })()}
            {modalVisible && (
              <motion.section className="reward-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="reward-confirm-title" initial={{ opacity: 0, y: 5, scale: .985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: .99 }} transition={{ duration: .08 }} onClick={(event) => event.stopPropagation()}>
                <header className="reward-modal-header">
                  <h2 id="reward-confirm-title">Reward Confirmation</h2>
                  <svg className="reward-modal-parachutes" viewBox="0 0 100 42" aria-hidden="true"><path d="M4 22C8 2 31 1 39 22M7 22L20 34M36 22L23 34M20 34L20 40M52 26C56 13 72 13 78 26M54 26L65 35M76 26L66 35M65 35V40" /><path d="M4 22h35M52 26h27" /></svg>
                  <button type="button" aria-label="Close confirmation" onClick={closeRewardModal}><X size={20} /></button>
                </header>
                <p>Are you sure to collect this reward?</p>
                <div className={"reward-modal-preview " + (eventCards.find((card) => card.id === selectedCardId)?.fallback || "bg-crimson")}>
                  {eventCards.find((card) => card.id === selectedCardId)?.image ? <img src={eventCards.find((card) => card.id === selectedCardId)?.image} alt="Selected reward" /> : null}
                </div>
                <button type="button" className="reward-modal-collect" onClick={confirmCollect}>Collect</button>
                <div className="reward-modal-grid-art" aria-hidden="true" />
              </motion.section>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="footer">
        <div className="footer-brand">iQOO <span>ESPORTS</span></div>
        <div className="footer-security"><ShieldCheck size={14} /> SECURE SUBMISSION FLOW</div>
        <p>Independent BGMI-inspired event showcase. BGMI and related marks belong to their respective owners. Reward updates are confirmed by the event team.</p>
      </footer>



      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}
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
