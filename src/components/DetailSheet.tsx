import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Project } from '../data/projects';
import CoverArt from './CoverArt';
import { playCloseSheet, playCopy } from '../lib/sound';

export type DetailData = {
  project: Project;
  rect: { left: number; top: number; width: number; height: number };
};

export default function DetailSheet({ detail, onClose }: { detail: DetailData; onClose: () => void }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closingRef = useRef(false);
  const [copied, setCopied] = useState(false);
  const animsRef = useRef<Animation[]>([]);
  const { project, rect } = detail;

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    playCloseSheet();
    const sheet = sheetRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!sheet || reduce) {
      onClose();
      return;
    }
    animsRef.current.forEach((a) => a.cancel());
    const fromInset = `inset(${rect.top}px ${window.innerWidth - rect.left - rect.width}px ${
      window.innerHeight - rect.top - rect.height
    }px ${rect.left}px round 3px)`;
    const anim = sheet.animate(
      [
        { clipPath: 'inset(0 0 0 0 round 0px)', transform: 'rotate(0deg)' },
        { clipPath: fromInset, transform: 'rotate(-4.5deg)' },
      ],
      { duration: 850, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' }
    );
    anim.onfinish = () => onClose();
  }, [onClose, rect]);

  const copyLink = useCallback(async () => {
    const url = `${window.location.origin}${window.location.pathname}#${project.id}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    playCopy();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }, [project.id]);

  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    sheet.style.transformOrigin = `${cx}px ${cy}px`;
    const fromInset = `inset(${rect.top}px ${window.innerWidth - rect.left - rect.width}px ${
      window.innerHeight - rect.top - rect.height
    }px ${rect.left}px round 3px)`;
    const anims: Animation[] = [];

    anims.push(
      sheet.animate(
        [
          { clipPath: fromInset, transform: 'rotate(-4.5deg)' },
          { clipPath: 'inset(0 0 0 0 round 0px)', transform: 'rotate(0deg)' },
        ],
        { duration: reduce ? 1 : 1050, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' }
      )
    );

    const lines = sheet.querySelectorAll<HTMLElement>('.rise');
    lines.forEach((el, i) => {
      anims.push(
        el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0%)' }], {
          duration: reduce ? 1 : 900,
          delay: reduce ? 0 : 620 + i * 75,
          easing: 'cubic-bezier(.2,.8,.2,1)',
          fill: 'both',
        })
      );
    });

    const poster = posterRef.current;
    if (poster) {
      anims.push(
        poster.animate(
          [{ clipPath: 'circle(0% at 50% 45%)' }, { clipPath: 'circle(125% at 50% 45%)' }],
          {
            duration: reduce ? 1 : 1300,
            delay: reduce ? 0 : 520,
            easing: 'cubic-bezier(.22,1,.36,1)',
            fill: 'both',
          }
        )
      );
    }

    animsRef.current = anims;
    closeBtnRef.current?.focus({ preventScroll: true });
    return () => anims.forEach((a) => a.cancel());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const nn = String(project.index).padStart(2, '0');
  const titleId = `detail-title-${project.id}`;

  return (
    <div
      className="detail"
      ref={sheetRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button ref={closeBtnRef} className="box lbl dclose" onClick={close} aria-label="Close project">
        CLOSE / ESC
      </button>

      <div className="dlogo" aria-hidden="true">
        <span className="dlogo-main">Aryaman Sharma</span>
        <span className="dlogo-sub">AI ENGINEER · SYDNEY</span>
      </div>

      <div className="dgrid">
        <div className="dleft">
          <div className="dmask">
            <div className="rise lbl d-eyebrow">
              CASE {nn} / {project.categoryLabel} / {project.year}
            </div>
          </div>
          <div className="dmask">
            <h2 id={titleId} className="rise d-title">
              {project.title}
            </h2>
          </div>
          <div className="dmask">
            <div className="rise lbl d-meta">
              {project.stack.join(' / ')}
            </div>
          </div>
          <div className="dmask dmask--wide">
            <p className="rise d-desc">{project.description}</p>
          </div>

          <div className="dmask dmask--wide">
            <div className="rise d-metrics">
              {project.metrics.map((m) => (
                <div className="d-metric" key={m.label}>
                  <div className="d-metric-val">{m.value}</div>
                  <div className="d-metric-lbl">{m.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="dmask">
            <div className="rise d-tags">
              {project.stack.map((s) => (
                <span className="d-tag" key={s}>
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="dmask">
            <div className="rise d-actions">
              {project.live && (
                <a className="dlink dlink--solid" href={project.live} target="_blank" rel="noopener noreferrer">
                  LIVE SITE <span aria-hidden="true">↗</span>
                </a>
              )}
              {project.code && (
                <a className="dlink" href={project.code} target="_blank" rel="noopener noreferrer">
                  SOURCE CODE <span aria-hidden="true">↗</span>
                </a>
              )}
              {project.status && <span className="dstatus">{project.status}</span>}
              <button type="button" className="dlink dlink--ghost" onClick={copyLink}>
                {copied ? 'LINK COPIED' : 'COPY LINK'} <span aria-hidden="true">{copied ? '✓' : '⧉'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="dright">
          <div className="dposter" ref={posterRef}>
            <CoverArt project={project} variant="poster" />
          </div>
        </div>
      </div>
    </div>
  );
}
