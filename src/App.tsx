import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Volume2, VolumeX, ShieldCheck, ChevronRight, Zap, Gift, Trophy, LockKeyhole, RotateCw, X, ExternalLink } from "lucide-react";

type EventStatus = {
  name: string;
  enabled: boolean;
  integrations: { authentication: string; rewards: string; emailDelivery: string };
};

const assetBase = (import.meta.env.VITE_ASSET_BASE_URL || "https://raw.githubusercontent.com/iqooesportsbgmiind-ctrl/Assets/main").replace(/\/$/, "");
const rewards = ["MYSTERY REWARD", "EVENT DROP", "SPECIAL ITEM", "BONUS REWARD", "RARE DROP", "EXCLUSIVE ITEM", "LUCKY REWARD", "GRAND REWARD"];

export default function App() {
  const [status, setStatus] = useState<EventStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [sound, setSound] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    let alive = true;
    const started = performance.now();
    fetch("/api/event", { headers: { Accept: "application/json" } })
      .then(async (r) => {
        if (!r.ok) throw new Error("Event status unavailable");
        return r.json() as Promise<EventStatus>;
      })
      .then((data) => { if (alive) setStatus(data); })
      .catch(() => { if (alive) setNotice("Connection unavailable. Please refresh and try again."); })
      .finally(() => {
        const remaining = Math.max(0, 1350 - (performance.now() - started));
        window.setTimeout(() => { if (alive) setLoading(false); }, remaining);
      });
    return () => { alive = false; };
  }, []);

  const eventName = status?.name || "iQOO ESPORTS EVENT";
  const eventReady = Boolean(status?.enabled);
  const wheelStyle = useMemo(() => ({ transform: `rotate(${rotation}deg)` }), [rotation]);

  async function requestSpin() {
    if (!eventReady || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/spin", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await response.json();
      setNotice(data.message || "Official reward integration is not configured.");
    } catch {
      setNotice("Unable to reach the event service. No reward was issued.");
    } finally {
      setBusy(false);
    }
  }

  async function startLogin() {
    try {
      const response = await fetch("/api/auth/start", { headers: { Accept: "application/json" } });
      const data = await response.json();
      setNotice(data.message || "Official sign-in is not configured.");
    } catch {
      setNotice("Unable to reach the authentication service.");
    }
  }

  if (loading) return <LoadingScreen />;

  return (
    <main className="site-shell">
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="/" aria-label="iQOO Esports home">
          <span className="brand-mark">iQOO</span><span className="brand-divider" /><span className="brand-sub">ESPORTS</span>
        </a>
        <div className="topbar-right">
          <span className="live-indicator"><i /> EVENT ARENA</span>
          <button className="icon-button" onClick={() => setSound(v => !v)} aria-label={sound ? "Mute sound" : "Enable sound"} title="Sound preference">
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="eyebrow"><span /> LIMITED EVENT EXPERIENCE</motion.div>
          <motion.h1 initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .08 }}>
            ENTER THE<br /><em>REWARD</em> ZONE<span className="title-dot">.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .16 }}>
            One spin. One moment. Your next drop awaits.
          </motion.p>
          <div className="event-label"><Zap size={14} fill="currentColor" /> {eventName}</div>
        </div>
        <div className="hero-stamp"><span>PLAY</span><b>•</b><span>SPIN</span><b>•</b><span>WIN</span></div>
      </section>

      <section className="event-panel">
        <div className="panel-heading">
          <div><span className="section-kicker">THE DROP STARTS HERE</span><h2>LUCKY <strong>SPIN</strong></h2></div>
          <div className="round-tag"><span className="round-dot" /> EVENT ARENA</div>
        </div>

        <div className="spin-layout">
          <div className="wheel-stage">
            <div className="wheel-glow" />
            <div className="wheel-pointer" />
            <motion.div className="wheel" style={wheelStyle} animate={{ rotate: rotation }} transition={{ duration: 0 }} aria-label="Decorative reward wheel">
              {rewards.map((label, i) => <div className="wheel-sector" key={label} style={{ transform: `rotate(${i * 45}deg)` }}>
                <span className="sector-icon">{i % 2 === 0 ? <Gift size={21} /> : <Zap size={20} />}</span>
                <span className="sector-label">{label}</span>
              </div>)}
              <div className="wheel-center"><span>iQOO</span><b>SPIN</b></div>
            </motion.div>
            <div className="wheel-base">OFFICIAL EVENT REWARDS</div>
          </div>

          <div className="spin-info">
            <div className="drop-pill"><span className="pulse-dot" /> {eventReady ? "EVENT ACTIVE" : "AWAITING EVENT ACTIVATION"}</div>
            <h3>YOUR NEXT<br /><em>BIG DROP.</em></h3>
            <p className="spin-description">Enter the arena for an event experience built for the squad. Official rewards and sign-in will activate when the event integration is enabled.</p>
            <div className="feature-list">
              <div><ShieldCheck size={17} /><span>Official event integration</span></div>
              <div><Trophy size={17} /><span>Verified reward fulfillment</span></div>
              <div><LockKeyhole size={17} /><span>Secure sign-in flow</span></div>
            </div>
            <button className="spin-button" disabled={!eventReady || busy} onClick={requestSpin}>
              {busy ? <RotateCw className="spin-icon" size={18} /> : <Zap size={18} fill="currentColor" />}
              {eventReady ? (busy ? "CONNECTING..." : "SPIN NOW") : "EVENT COMING SOON"}
              <ChevronRight size={19} />
            </button>
            <p className="micro-copy">{eventReady ? "Reward eligibility is subject to official event rules." : "This event is not active yet. No spin or reward has been recorded."}</p>
          </div>
        </div>
      </section>

      <section className="login-strip">
        <div className="login-icon"><LockKeyhole size={22} /></div>
        <div className="login-copy"><span className="section-kicker">PLAYER VERIFICATION</span><h3>READY TO <strong>ENTER?</strong></h3><p>Continue only through the official BGMI authentication experience.</p></div>
        <button className="login-button" onClick={startLogin}>CONTINUE <ExternalLink size={15} /></button>
      </section>

      <footer className="footer">
        <div className="footer-brand">iQOO <span>ESPORTS</span></div>
        <div className="footer-note"><ShieldCheck size={14} /> Secure event experience</div>
        <p className="disclaimer">Event activation, authentication and reward fulfillment are subject to official partner configuration and approval.</p>
      </footer>

      <AnimatePresence>
        {notice && <motion.div className="notice" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
          <span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button>
        </motion.div>}
      </AnimatePresence>
    </main>
  );
}

function LoadingScreen() {
  return <div className="loading-screen">
    <div className="loading-grid" />
    <div className="loading-emblem"><span>iQOO</span><b>ESPORTS</b></div>
    <div className="loading-copy"><span>INITIALIZING EVENT ARENA</span><strong>PREPARING YOUR DROP</strong></div>
    <div className="loading-track"><i /></div>
    <div className="loading-foot"><span>SECURE CONNECTION</span><span>PLEASE WAIT</span></div>
  </div>;
}