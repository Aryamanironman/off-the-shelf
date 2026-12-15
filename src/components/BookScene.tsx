import { useEffect, useRef } from 'react';
import { playBookClose, playBookLand, playPageRustle, playPageTurn, playShelfReveal } from '../lib/sound';

const EMAIL = 'aryaman.sharma@student.uts.edu.au';
const GITHUB = 'https://github.com/Aryamanironman';
const LINKEDIN = 'https://www.linkedin.com/in/aryaman-sharma-734220353/';

const BARCODE = [1, 0, 2, 1, 0, 1, 3, 0, 1, 2, 0, 1, 1, 0, 2, 3, 0, 1, 0, 2, 1, 0, 1, 3, 0, 2, 0, 1, 1, 0, 2, 1];
const TURN_MARKS = [0.1, 0.32, 0.56, 0.8];

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}
function smooth(t: number) {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

export default function BookScene({
  profileSrc,
  onEnterShelf,
  onExitProgress,
  onOpenAbout,
}: {
  profileSrc: string;
  onEnterShelf: () => void;
  onExitProgress: (v: number) => void;
  onOpenAbout: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const enteredRef = useRef(false);
  const stepRef = useRef(0);

  useEffect(() => {
    const root = rootRef.current;
    const book = bookRef.current;
    if (!root || !book) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vh = () => window.innerHeight;
    let raf = 0;
    let last = performance.now();
    let smoothScroll = 0;
    let prevTurn = 0;
    let prevExit = 0;
    let lastRustle = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const H = vh();
      const target = window.scrollY / H;
      const f = reduce ? 1 : 1 - Math.exp(-9 * dt);
      const prevSmooth = smoothScroll;
      smoothScroll += (target - smoothScroll) * f;
      if (Math.abs(target - smoothScroll) < 0.0005) smoothScroll = target;

      const turn = clamp01(smoothScroll / 0.95);
      const read = clamp01((smoothScroll - 0.72) / 0.42);
      const exit = clamp01((smoothScroll - 1.7) / 0.5);

      const t = smooth(turn);
      const r = smooth(read);
      const ex = smooth(exit);

      const angle = -180 * t;
      const scale = (1 - 0.045 * Math.sin(Math.PI * turn)) * (1 + 0.16 * ex);
      const float = reduce ? 0 : Math.sin(now * 0.0011) * 4 * (1 - ex) * (1 - t);
      const lift = float - Math.sin(Math.PI * turn) * H * 0.012 - ex * H * 0.2;
      const tiltX = 6 - 6 * t;

      book.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) rotateX(${tiltX.toFixed(
        2
      )}deg) rotateY(${angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`;

      root.style.setProperty('--turn', t.toFixed(4));
      root.style.setProperty('--read', r.toFixed(4));
      root.style.setProperty('--exit', ex.toFixed(4));

      const op = Math.max(0, 1 - ex);
      root.style.setProperty('--book-opacity', op.toFixed(3));
      onExitProgress(ex);

      // ---- book sounds ----
      if (!reduce) {
        const delta = Math.abs(smoothScroll - prevSmooth);
        if (delta > 0.0035 && now - lastRustle > 115) {
          lastRustle = now;
          playPageRustle(Math.min(1, delta * 34));
        }
        for (let i = 0; i < TURN_MARKS.length; i++) {
          const mark = TURN_MARKS[i];
          const forward = prevTurn < mark && t >= mark;
          const backward = prevTurn > mark && t <= mark;
          if (forward) playPageTurn(0.9 + i * 0.06);
          else if (backward) playPageTurn(0.86 + i * 0.04);
        }
        if (prevTurn < 0.94 && t >= 0.94) playBookLand();
        if (prevExit < 0.05 && ex >= 0.05) playShelfReveal();
        if (prevExit > 0.06 && ex <= 0.02 && target < 1) playBookClose();
      }
      prevTurn = t;
      prevExit = ex;

      const step = ex > 0.04 ? 3 : t > 0.55 ? 2 : 1;
      if (step !== stepRef.current) {
        stepRef.current = step;
        root.dataset.step = String(step);
      }
      const onBack = t > 0.55 && ex < 0.6;
      if ((root.dataset.back === 'true') !== onBack) root.dataset.back = onBack ? 'true' : 'false';

      if (!enteredRef.current && (target >= 2.28 || smoothScroll >= 2.32)) {
        enteredRef.current = true;
        onEnterShelf();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onEnterShelf, onExitProgress]);

  return (
    <div className="book-scene" ref={rootRef} data-step="1" data-back="false">
      <div className="book-bg-word" aria-hidden="true">
        ARYAMAN
      </div>

      <div className="book-stage">
        <div className="book-floor" aria-hidden="true" />
        <div className="book" ref={bookRef}>
          {/* FRONT BOARD */}
          <div className="book-face book-front">
            <div className="book-grain" aria-hidden="true" />
            <div className="bf-frame">
              <div className="bf-top">
                <span>OFF THE SHELF</span>
                <span>VOL. I · 2026</span>
              </div>
              <div className="bf-photo">
                <img
                  src={profileSrc}
                  alt="Aryaman Sharma"
                  draggable={false}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallback) {
                      img.dataset.fallback = '1';
                      img.src = '/profile-fallback.png';
                    }
                  }}
                />
              </div>
              <div className="bf-title">
                Aryaman
                <br />
                Sharma
              </div>
              <div className="bf-sub">AI systems that show their receipts.</div>
              <div className="bf-note">ABOUT ME INSIDE · 28 BUILDS</div>
              <div className="bf-foot">
                <span>CASE 00</span>
                <span>APPLIED AI · SYDNEY</span>
              </div>
            </div>
            <div className="book-spine-shade" aria-hidden="true" />
            <div className="book-hinge" aria-hidden="true" />
          </div>

          {/* SPINE */}
          <div className="book-side book-spine" aria-hidden="true">
            <span>ARYAMAN SHARMA · OFF THE SHELF · 2026</span>
          </div>

          {/* PAGE BLOCK EDGES */}
          <div className="book-side book-edge book-edge--right" aria-hidden="true" />
          <div className="book-side book-edge book-edge--top" aria-hidden="true" />
          <div className="book-side book-edge book-edge--bottom" aria-hidden="true" />

          {/* ENDPAPER (inside of front cover, glimpsed mid-turn) */}
          <div className="book-face book-endpaper" aria-hidden="true">
            <div className="endpaper-plate">
              <span className="ep-kicker">EX LIBRIS</span>
              <span className="ep-name">Aryaman Sharma</span>
              <span className="ep-line">Off the Shelf · 28 builds · Sydney 2026</span>
            </div>
          </div>

          {/* BACK BOARD */}
          <div className="book-face book-back">
            <div className="book-grain" aria-hidden="true" />
            <div className="bb-frame">
              <div className="bb-top">
                <span>ABOUT ME</span>
                <span>ARYAMAN SHARMA</span>
              </div>
              <h2 className="bb-heading">AI systems that show their receipts.</h2>
              <p className="bb-text">
                Final-year Bachelor of Artificial Intelligence student at UTS in Sydney. I got into AI through
                curiosity about how systems decide, and stayed to make them reliable enough to trust.
              </p>
              <p className="bb-text">
                I build end-to-end across computer vision, LLM and RAG pipelines, reinforcement learning and the
                interfaces that make them legible, with a bias for provenance and receipts.
              </p>
              <p className="bb-text bb-text--dim">
                FEIT Student Ambassador · UTS AI, Robotics and Programming societies · 4th at IBIS Competition 2026
                with STEADI. Looking for graduate roles where the work shows its receipts.
              </p>
              <div className="bb-facts">
                <span>BASED</span>
                <span>Sydney, NSW</span>
                <span>STUDY</span>
                <span>B. AI, UTS · 2024–2027</span>
                <span>NEXT</span>
                <span>Graduate AI engineering roles</span>
              </div>
              <div className="bb-stats">
                <div>
                  <strong>28</strong>
                  <span>builds on the shelf</span>
                </div>
                <div>
                  <strong>4th</strong>
                  <span>IBIS Competition 2026</span>
                </div>
                <div>
                  <strong>0</strong>
                  <span>fabricated evidence lines</span>
                </div>
              </div>
              <div className="bb-links">
                <a href={`mailto:${EMAIL}`}>EMAIL</a>
                <a href={GITHUB} target="_blank" rel="noopener noreferrer">
                  GITHUB
                </a>
                <a href={LINKEDIN} target="_blank" rel="noopener noreferrer">
                  LINKEDIN
                </a>
                <button type="button" onClick={onOpenAbout}>
                  FULL BIO ↗
                </button>
              </div>
              <div className="bb-bottom">
                <div className="bb-barcode" aria-hidden="true">
                  {BARCODE.map((w, i) => (
                    <span key={i} style={{ width: `${w}px`, marginRight: i % 3 === 0 ? '2px' : '1px' }} />
                  ))}
                </div>
                <span className="bb-isbn">AS · 2026 · SYDNEY</span>
              </div>
            </div>
            <div className="book-spine-shade book-spine-shade--back" aria-hidden="true" />
            <div className="book-hinge book-hinge--back" aria-hidden="true" />
          </div>

          {/* RIBBON BOOKMARK */}
          <div className="book-ribbon" aria-hidden="true" />
        </div>
      </div>

      <div className="book-rail" aria-hidden="true">
        <div className="book-hints">
          <div className="book-hint book-hint--front">
            SCROLL TO OPEN THE BOOK <span>↓</span>
          </div>
          <div className="book-hint book-hint--back">
            KEEP SCROLLING TO OPEN THE SHELF <span>↓</span>
          </div>
        </div>
        <div className="book-steps">
          <span className="book-step" data-n="1">
            01 COVER
          </span>
          <span className="book-step" data-n="2">
            02 ABOUT ME
          </span>
          <span className="book-step" data-n="3">
            03 SHELF
          </span>
        </div>
      </div>
    </div>
  );
}
