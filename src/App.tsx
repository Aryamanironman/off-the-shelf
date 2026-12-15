import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { categoryTabs, projects, type Category } from './data/projects';
import CoverArt from './components/CoverArt';
import DetailSheet, { type DetailData } from './components/DetailSheet';
import AboutSheet, { type AboutData } from './components/AboutSheet';
import BookScene from './components/BookScene';
import LoadingScreen from './components/LoadingScreen';
import BlurText from './components/reactbits/BlurText/BlurText';
import Noise from './components/reactbits/Noise';
import ClickSpark from './components/reactbits/ClickSpark/ClickSpark';
import {
  playBookClose,
  playClick,
  playHover,
  playLoaderChime,
  playOpenSheet,
  playShuffle,
  playStep,
  playThemeSwitch,
  setMuted,
  unlockSound,
  primeSound,
} from './lib/sound';
import './App.css';

const N = projects.length;
const COPIES = 3;
const TOTAL = N * COPIES;

const EMAIL = 'aryaman.sharma@student.uts.edu.au';
const GITHUB = 'https://github.com/Aryamanironman';
const LINKEDIN = 'https://www.linkedin.com/in/aryaman-sharma-734220353/';

type Theme = 'light' | 'dark';

const mod = (n: number, m: number) => ((n % m) + m) % m;
const smoothstep = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};
const rel = (v: number, s: number) => mod(v - s + TOTAL / 2, TOTAL) - TOTAL / 2;

const indexFromHash = () => {
  if (typeof window === 'undefined') return 0;
  try {
    const id = decodeURIComponent(window.location.hash.replace(/^#/, '')).toLowerCase();
    if (!id) return 0;
    const i = projects.findIndex((p) => p.id === id);
    return i >= 0 ? i : 0;
  } catch {
    return 0;
  }
};
const INITIAL_INDEX = indexFromHash();
const INITIAL_DEEP_LINK = (() => {
  if (typeof window === 'undefined') return false;
  try {
    const id = decodeURIComponent(window.location.hash.replace(/^#/, '')).toLowerCase();
    return !!id && projects.some((p) => p.id === id);
  } catch {
    return false;
  }
})();

export default function App() {
  const [hpx, setHpx] = useState(0);
  const [activeIdx, setActiveIdx] = useState(INITIAL_INDEX);
  const [captionDir, setCaptionDir] = useState(1);
  const [detail, setDetail] = useState<DetailData | null>(null);
  const [about, setAbout] = useState<AboutData | null>(null);
  const [phase, setPhase] = useState<'book' | 'shelf'>(INITIAL_DEEP_LINK ? 'shelf' : 'book');
  const [loader, setLoader] = useState<'show' | 'exit' | 'gone'>('show');
  const [loadProgress, setLoadProgress] = useState(0);
  const [theme, setTheme] = useState<Theme>(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );
  const [soundOn, setSoundOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('aryaman-sound') !== 'off';
    } catch {
      return true;
    }
  });

  const appRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLButtonElement>(null);
  const cursorElRef = useRef<HTMLDivElement>(null);
  const aboutBtnRef = useRef<HTMLButtonElement>(null);
  const shelfUiRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<'book' | 'shelf'>(INITIAL_DEEP_LINK ? 'shelf' : 'book');
  const tapeEls = useRef<(HTMLDivElement | null)[]>([]);
  const mirrorTapeEls = useRef<(HTMLDivElement | null)[]>([]);
  const coverEls = useRef<(HTMLDivElement | null)[]>([]);
  const tipRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const indicatorRef = useRef<HTMLSpanElement>(null);

  const sRef = useRef(N + INITIAL_INDEX);
  const tRef = useRef(N + INITIAL_INDEX);
  const hoverRef = useRef(-1);
  const liftRef = useRef(new Float32Array(TOTAL));
  const activeRef = useRef(INITIAL_INDEX);
  const isOpenRef = useRef(false);
  const draggingRef = useRef(false);
  const draggedRef = useRef(false);
  const downRef = useRef({ active: false, x: 0, t0: N + INITIAL_INDEX });
  const wheelTimerRef = useRef(0);
  const reduceRef = useRef(false);
  const cursorRawRef = useRef({ x: -100, y: -100 });
  const cursorPosRef = useRef({ x: -100, y: -100 });
  const hoverUiRef = useRef(false);
  const tiltXRef = useRef(0);
  const tiltYRef = useRef(0);

  const d = (hpx || 1) * (474 / 900);
  const ws = (hpx || 1) * (142 / 840);

  // Measure the CSS-sized shelf height (--H) before first paint.
  useLayoutEffect(() => {
    const measure = () => {
      const probe = probeRef.current;
      if (!probe) return;
      const h = probe.getBoundingClientRect().height;
      if (h > 0) setHpx((prev) => (Math.abs(prev - h) > 0.5 ? h : prev));
    };
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceRef.current = mq.matches;
    const onChange = () => {
      reduceRef.current = mq.matches;
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Start audio on load if the browser permits it, and unlock on the first real gesture.
  useEffect(() => {
    primeSound();
    const unlock = () => unlockSound();
    const passiveCapture: AddEventListenerOptions = { passive: true, capture: true };
    window.addEventListener('pointerdown', unlock, passiveCapture);
    window.addEventListener('mousedown', unlock, passiveCapture);
    window.addEventListener('touchstart', unlock, passiveCapture);
    window.addEventListener('touchend', unlock, passiveCapture);
    window.addEventListener('wheel', unlock, passiveCapture);
    window.addEventListener('click', unlock, passiveCapture);
    window.addEventListener('keydown', unlock, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', unlock, passiveCapture);
      window.removeEventListener('mousedown', unlock, passiveCapture);
      window.removeEventListener('touchstart', unlock, passiveCapture);
      window.removeEventListener('touchend', unlock, passiveCapture);
      window.removeEventListener('wheel', unlock, passiveCapture);
      window.removeEventListener('click', unlock, passiveCapture);
      window.removeEventListener('keydown', unlock, { capture: true });
    };
  }, []);

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, []);

  // Preload the profile photo, project covers and fonts for the shelf.
  useEffect(() => {
    let cancelled = false;
    let finished = false;
    const urls = ['/profile.jpg', '/profile-fallback.png', ...projects.map((p) => p.image).filter(Boolean) as string[]];
    const images = urls.map(
      (u) =>
        new Promise<void>((res) => {
          const img = new Image();
          img.onload = () => res();
          img.onerror = () => res();
          img.src = u;
          if (img.complete) res();
        })
    );
    const fonts = (document.fonts?.ready ?? Promise.resolve()).then(() => undefined).catch(() => undefined);
    const minDelay = new Promise<void>((r) => window.setTimeout(r, 1150));
    const safety = new Promise<void>((r) => window.setTimeout(r, 3800));
    const iv = window.setInterval(() => {
      if (cancelled) return;
      setLoadProgress((p) => (p < 86 ? p + Math.max(0.7, (86 - p) * 0.09) : p));
    }, 65);
    Promise.race([Promise.all([...images, fonts]), safety])
      .then(() => minDelay)
      .then(() => {
        if (cancelled || finished) return;
        finished = true;
        window.clearInterval(iv);
        setLoadProgress(100);
        window.setTimeout(() => {
          if (cancelled) return;
          setLoader('exit');
          playLoaderChime();
          window.setTimeout(() => {
            if (!cancelled) setLoader('gone');
          }, 720);
        }, 260);
      });
    return () => {
      cancelled = true;
      window.clearInterval(iv);
    };
  }, []);

  // Phase transitions: lock or release page scrolling, reset scroll on the shelf.
  useEffect(() => {
    phaseRef.current = phase;
    window.scrollTo(0, 0);
    const el = shelfUiRef.current;
    if (el) el.style.opacity = phase === 'shelf' ? '' : '0';
  }, [phase]);

  useEffect(() => {
    const scrollable = phase === 'book' && loader !== 'show' && !about && !detail;
    document.body.style.overflow = scrollable ? 'auto' : 'hidden';
  }, [phase, loader, about, detail]);

  const enterShelf = useCallback(() => {
    phaseRef.current = 'shelf';
    setPhase('shelf');
    const el = shelfUiRef.current;
    if (el) el.style.opacity = '';
    try {
      window.history.replaceState(null, '', `#${projects[activeRef.current].id}`);
    } catch {
      /* ignore */
    }
    playStep(1);
  }, []);

  const handleExitProgress = useCallback((ex: number) => {
    const el = shelfUiRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(1, ex));
    el.style.opacity = String(Math.pow(clamped, 1.15));
  }, []);

  const goToCover = useCallback(() => {
    if (isOpenRef.current) return;
    if (phaseRef.current === 'shelf') {
      playBookClose();
      phaseRef.current = 'book';
      setPhase('book');
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        /* ignore */
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Theme persistence + browser chrome colour.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('aryaman-theme', theme);
    } catch {
      /* storage unavailable */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0e0d0b' : '#efebe2');
  }, [theme]);

  // Sound preference.
  useEffect(() => {
    setMuted(!soundOn);
    try {
      localStorage.setItem('aryaman-sound', soundOn ? 'on' : 'off');
    } catch {
      /* storage unavailable */
    }
  }, [soundOn]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      playThemeSwitch(next === 'dark');
      return next;
    });
  }, []);

  const toggleSound = useCallback(() => {
    if (soundOn) {
      playClick(1.2);
      setSoundOn(false);
    } else {
      unlockSound();
      setMuted(false);
      setSoundOn(true);
      playClick(1.4);
    }
  }, [soundOn]);

  const openDetail = useCallback((v: number) => {
    const project = projects[mod(v, N)];
    const el = coverEls.current[v];
    if (!el) return;
    const r = el.getBoundingClientRect();
    tRef.current = Math.round(tRef.current);
    isOpenRef.current = true;
    playOpenSheet();
    setDetail({
      project,
      rect: { left: r.left, top: r.top, width: r.width, height: r.height },
    });
  }, []);

  const closeDetail = useCallback(() => {
    isOpenRef.current = false;
    setDetail(null);
  }, []);

  const openAbout = useCallback(() => {
    if (isOpenRef.current) return;
    const el = aboutBtnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    tRef.current = Math.round(tRef.current);
    isOpenRef.current = true;
    playOpenSheet();
    setAbout({ rect: { left: r.left, top: r.top, width: r.width, height: r.height } });
  }, []);

  const closeAbout = useCallback(() => {
    isOpenRef.current = false;
    setAbout(null);
  }, []);

  const step = useCallback((delta: number) => {
    if (isOpenRef.current) return;
    tRef.current = Math.round(tRef.current) + delta;
  }, []);

  const jumpToTab = useCallback((value: Category | 'ALL') => {
    if (isOpenRef.current) return;
    playClick(1.15);
    const cur = mod(Math.round(tRef.current), N);
    let target = 0;
    if (value !== 'ALL') {
      const idx = projects.findIndex((p) => p.category === value);
      if (idx < 0) return;
      target = idx;
    }
    let delta = mod(target - cur, N);
    if (delta > N / 2) delta -= N;
    tRef.current = Math.round(tRef.current) + delta;
  }, []);

  // Core shelf engine: rAF loop + input listeners.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || hpx <= 0) return;

    const H = hpx;
    const WS = H * (142 / 840);
    const D = H * (474 / 900);
    const GAP = H * 0.03;

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const reduce = reduceRef.current;

      const k = draggingRef.current ? 17 : 4.6;
      const spring = reduce ? 1 : 1 - Math.exp(-k * dt);
      sRef.current += (tRef.current - sRef.current) * spring;
      if (Math.abs(tRef.current - sRef.current) < 1e-4) sRef.current = tRef.current;
      if (Math.abs(sRef.current) > 4 * TOTAL) {
        const shift = Math.round(sRef.current / TOTAL) * TOTAL;
        sRef.current -= shift;
        tRef.current -= shift;
      }
      const s = sRef.current;
      const W = window.innerWidth;
      const VH = window.innerHeight;
      const cy = VH / 2;
      const arcSag = H * 0.115;
      const circleR = Math.max(W * 0.75, (W * W) / (8 * arcSag));
      const raw = cursorRawRef.current;
      const onCover =
        !isOpenRef.current &&
        Math.abs(tRef.current - s) < 0.3 &&
        Math.abs(raw.x - W / 2) < 0.55 * D &&
        Math.abs(raw.y - cy) < 0.55 * H;

      const tiltYTarget = onCover ? ((raw.x - W / 2) / (0.55 * D)) * 9 : ((raw.x - W / 2) / W) * 5;
      const tiltXTarget = onCover ? -((raw.y - cy) / (H / 2)) * 6 : 0;
      const tf = reduce ? 1 : 1 - Math.exp(-7 * dt);
      tiltYRef.current += (tiltYTarget - tiltYRef.current) * tf;
      tiltXRef.current += (tiltXTarget - tiltXRef.current) * tf;
      const tiltX = tiltXRef.current;
      const tiltY = tiltYRef.current;

      if (phaseRef.current === 'shelf') {
        for (let v = 0; v < TOTAL; v++) {
          const el = tapeEls.current[v];
          if (!el) continue;
          const r = rel(v, s);
          const o = smoothstep(Math.max(0, 1 - Math.abs(r)));
          const b = Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5;
          const x = r * (WS + GAP) + (D - WS + 1.6 * GAP) * b;
          const mel = mirrorTapeEls.current[v];
          if (Math.abs(x) > W / 2 + 1.5 * D) {
            el.style.visibility = 'hidden';
            if (mel) mel.style.visibility = 'hidden';
            continue;
          }
          el.style.visibility = 'visible';
          const liftTarget = hoverRef.current === v && Math.abs(r) > 0.5 ? 1 : 0;
          const lf = reduce ? 1 : 1 - Math.exp(-12 * dt);
          liftRef.current[v] += (liftTarget - liftRef.current[v]) * lf;
          const lift = liftRef.current[v];
          const y = -o * 0.025 * H - lift * 0.045 * H;
          const z = o * 0.2 * H;
          // Circular arc shelf: boxes ride the bottom arc of a large circle.
          const inner = Math.sqrt(Math.max(0, circleR * circleR - x * x));
          const yArc = circleR - inner;
          const slope = x / Math.max(1, inner);
          const rollDeg = (Math.atan(slope) * 180) / Math.PI;
          const rotZ = `rotateZ(${-4.5 * o + rollDeg}deg)`;
          const rotX = `rotateX(${tiltX * o}deg)`;
          const rotY = `rotateY(${-90 * o + tiltY * o}deg)`;
          const curvedY = y + yArc;
          el.style.transform = `translate3d(${x}px, ${curvedY}px, ${z}px) ${rotZ} ${rotX} ${rotY}`;
          el.style.zIndex = String(Math.round(100 - Math.abs(r) * 4));
          el.style.setProperty('--shade-sp', String(o * 0.55));
          el.style.setProperty('--shade-cv', String((1 - o) * 0.5));
          if (mel) {
            mel.style.visibility = 'visible';
            mel.style.transform = `translate3d(${x}px, ${curvedY - H / 2}px, ${z}px) ${rotZ} ${rotX} ${rotY}`;
            mel.style.zIndex = String(Math.round(100 - Math.abs(r) * 4));
            mel.style.setProperty('--shade-sp', String(o * 0.55));
            mel.style.setProperty('--shade-cv', String((1 - o) * 0.5));
          }
        }

        // Active project + caption direction.
        const rounded = Math.round(s);
        const act = mod(rounded, N);
        if (act !== activeRef.current) {
          const dir = tRef.current - s >= 0 ? 1 : -1;
          activeRef.current = act;
          setActiveIdx(act);
          setCaptionDir(dir);
          playStep(act % 2 === 0 ? 1 : 0.92);
          try {
            window.history.replaceState(null, '', `#${projects[act].id}`);
          } catch {
            /* ignore */
          }
        }

        // Play ring pops in once the shelf settles.
        const ring = ringRef.current;
        if (ring) {
          const settled = smoothstep(Math.max(0, 1 - Math.abs(tRef.current - s) * 3));
          const scale = isOpenRef.current ? 0 : settled;
          ring.style.transform = `scale(${scale})`;
          ring.style.pointerEvents = scale > 0.5 ? 'auto' : 'none';
        }

      }

      // Custom cursor.
      const cur = cursorElRef.current;
      if (cur) {
        const cf = reduce ? 1 : 1 - Math.exp(-16 * dt);
        cursorPosRef.current.x += (raw.x - cursorPosRef.current.x) * cf;
        cursorPosRef.current.y += (raw.y - cursorPosRef.current.y) * cf;
        cur.style.transform = `translate3d(${cursorPosRef.current.x}px, ${cursorPosRef.current.y}px, 0)`;
        let state = '';
        if (onCover) state = 'open';
        else if (hoverRef.current !== -1 && Math.abs(rel(hoverRef.current, s)) > 0.5) state = 'spine';
        else if (hoverUiRef.current) state = 'btn';
        if (cur.dataset.state !== state) cur.dataset.state = state;
      }

      // Spine hover tooltip.
      const tip = tipRef.current;
      if (tip) {
        const hoveringSpine =
          hoverRef.current !== -1 && !isOpenRef.current && Math.abs(rel(hoverRef.current, s)) > 0.5;
        tip.style.opacity = hoveringSpine ? '1' : '0';
        if (hoveringSpine) tip.style.transform = `translate3d(${raw.x + 18}px, ${raw.y + 18}px, 0)`;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onPointerMove = (e: PointerEvent) => {
      cursorRawRef.current.x = e.clientX;
      cursorRawRef.current.y = e.clientY;
      const target = e.target as Element | null;
      hoverUiRef.current = !!target?.closest?.('button, a, .box');
      const down = downRef.current;
      if (!down.active) return;
      const dx = e.clientX - down.x;
      if (!draggingRef.current && Math.abs(dx) > 5) {
        draggingRef.current = true;
        draggedRef.current = true;
      }
      if (draggingRef.current) tRef.current = down.t0 - dx / (WS + GAP);
    };

    const endDrag = () => {
      if (!downRef.current.active) return;
      downRef.current.active = false;
      if (draggingRef.current) {
        draggingRef.current = false;
        tRef.current = Math.round(tRef.current);
        window.setTimeout(() => {
          draggedRef.current = false;
        }, 0);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (isOpenRef.current || phaseRef.current !== 'shelf') return;
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const impulse = Math.max(-1.15, Math.min(1.15, (delta / (WS + GAP)) * 0.42));
      tRef.current += impulse;
      window.clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = window.setTimeout(() => {
        tRef.current = Math.round(tRef.current);
      }, 190);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isOpenRef.current || phaseRef.current !== 'shelf') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const interactive = tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA';
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        tRef.current = Math.round(tRef.current) - 1;
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        tRef.current = Math.round(tRef.current) + 1;
      } else if (e.key === 'Enter' && !interactive) {
        const v = mod(Math.round(sRef.current), TOTAL);
        openDetail(v);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(wheelTimerRef.current);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [hpx, openDetail]);

  // Tabs: sliding indicator tracked to the active category.
  useEffect(() => {
    const activeCategory = projects[activeIdx]?.category;
    const update = () => {
      const indicator = indicatorRef.current;
      const btn = activeCategory ? tabRefs.current[activeCategory] : null;
      if (!indicator || !btn) return;
      indicator.style.width = `${btn.offsetWidth}px`;
      indicator.style.transform = `translateX(${btn.offsetLeft}px)`;
      Object.entries(tabRefs.current).forEach(([key, el]) => {
        if (el) el.dataset.active = key === activeCategory ? 'true' : 'false';
      });
    };
    update();
    window.addEventListener('resize', update);
    document.fonts?.ready.then(update).catch(() => undefined);
    return () => window.removeEventListener('resize', update);
  }, [activeIdx, hpx]);

  // Keyboard shortcuts: R random, T theme, M mute, A about, N reflections.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isOpenRef.current || phaseRef.current !== 'shelf' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (k === 'r') {
        e.preventDefault();
        playShuffle();
        const jump = 1 + Math.floor(Math.random() * (N - 1));
        tRef.current = Math.round(tRef.current) + jump;
      } else if (k === 't') {
        e.preventDefault();
        toggleTheme();
      } else if (k === 'm') {
        e.preventDefault();
        toggleSound();
      } else if (k === 'a') {
        e.preventDefault();
        openAbout();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleTheme, toggleSound, openAbout]);

  const onShelfPointerDown = (e: React.PointerEvent) => {
    unlockSound();
    if (isOpenRef.current || phaseRef.current !== 'shelf' || e.button !== 0) return;
    downRef.current = { active: true, x: e.clientX, t0: tRef.current };
    draggingRef.current = false;
    draggedRef.current = false;
  };

  const onTapePointerEnter = (v: number) => {
    hoverRef.current = v;
    if (phaseRef.current === 'shelf') playHover();
    const p = projects[v % N];
    const tip = tipRef.current;
    if (tip && p) tip.textContent = `${String(p.index).padStart(2, '0')} / ${p.title}`;
  };
  const onTapePointerLeave = (v: number) => {
    if (hoverRef.current === v) hoverRef.current = -1;
  };

  const onTapeClick = (v: number) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    if (isOpenRef.current) return;
    const r = rel(v, sRef.current);
    if (Math.abs(r) < 0.5) openDetail(v);
    else tRef.current = Math.round(tRef.current + r);
  };

  const onRingClick = () => {
    if (isOpenRef.current || phaseRef.current !== 'shelf') return;
    openDetail(mod(Math.round(sRef.current), TOTAL));
  };

  const activeProject = projects[activeIdx];
  const activeCategory = activeProject.category;

  const appStyle = useMemo(
    () =>
      ({
        '--Hpx': `${hpx || 0}px`,
        '--d': `${d}px`,
        '--ws': `${ws}px`,
      }) as CSSProperties,
    [hpx, d, ws],
  );

  return (
    <div className={`app${phase === 'book' ? ' app--book' : ''}`} ref={appRef} style={appStyle}>
      <ClickSpark
        className="spark-layer"
        sparkColor={theme === 'dark' ? ['#ff5b35', '#ffd166', '#f7f3ea'] : ['#c2360f', '#e69f00', '#171512']}
        sparkSize={3}
        sparkRadius={26}
        sparkCount={10}
        sparkWidth={1.4}
        duration={420}
        easing="ease-out"
        shape="line"
        glow={0.55}
        randomness={0.6}
      >
      <div className="hprobe" ref={probeRef} aria-hidden="true" />

      <header className="topbar">
        <button
          ref={aboutBtnRef}
          type="button"
          className="box lbl top-left about-btn"
          onClick={openAbout}
          aria-label="About and contact"
        >
          ABOUT<span className="about-extra"> / CONTACT</span>
        </button>
        <button
          type="button"
          className="logo logo-btn"
          onClick={goToCover}
          aria-label="Aryaman Sharma, AI Engineer, Sydney. Go to book cover."
          title="Book cover"
        >
          <span className="logo-main">Aryaman Sharma</span>
          <span className="logo-sub">AI ENGINEER · SYDNEY</span>
        </button>
        <div className="top-actions">
          <span className="lbl top-right">{N} BUILDS / 2026</span>
          <button
            type="button"
            className="box lbl icon-btn"
            onClick={toggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            aria-pressed={soundOn}
            title={soundOn ? 'Sound on' : 'Sound off'}
          >
            {soundOn ? (
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path d="M2 6h2.5L8 3v10L4.5 10H2z" fill="currentColor" />
                <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.3 3.8a6 6 0 0 1 0 8.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path d="M2 6h2.5L8 3v10L4.5 10H2z" fill="currentColor" />
                <path d="M10.5 6l4 4M14.5 6l-4 4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            )}
            <span className="btn-label">{soundOn ? 'SOUND' : 'MUTED'}</span>
          </button>
          <button
            type="button"
            className="box lbl icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <circle cx="8" cy="8" r="3" fill="currentColor" />
                <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.42 1.42M11.53 11.53l1.42 1.42M12.95 3.05l-1.42 1.42M4.47 11.53l-1.42 1.42" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path d="M13.2 10.2A5.6 5.6 0 0 1 5.8 2.8a5.8 5.8 0 1 0 7.4 7.4z" fill="currentColor" />
              </svg>
            )}
            <span className="btn-label">{theme === 'dark' ? 'LIGHT' : 'DARK'}</span>
          </button>
        </div>
      </header>

      <div
        className="shelf-ui"
        ref={shelfUiRef}
        inert={phase !== 'shelf' ? true : undefined}
        aria-hidden={phase !== 'shelf' ? true : undefined}
      >
      <p className="tagline">Applied AI engineer in Sydney. I build systems that make the call.</p>

      <nav className="tabs" aria-label="Project categories">
        <span className="tab-indicator" ref={indicatorRef} aria-hidden="true" />
        {categoryTabs.map((t) => (
          <button
            key={t.value}
            type="button"
            className="tab lbl"
            ref={(el) => {
              tabRefs.current[t.value] = el;
            }}
            onClick={() => jumpToTab(t.value)}
            aria-pressed={t.value === activeCategory}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <section
        className="shelf"
        ref={shelfRef}
        aria-label={`The shelf: ${N} project builds`}
        onPointerDown={onShelfPointerDown}
      >
        <div className="stage" ref={stageRef}>
          {Array.from({ length: TOTAL }, (_, v) => {
            const project = projects[v % N];
            return (
              <div
                key={v}
                className="tape"
                ref={(el) => {
                  tapeEls.current[v] = el;
                }}
                onPointerEnter={() => onTapePointerEnter(v)}
                onPointerLeave={() => onTapePointerLeave(v)}
                onClick={() => onTapeClick(v)}
              >
                <div className="face sp">
                  <CoverArt project={project} variant="spine" />
                </div>
                <div
                  className="face cv"
                  ref={(el) => {
                    coverEls.current[v] = el;
                  }}
                >
                  <CoverArt project={project} variant="cover" />
                </div>
              </div>
            );
          })}
        </div>
        <div className="stage stage--mirror" aria-hidden="true">
          {Array.from({ length: TOTAL }, (_, v) => {
            const project = projects[v % N];
            return (
              <div
                key={`m-${v}`}
                className="tape tape--mirror"
                ref={(el) => {
                  mirrorTapeEls.current[v] = el;
                }}
              >
                <div className="face sp">
                  <CoverArt project={project} variant="spine" />
                </div>
                <div className="face cv">
                  <CoverArt project={project} variant="cover" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <button type="button" className="playring" ref={ringRef} onClick={onRingClick} aria-label="Open project">
        <svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true">
          <path d="M1 1 L11 7 L1 13 Z" fill="currentColor" />
        </svg>
      </button>

      <div className="caption" aria-live="polite">
        <div className="cap-mask cap-mask--title">
          <BlurText
            key={activeProject.id}
            className="cap-title"
            text={activeProject.title}
            animateBy="letters"
            direction="bottom"
            delay={22}
            stepDuration={0.22}
            blur={8}
            distance={24}
            trigger="load"
          />
        </div>
        <div className="cap-mask">
          <span
            key={`sub-${activeProject.id}`}
            className="cap-sub lbl cap-anim"
            style={{ '--dir': captionDir } as CSSProperties}
          >
            {String(activeProject.index).padStart(2, '0')} / {N} · {activeProject.categoryLabel} · {activeProject.year}
          </span>
        </div>
        <div className="cap-mask">
          <span
            key={`hook-${activeProject.id}`}
            className="cap-hook cap-anim"
            style={{ '--dir': captionDir } as CSSProperties}
          >
            {activeProject.hook}
          </span>
        </div>
        <div className="cap-progress" aria-hidden="true">
          <span style={{ width: `${(activeIdx / Math.max(1, N - 1)) * 100}%` }} />
        </div>
        <p className="touch-hint">SWIPE TO BROWSE · TAP COVER TO OPEN</p>
      </div>

      <div className="arrows">
        <button type="button" className="arrow" onClick={() => step(-1)} aria-label="Previous project">
          <svg viewBox="0 0 18 10" width="18" height="10" aria-hidden="true">
            <path d="M5 1 L1 5 L5 9 M1 5 H17" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </button>
        <button type="button" className="arrow" onClick={() => step(1)} aria-label="Next project">
          <svg viewBox="0 0 18 10" width="18" height="10" aria-hidden="true">
            <path d="M13 1 L17 5 L13 9 M17 5 H1" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </button>
      </div>

        <footer className="foot">
          <span className="lbl">© 2026 ARYAMAN SHARMA · SYDNEY</span>
          <span className="lbl foot-links">
            <a href={GITHUB} target="_blank" rel="noopener noreferrer">
              GITHUB
            </a>{' '}
            /{' '}
            <a href={LINKEDIN} target="_blank" rel="noopener noreferrer">
              LINKEDIN
            </a>{' '}
            / <a href={`mailto:${EMAIL}`}>EMAIL</a>
          </span>
        </footer>
      

      </div>

      {phase === 'book' && (
        <BookScene
          profileSrc="/profile.jpg"
          onEnterShelf={enterShelf}
          onExitProgress={handleExitProgress}
          onOpenAbout={openAbout}
        />
      )}

      <div className="spine-tip" ref={tipRef} aria-hidden="true" />

      <div className="cursor" ref={cursorElRef} data-state="" aria-hidden="true">
        <span className="cur-ring" />
        <span className="cur-dot" />
        <span className="cur-label">
          OPEN
          <br />
          {String(activeProject.index).padStart(2, '0')}
        </span>
      </div>

      {detail && <DetailSheet detail={detail} onClose={closeDetail} />}
      {about && <AboutSheet data={about} onClose={closeAbout} />}

      <Noise
        key={theme}
        fixed
        opacity={theme === 'dark' ? 0.06 : 0.05}
        blendMode={theme === 'dark' ? 'overlay' : 'multiply'}
        size={1}
        fps={10}
        zIndex={40}
      />
      {loader !== 'gone' && <LoadingScreen progress={loadProgress} exiting={loader === 'exit'} dark={theme === 'dark'} />}
      </ClickSpark>
    </div>
  );
}
