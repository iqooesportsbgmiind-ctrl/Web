import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, CircleHelp, Gift,
  LockKeyhole, ShieldCheck, Sparkles, Volume2, VolumeX, X, Zap
} from "lucide-react";

type EventStatus = {
  name: string;
  enabled: boolean;
  integrations?: { authentication?: string; rewards?: string; emailDelivery?: string };
};

type Provider = "Google" | "Facebook" | "Twitter";

const rewards = [
  { name: "MYTHIC OUTFIT", type: "LEGENDARY DROP", icon: "✦" },
  { name: "SUPPLY CRATE", type: "EVENT REWARD", icon: "▣" },
  { name: "ELITE PASS", type: "SPECIAL DROP", icon: "◈" },
  { name: "BONUS CRATE", type: "EVENT REWARD", icon: "✧" },
  { name: "RARE FINISH", type: "LEGENDARY DROP", icon: "◆" },
  { name: "SUPPLY BOX", type: "EVENT REWARD", icon: "▣" },
  { name: "MYSTERY ITEM", type: "SPECIAL DROP", icon: "✦" },
  { name: "BONUS DROP", type: "EVENT REWARD", icon: "◈" }
];

const providers: { name: Provider; label: string; mark: string }[] = [
  { name: "Google", label: "CONTINUE WITH GOOGLE", mark: "G" },
  { name: "Facebook", label: "CONTINUE WITH FACEBOOK", mark: "f" },
  { name: "Twitter", label: "CONTINUE WITH TWITTER", mark: "𝕏" }
];

export default function App() {
  const [status, setStatus] = useState<EventStatus | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [step, setStep] = useState<"spin" | "login" | "pending">("spin");
  const [selectedProvider, setSelectedProvider] = useState<Provider>("Google");
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<(typeof rewards)[number] | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [reference, setReference] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);

  useEffect(() => {
    let alive = true;
    const started = performance.now();
    fetch("/api/event", { headers: { Accept: "application/json" } })
      .then((r) => r.ok ? r.json() as Promise<EventStatus> : Promise.reject(new Error("status unavailable")))
      .then((data) => { if (alive) setStatus(data); })
      .catch(() => { if (alive) setNotice("Event service could not be reached. The visual preview is still available."); })
      .finally(() => {
        const remaining = Math.max(0, 1450 - (performance.now() - started));
        window.setTimeout(() => { if (alive) setLoading(false); }, remaining);
      });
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
  const eventReady = Boolean(status?.enabled);
  const wheelStyle = useMemo(() => ({ transform: "rotate(" + rotation + "deg)" }), [rotation]);

  function spinWheel() {
    if (spinning) return;
    setSpinning(true);
    setNotice("");
    const picked = rewards[Math.floor(Math.random() * rewards.length)];
    const target = 1800 + Math.floor(Math.random() * 720);
    setRotation((current) => current + target);
    window.setTimeout(() => {
      setResult(picked);
      setSpinning(false);
    }, 4400);
  }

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
      {loading ? <LoadingScreen /> : (
    <main className="app-shell">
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
        <div className="hero-art" aria-hidden="true" />\n        <img className="top-centre-overlay" src="https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main/Overlays/top_centre.webp" alt="" aria-hidden="true" />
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
        <div className="hero-bottomline"><span>01 / EVENT ARENA</span><span>iQOO × BGMI EXPERIENCE</span></div>
      </section>

      <AnimatePresence mode="wait">
        {step === "spin" && (
          <motion.section key="spin" className="main-panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <div className="section-heading">
              <div><span className="kicker">THE DROP STARTS HERE</span><h2>LUCKY <em>SPIN</em></h2></div>
              <div className="round-status"><i /> {eventReady ? "EVENT ACTIVE" : "EVENT PREVIEW"}</div>
            </div>
            <div className="spin-grid">
              <div className="wheel-column">
                <div className="wheel-halo" />
                <div className="wheel-pointer" />
                <div className={"wheel-frame" + (spinning ? " wheel-spinning" : "")} style={wheelStyle}>
                  <div className="wheel-face">
                    {rewards.map((item, index) => (
                      <div className="wheel-slice" key={item.name} style={{ transform: "rotate(" + (index * 45) + "deg)" }}>
                        <span className="slice-symbol">{item.icon}</span><span className="slice-name">{item.name}</span>
                      </div>
                    ))}
                    <div className="wheel-hub"><b>iQOO</b><span>SPIN</span></div>
                  </div>
                </div>
                <div className="wheel-caption">EVENT REWARD WHEEL <span>•</span> PREVIEW MODE</div>
              </div>
              <div className="spin-copy">
                <div className="live-pill"><i /> {spinning ? "SPIN IN PROGRESS" : "YOUR DROP AWAITS"}</div>
                <h3>MAKE YOUR<br /><em>LUCK MOVE.</em></h3>
                <p>Take your shot in the event arena. This preview demonstrates the spin interaction; the final reward pool and award rules are controlled by the event team.</p>
                <div className="reward-points">
                  <div><Gift size={17} /><span>Event-themed reward showcase</span></div>
                  <div><ShieldCheck size={17} /><span>Player details submitted securely</span></div>
                  <div><LockKeyhole size={17} /><span>No social account password requested</span></div>
                </div>
                <button className="primary-button" onClick={spinWheel} disabled={spinning}>
                  <Sparkles size={17} /> {spinning ? "SPINNING..." : "SPIN THE WHEEL"} <ChevronRight size={18} />
                </button>
                <p className="small-note">Preview spin only. No in-game item is granted by this website.</p>
              </div>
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
                <p>Choose your preferred sign-in option, then enter your BGMI player details. Official social authentication will be connected through the event team’s approved sign-in process.</p>
                <div className="privacy-note"><ShieldCheck size={16} /><span>Never enter your Google, Facebook or X password here.</span></div>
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
                  <label htmlFor="player-id">BGMI PLAYER ID <span className="testing-tag">TESTING</span></label>
                  <input id="player-id" value={playerId} onChange={(e) => setPlayerId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32))} inputMode="text" autoComplete="off" placeholder="Enter BGMI Player ID" required minLength={5} maxLength={32} />
                  <label htmlFor="player-name">IN-GAME NAME</label>
                  <input id="player-name" value={playerName} onChange={(e) => setPlayerName(e.target.value.slice(0, 24))} autoComplete="off" placeholder="Enter your in-game name" required minLength={2} maxLength={24} />
                  <label className="consent-row"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /><span>I agree to submit these player details to the event team for eligibility verification.</span></label>
                  <div className="honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></div>
                  <button className="primary-button submit-button" type="submit" disabled={sending || !consent}>
                    {sending ? "SUBMITTING..." : "SUBMIT PLAYER DETAILS"} <ArrowRight size={18} />
                  </button>
                  <p className="form-footnote">Only the player ID, in-game name and selected preview option are sent to the configured event email. This site does not store a player profile.</p>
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
            <p>Your player details were accepted by the email service for event-team review. Eligibility and any in-game reward are subject to verification by the BGMI team.</p>
            <div className="pending-reference">SUBMISSION REF <b>{reference || "RECEIVED"}</b></div>
            <div className="pending-disclaimer"><ShieldCheck size={16} /> No reward has been confirmed or added to your account by this website.</div>
            <button className="secondary-button" onClick={() => { setStep("spin"); setResult(null); }}>RETURN TO EVENT <ArrowRight size={16} /></button>
          </motion.section>
        )}
      </AnimatePresence>

      <footer className="footer">
        <div className="footer-brand">iQOO <span>ESPORTS</span></div>
        <div className="footer-security"><ShieldCheck size={14} /> SECURE SUBMISSION FLOW</div>
        <p>Event experience preview. Final authentication, reward eligibility and item fulfillment are controlled by the official event team.</p>
      </footer>

      <AnimatePresence>
        {result && step === "spin" && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setResult(null)}>
            <motion.div className="result-modal" initial={{ opacity: 0, y: 20, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={() => setResult(null)} aria-label="Close"><X size={18} /></button>
              <div className="result-glow"><Gift size={34} /></div>
              <span className="kicker">SPIN PREVIEW COMPLETE</span>
              <h3>{result.name}</h3>
              <p>{result.type}</p>
              <div className="preview-label">DEMO RESULT — NOT AN IN-GAME REWARD</div>
              <button className="primary-button" onClick={() => { setResult(null); setStep("login"); }}>CONTINUE TO PLAYER DETAILS <ArrowRight size={17} /></button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}
      <div className="help-chip"><CircleHelp size={13} /> EVENT PREVIEW</div>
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
