import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { playCloseSheet } from '../lib/sound';

export type AboutData = {
  rect: { left: number; top: number; width: number; height: number };
};

const EMAIL = 'aryaman.sharma@student.uts.edu.au';
const GITHUB = 'https://github.com/Aryamanironman';
const LINKEDIN = 'https://www.linkedin.com/in/aryaman-sharma-734220353/';

export default function AboutSheet({ data, onClose }: { data: AboutData; onClose: () => void }) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closingRef = useRef(false);
  const animsRef = useRef<Animation[]>([]);
  const { rect } = data;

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
    const toInset = `inset(${rect.top}px ${window.innerWidth - rect.left - rect.width}px ${
      window.innerHeight - rect.top - rect.height
    }px ${rect.left}px round 3px)`;
    const anim = sheet.animate(
      [
        { clipPath: 'inset(0 0 0 0 round 0px)', transform: 'rotate(0deg)' },
        { clipPath: toInset, transform: 'rotate(-1.5deg)' },
      ],
      { duration: 700, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' }
    );
    anim.onfinish = () => onClose();
  }, [onClose, rect]);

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
          { clipPath: fromInset, transform: 'rotate(-1.5deg)' },
          { clipPath: 'inset(0 0 0 0 round 0px)', transform: 'rotate(0deg)' },
        ],
        { duration: reduce ? 1 : 950, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' }
      )
    );
    const lines = sheet.querySelectorAll<HTMLElement>('.rise');
    lines.forEach((el, i) => {
      anims.push(
        el.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0%)' }], {
          duration: reduce ? 1 : 850,
          delay: reduce ? 0 : 380 + i * 65,
          easing: 'cubic-bezier(.2,.8,.2,1)',
          fill: 'both',
        })
      );
    });
    const card = sheet.querySelector<HTMLElement>('.idcard');
    if (card) {
      anims.push(
        card.animate(
          [
            { transform: 'translateY(28px) rotate(-1.5deg)', opacity: 0 },
            { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
          ],
          {
            duration: reduce ? 1 : 900,
            delay: reduce ? 0 : 420,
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

  return (
    <div className="detail about" ref={sheetRef} role="dialog" aria-modal="true" aria-labelledby="about-title">
      <button ref={closeBtnRef} className="box lbl dclose" onClick={close} aria-label="Close about">
        CLOSE / ESC
      </button>

      <div className="dlogo" aria-hidden="true">
        <span className="dlogo-main">Aryaman Sharma</span>
        <span className="dlogo-sub">AI ENGINEER · SYDNEY</span>
      </div>

      <div className="dgrid dgrid--about">
        <div className="dleft">
          <div className="dmask">
            <div className="rise lbl d-eyebrow">ABOUT / AI ENGINEER / SYDNEY</div>
          </div>
          <div className="dmask">
            <h2 id="about-title" className="rise d-title d-title--about">
              AI systems that show their receipts.
            </h2>
          </div>
          <div className="dmask">
            <div className="rise lbl d-meta">
              SYDNEY, NSW · +61 405 430 459 · UTS BACHELOR OF AI
            </div>
          </div>
          <div className="dmask dmask--wide">
            <p className="rise d-desc">
              I&rsquo;m Aryaman Sharma, a final-year Bachelor of Artificial Intelligence student at UTS in Sydney. I
              build end-to-end AI systems across computer vision, LLM and RAG pipelines, reinforcement learning, and
              the interfaces that make them legible.
            </p>
          </div>
          <div className="dmask dmask--wide">
            <p className="rise d-desc">
              My work sits in the grounded part of applied AI: tying a generated line to a structured record, ordering
              retrieved facts by time, and deciding when an agent is not allowed to act. I shipped an open-source RAG
              library with CI, trained an AWS-hosted action-recognition model, and placed 4th at IBIS Competition 2026
              with STEADI.
            </p>
          </div>

          <div className="dmask">
            <div className="rise d-tags">
              {['Computer Vision', 'LLMs + RAG', 'Reinforcement Learning', 'Agents', 'Full-stack AI', 'Three.js'].map(
                (tag) => (
                  <span className="d-tag" key={tag}>
                    {tag}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="dmask">
            <div className="rise d-actions">
              <a className="dlink dlink--solid" href={`mailto:${EMAIL}`}>
                EMAIL ME <span aria-hidden="true">↗</span>
              </a>
              <a className="dlink" href={GITHUB} target="_blank" rel="noopener noreferrer">
                GITHUB <span aria-hidden="true">↗</span>
              </a>
              <a className="dlink" href={LINKEDIN} target="_blank" rel="noopener noreferrer">
                LINKEDIN <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>

        <div className="dright">
          <div className="idcard">
            <div className="idc-top">
              <span>ARYAMAN SHARMA</span>
              <span>2026</span>
            </div>
            <div className="idc-mono">AS</div>
            <div className="idc-name">
              Aryaman
              <br />
              Sharma
            </div>
            <div className="idc-role">AI Engineer · Sydney</div>
            <div className="idc-rows">
              <div>
                <span>FOCUS</span>
                <span>CV · LLMs · RL · Agents</span>
              </div>
              <div>
                <span>STUDY</span>
                <span>B. AI, UTS · 2024–2027</span>
              </div>
              <div>
                <span>AWARD</span>
                <span>4th, IBIS Competition 2026</span>
              </div>
              <div>
                <span>STATUS</span>
                <span>Open to graduate roles</span>
              </div>
              <div>
                <span>EMAIL</span>
                <span className="idc-email">{EMAIL}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
