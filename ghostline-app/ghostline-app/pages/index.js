import { useState, useEffect } from "react";
import Head from "next/head";

function IconCopy({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}
function IconCheck({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconSparkles({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
    </svg>
  );
}
function IconMic({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="2" width="6" height="11" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  );
}

const VOICE_PLACEHOLDER = `Everyone says "hire slow, fire fast." Cute line. Doesn't help you when you're three weeks into a bad hire and too embarrassed to admit it. Here's what actually works: write down the one thing this role has to be true within 30 days. Not vibes. One sentence. If you can't write it, you're not ready to hire for it.`;

const THOUGHT_PLACEHOLDER = `talked to a customer who churned today. wasnt about price. she said onboarding took 3 weeks and she never got to the "aha" moment before her trial ended. we walk people through every feature instead of just the one that matters. need to rebuild onboarding around a single aha moment, not a full tour`;

const ANGLE_LABELS = { story: "The story", contrarian: "The contrarian take", breakdown: "The breakdown" };
const BAR_COUNT = 56;
const BAR_HEIGHTS = Array.from({ length: BAR_COUNT }, (_, i) => {
  const v = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  return 25 + Math.round(v * 65);
});
const FREE_LIMIT = 3;

function currentMonthKey() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
function readUsage() {
  try {
    const raw = localStorage.getItem("gl_usage");
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || parsed.month !== currentMonthKey()) return { count: 0, month: currentMonthKey() };
    return parsed;
  } catch (e) {
    return { count: 0, month: currentMonthKey() };
  }
}
function writeUsage(usage) {
  try { localStorage.setItem("gl_usage", JSON.stringify(usage)); } catch (e) {}
}
function readPro() {
  try { return localStorage.getItem("gl_pro") === "true"; } catch (e) { return false; }
}

export default function Home() {
  const [voice, setVoice] = useState(VOICE_PLACEHOLDER);
  const [thought, setThought] = useState(THOUGHT_PLACEHOLDER);
  const [posts, setPosts] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [isPro, setIsPro] = useState(false);
  const [usage, setUsage] = useState({ count: 0, month: currentMonthKey() });
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    setIsPro(readPro());
    setUsage(readUsage());

    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (sessionId) {
      setVerifying(true);
      fetch("/api/verify-session?session_id=" + encodeURIComponent(sessionId))
        .then((r) => r.json())
        .then((data) => {
          if (data.paid) {
            localStorage.setItem("gl_pro", "true");
            setIsPro(true);
          }
        })
        .catch(() => {})
        .finally(() => {
          setVerifying(false);
          window.history.replaceState({}, "", window.location.pathname);
        });
    }
  }, []);

  const usesLeft = Math.max(0, FREE_LIMIT - usage.count);
  const limitReached = !isPro && usesLeft <= 0;
  const canGenerate = !limitReached && voice.trim().length > 20 && thought.trim().length > 10 && !loading;

  async function handleGenerate() {
    if (!canGenerate) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voice: voice.trim(), thought: thought.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request failed.");
      setPosts(data.posts);
      if (!isPro) {
        const next = { count: usage.count + 1, month: currentMonthKey() };
        writeUsage(next);
        setUsage(next);
      }
    } catch (err) {
      setError(err.message || "Couldn't generate posts — try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpgrade() {
    setError(null);
    try {
      const response = await fetch("/api/create-checkout-session", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Couldn't start checkout.");
      window.location.href = data.url;
    } catch (err) {
      setError(err.message || "Couldn't start checkout — try again.");
    }
  }

  async function handleCopy(content, idx) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(content);
      } else {
        const ta = document.createElement("textarea");
        ta.value = content;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch (e) {}
  }

  return (
    <div className="gl-app">
      <Head>
        <title>Ghostline — write LinkedIn posts in your voice</title>
        <meta name="description" content="Paste a rough thought. Get three LinkedIn posts back in your actual voice." />
      </Head>

      <div className="gl-topbar">
        <div className="gl-logo">
          <IconMic size={20} />
          <span className="gl-display gl-logo-text">Ghostline</span>
        </div>
        <span className="gl-pill">for founders &amp; consultants who hate sounding like AI</span>
      </div>

      <div className="gl-hero">
        <h1 className="gl-display">Sounds like you wrote it.<br />Because you basically did.</h1>
        <p>Paste a rough thought below. Get three LinkedIn posts back in your actual voice.</p>
      </div>

      <div className="gl-wave">
        {BAR_HEIGHTS.map((h, i) => (
          <div key={i} className={"waveform-bar " + (loading ? "animating" : "")} style={{ height: h + "%", animationDelay: (i % 8) * 0.09 + "s" }} />
        ))}
      </div>

      {verifying && <p className="gl-verify-banner">Confirming your upgrade…</p>}

      <div className="gl-inputs">
        <div>
          <div className="gl-label-row">
            <span className="gl-num gl-display">01</span>
            <label className="gl-label">Your voice</label>
          </div>
          <p className="gl-hint">Paste 2–3 things you've already written — an old post, an email, a Slack rant.</p>
          <textarea className="gl-input" rows={8} value={voice} onChange={(e) => setVoice(e.target.value)} />
        </div>
        <div>
          <div className="gl-label-row">
            <span className="gl-num gl-display">02</span>
            <label className="gl-label">Your raw thought</label>
          </div>
          <p className="gl-hint">A meeting note, a voice-memo transcript, a half-formed rant. Messy is fine.</p>
          <textarea className="gl-input" rows={8} value={thought} onChange={(e) => setThought(e.target.value)} />
        </div>
      </div>

      {limitReached ? (
        <div className="gl-paywall">
          <p className="gl-paywall-text">You've used your {FREE_LIMIT} free posts this month.</p>
          <button onClick={handleUpgrade} className="gl-btn-primary">
            <IconSparkles size={16} /> Upgrade — $29/mo unlimited
          </button>
        </div>
      ) : (
        <button disabled={!canGenerate} onClick={handleGenerate} className="gl-btn-primary">
          <IconSparkles size={16} />
          {loading ? "Listening for your voice…" : "Generate 3 posts"}
        </button>
      )}
      {!limitReached && (
        <p className="gl-subnote">
          {isPro ? "Pro — unlimited posts." : `${usesLeft} free ${usesLeft === 1 ? "generation" : "generations"} left this month.`}
        </p>
      )}

      {error && <p className="gl-error">{error}</p>}

      {posts && (
        <div className="gl-results">
          <div className="gl-results-head">
            <span className="gl-num gl-display">03</span>
            <h2 className="gl-label">In your words</h2>
          </div>
          <div className="gl-grid3">
            {posts.map((p, i) => (
              <div key={i} className="gl-panel">
                <div>
                  <span className="gl-angle">{ANGLE_LABELS[p.angle] || p.angle || "Post"}</span>
                  <p className="gl-post-text">{p.content || ""}</p>
                </div>
                <button onClick={() => handleCopy(p.content || "", i)} className="gl-copy-btn">
                  {copiedIdx === i ? (<><IconCheck size={12} /> Copied</>) : (<><IconCopy size={12} /> Copy</>)}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="gl-footer">Ghostline · voice-matched LinkedIn posts</div>
    </div>
  );
}
