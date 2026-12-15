import { useMemo } from 'react';
import ShinyText from './reactbits/ShinyText';

const BOOKS = 28;

function spineHeight(i: number) {
  const pattern = [12, 18, 15, 24, 20, 16, 26, 14];
  return pattern[i % pattern.length];
}

export default function LoadingScreen({
  progress,
  exiting,
  dark,
}: {
  progress: number;
  exiting: boolean;
  dark: boolean;
}) {
  const filled = Math.round((Math.max(0, Math.min(100, progress)) / 100) * BOOKS);
  const heights = useMemo(() => Array.from({ length: BOOKS }, (_, i) => spineHeight(i)), []);

  return (
    <div
      className={`loader${exiting ? ' loader--exit' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Aryaman Sharma's portfolio"
    >
      <div className="loader-inner">
        <div className="loader-kicker lbl">ARYAMAN SHARMA / PORTFOLIO / 2026</div>
        <ShinyText
          text="Off the Shelf"
          className="loader-title"
          color={dark ? '#f3eee4' : '#171512'}
          shineColor={dark ? '#ff7a56' : '#c2360f'}
          speed={2.6}
          shineWidth={0.9}
          softness={0.7}
          glow={0.15}
        />
        <div className="loader-shelf" aria-hidden="true">
          {heights.map((h, i) => (
            <span key={i} className={`loader-book${i < filled ? ' is-filled' : ''}`} style={{ height: `${h}px` }} />
          ))}
        </div>
        <div className="loader-meter">
          <div className="loader-meter-track">
            <span style={{ width: `${progress}%` }} />
          </div>
          <div className="loader-meta lbl">
            <span>SHELVING {BOOKS} BUILDS</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>
      </div>
      <div className="loader-foot lbl">CASE 00 → 28 · SYDNEY · CLICK / TAP FOR SOUND · SCROLL TO OPEN</div>
    </div>
  );
}
