import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, MapPin, Train } from 'lucide-react';

export interface HeroSlide {
  id: number;
  location: string;
  co2Saved: string;
  imageUrl: string;
  alt: string;
}

interface Hero3DStageProps {
  slides: HeroSlide[];
  currentSlideIndex: number;
  onSelectSlide: (idx: number) => void;
  onPlanTrip: () => void;
  onScrollToIntro: () => void;
}

const STATS = [
  { value: 18, label: 'Corridors' },
  { value: 24, label: 'Eco-Twins' },
  { value: 5312, label: 'Verified points' },
];

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function countAt(target: number, t: number) {
  const k = Math.min(Math.max(t, 0), 1);
  return Math.round(target * (1 - Math.pow(1 - k, 3)));
}

export const Hero3DStage: React.FC<Hero3DStageProps> = ({
  slides,
  currentSlideIndex,
  onSelectSlide,
  onPlanTrip,
  onScrollToIntro,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const card3DRef = useRef<HTMLDivElement | null>(null);
  const [counts, setCounts] = useState<number[]>(() =>
    STATS.map((s) => (prefersReduced() ? s.value : 0)),
  );

  // Count-up telemetry numbers on mount
  useEffect(() => {
    if (prefersReduced()) return;
    let raf = 0;
    const t0 = performance.now() + 350;
    const tick = (now: number) => {
      const t = (now - t0) / 1400;
      setCounts(STATS.map((s) => countAt(s.value, t)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // 3D pointer tilt + scroll depth parallax (pauses when offscreen or reduced-motion)
  useEffect(() => {
    const root = sectionRef.current;
    if (!root || prefersReduced()) return;

    let raf = 0;
    let visible = true;
    let last = performance.now();
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0, scroll: 0 };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = root.getBoundingClientRect();
      target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    };

    const onLeave = () => {
      target.x = 0;
      target.y = 0;
    };

    const frame = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const r = root.getBoundingClientRect();
      const scrollTarget = Math.max(0, Math.min(1, -r.top / Math.max(r.height, 1)));
      const ease = 1 - Math.pow(1 - 0.08, dt / 16.67);

      cur.x += (target.x - cur.x) * ease;
      cur.y += (target.y - cur.y) * ease;
      cur.scroll += (scrollTarget - cur.scroll) * ease;

      if (bgRef.current) {
        const bgX = (-cur.x * 12).toFixed(2);
        const bgY = (-cur.y * 8 + cur.scroll * 42).toFixed(2);
        bgRef.current.style.transform = `translate3d(${bgX}px, ${bgY}px, 0) scale(1.06)`;
      }

      if (card3DRef.current) {
        const rotY = (cur.x * 7).toFixed(2);
        const rotX = (-cur.y * 5.5).toFixed(2);
        const cardY = (-cur.scroll * 24).toFixed(2);
        card3DRef.current.style.transform = `perspective(1100px) rotateX(${rotX}deg) rotateY(${rotY}deg) translate3d(0, ${cardY}px, 0)`;
      }

      if (visible && !document.hidden) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = 0;
      }
    };

    const wake = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      wake();
    });
    io.observe(root);

    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', wake);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', wake);
    };
  }, []);

  const activeSlide = slides[currentSlideIndex] || slides[0];
  const headlineWords = ['Travel', 'India'];

  return (
    <section ref={sectionRef} className="hero-editorial">
      <div ref={bgRef} className="hero-background-wrap">
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`hero-slide-image ${idx === currentSlideIndex ? 'active' : ''}`}
            style={{ backgroundImage: `url('${slide.imageUrl}')` }}
            aria-label={slide.alt}
          />
        ))}
      </div>

      <div className="hero-scrim" />

      <div className="hero-content">
        <div className="hero-split-grid">
          <div className="hero-text-block">
            <span className="hero-eyebrow">Low-carbon travel across India</span>

            <h1 className="hero-headline">
              <span className="hero-line">
                {headlineWords.map((w, idx) => (
                  <span
                    key={w}
                    className="hero-word"
                    style={{ animationDelay: `${(0.08 + idx * 0.08).toFixed(2)}s` }}
                  >
                    {w}{' '}
                  </span>
                ))}
                <span
                  className="hero-word emphasis"
                  style={{ animationDelay: '0.24s' }}
                >
                  lighter
                </span>
              </span>
            </h1>

            <p className="hero-subhead">
              Journeys planned around empirical rail lines, protected forest buffers, and verified emission factors.
            </p>

            <p className="hero-stats-line">
              {STATS.map((st, idx) => (
                <React.Fragment key={st.label}>
                  <span className="hero-stat-num">
                    {(counts[idx] ?? st.value).toLocaleString('en-US')}
                  </span>{' '}
                  <span className="hero-stat-label">{st.label}</span>
                  {idx < STATS.length - 1 ? <span className="hero-stat-sep"> · </span> : null}
                </React.Fragment>
              ))}
            </p>

            <div className="hero-cta-group">
              <button
                onClick={onPlanTrip}
                className="btn-primary"
                style={{ height: '48px', padding: '0 24px', fontSize: '0.96rem' }}
              >
                <span>Plan my trip</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>

              <button
                onClick={onScrollToIntro}
                className="btn-tertiary"
                style={{ color: '#FAF7F2', fontSize: '0.94rem' }}
              >
                <span>How it works</span>
                <ChevronRight size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* 3D Depth Telemetry Card (Desktop) */}
          <div className="hero-3d-wrap" aria-hidden="true">
            <div ref={card3DRef} className="hero-3d-card">
              <div className="hero-3d-layer hero-3d-top">
                <span className="hero-3d-tag">
                  <Train size={13} strokeWidth={1.6} />
                  <span>Active corridor</span>
                </span>
                <span className="hero-3d-index">
                  0{currentSlideIndex + 1} / 0{slides.length}
                </span>
              </div>

              <div className="hero-3d-layer hero-3d-main">
                <div className="hero-3d-location">{activeSlide.location}</div>
                <div className="hero-3d-saving">{activeSlide.co2Saved}</div>
              </div>

              {/* Animated 3D Elevation & Route Arc */}
              <svg className="hero-3d-arc" viewBox="0 0 260 64" fill="none">
                <path
                  d="M12 52 Q 86 10, 142 32 T 248 16"
                  stroke="rgba(143, 181, 154, 0.35)"
                  strokeWidth="1.5"
                  strokeDasharray="3 5"
                />
                <path
                  className="hero-3d-arc-line"
                  d="M12 52 Q 86 10, 142 32 T 248 16"
                  stroke="#8FB59A"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="52" r="3.5" fill="#FAF7F2" />
                <circle cx="248" cy="16" r="4" fill="#C2603A" />
              </svg>

              <div className="hero-3d-layer hero-3d-foot">
                <span>CEA Grid v19</span>
                <span>WII Buffer Guard</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="hero-bottom-bar">
          <div className="hero-caption-pill">
            <MapPin size={15} strokeWidth={1.5} color="#8FB59A" />
            <span>{activeSlide.location}</span>
          </div>

          <div className="hero-scroll-cue" onClick={onScrollToIntro}>
            <span>Scroll</span>
            <div className="scroll-cue-line" />
          </div>

          <div className="hero-dots-row">
            {slides.map((_, sIdx) => (
              <button
                key={sIdx}
                onClick={() => onSelectSlide(sIdx)}
                className={`hero-dot-pill ${sIdx === currentSlideIndex ? 'active' : ''}`}
                title={`Slide ${sIdx + 1}`}
                aria-label={`View slide ${sIdx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
