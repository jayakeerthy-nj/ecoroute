import { useEffect, useRef, useState, type CSSProperties, type JSX, type ReactNode } from 'react';

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

/** A landmark on the eco-corridor walk. */
export type NearbyPlace = {
  /**
   * Drawing id:
   * - EcoRoute ids: "ridge" | "homestay" | "checkpost" | "rail" | "botanical"
   * - Legacy aliases: "tower" | "palace" | "gate" | "station" | "myeongdong"
   */
  id: string;
  /** Label shown above the drawing. */
  name: string;
  /** Straight-line distance in km (shown on hover). */
  km: number;
  /** Transit or walking time in minutes (shown by default). */
  walkMinutes: number;
};

export type NearbyWalkProps = {
  /** The landmarks along the corridor. */
  places?: NearbyPlace[];
  /** Name on the pin above the origin hub (left). */
  origin?: string;
  /** Formats the distance label. Default: 1.2 becomes "1.2 km". */
  formatDistance?: (km: number) => string;
  /** Formats the time label. Default: 15 becomes "15 min". */
  formatWalk?: (minutes: number) => string;
  /** Accessible description of the whole scene. */
  ariaLabel?: string;
  /** Small line centred above the drawing. Pass null to hide it. */
  hint?: string | null;
  /** Colour theme (controlled). */
  theme?: NearbyWalkTheme;
  /** Starting theme when uncontrolled. Default "classic". */
  defaultTheme?: NearbyWalkTheme;
  /** Called with the theme id when a dot is picked. */
  onThemeChange?: (theme: NearbyWalkTheme) => void;
  /** Show the four theme dots under the scene. Default true. */
  showThemes?: boolean;
  /** Soft light and a short fading trail that follow the pointer over the scene. */
  cursorEffect?: boolean;
  /** Extra content under the dots. */
  children?: ReactNode;
  /** Extra classes for the section. */
  className?: string;
  /** Inline styles for the section. */
  style?: CSSProperties;
};

export const THEMES = {
  classic: {
    label: 'Classic',
    dot: '#d9c48a',
    vars: {
      page: '#FAF7F2',
      page2: '#F3EEE6',
      bg: '#FFFFFF',
      wall: '#FFFFFF',
      ink: '#1F4D3A',
      roof: '#1F4D3A',
      stone: '#EFF0F2',
      hill: '#E6ECE8',
      win: '#E9EAEC',
      cloud: '#F2F4F3',
      'cloud-line': '#BCC5BF',
      sun: '#F1DFA0',
      beacon: '#C2603A',
      fg: '#1B1F1C',
      muted: '#5E665F',
      pin: '#1F4D3A',
      'pin-text': '#FAF7F2',
      walker: '#C2603A',
      route: '#1F4D3A',
      ground: '#1F4D3A',
      bg2: '#FFFFFF',
      lamp: '#ffe3a070',
      lamp2: '#ffffff00',
      trail: '#1F4D3A70',
      glow: '#f1dfa000',
      shadow: '#161a1428',
      stroke: '1.8',
      thin: '1.2',
    },
  },
  night: {
    label: 'Night',
    dot: '#15241D',
    vars: {
      page: '#0D1210',
      page2: '#131A16',
      bg: '#151C18',
      wall: '#1B2520',
      ink: '#D6E8DC',
      roof: '#8FB59A',
      stone: '#233029',
      hill: '#1E2A24',
      win: '#28362F',
      cloud: '#212D27',
      'cloud-line': '#54665D',
      sun: '#F5C469',
      beacon: '#F5C469',
      fg: '#EDEBE4',
      muted: '#9AA39B',
      pin: '#5FB58A',
      'pin-text': '#0D1210',
      walker: '#F5C469',
      route: '#8FB59A',
      ground: '#D6E8DC',
      bg2: '#151C18',
      lamp: '#ffd27a2a',
      lamp2: '#ffcf7a55',
      trail: '#5FB58Ab0',
      glow: '#ffc861',
      shadow: '#00000080',
      stroke: '1.8',
      thin: '1.2',
    },
  },
  sunset: {
    label: 'Sunset',
    dot: 'linear-gradient(#c9c5de, #fbc8a0)',
    vars: {
      page: '#f6e2d3',
      page2: '#efc9b2',
      bg: '#fdd4b2',
      bg2: '#c9c5de',
      wall: '#ffffff',
      ink: '#1f2a44',
      roof: '#1f2a44',
      stone: '#eff0f2',
      hill: '#c48b78',
      win: '#e9eaec',
      cloud: '#fde4cc',
      'cloud-line': '#e3a985',
      sun: '#ffb547',
      beacon: '#f2711c',
      ground: '#7a4a3a',
      fg: '#3d2418',
      muted: '#74503f',
      pin: '#1f2a44',
      'pin-text': '#ffd9a8',
      walker: '#e0553b',
      route: '#c9472f',
      lamp: '#ffd08a85',
      lamp2: '#ffb54730',
      trail: '#e0553ba0',
      glow: '#f2711c',
      shadow: '#7a3b2a45',
      stroke: '1.8',
      thin: '1.2',
    },
  },
  ink: {
    label: 'Ink',
    dot: 'radial-gradient(circle, #c8402f 0 24%, #1d1b19 28%)',
    vars: {
      page: '#f4efe6',
      page2: '#f4efe6',
      bg: '#faf7f1',
      wall: '#faf7f1',
      ink: '#1d1b19',
      roof: '#66615a',
      stone: '#ebe5da',
      hill: '#d8d0c3',
      win: '#f1ebe1',
      cloud: '#f4efe6',
      'cloud-line': '#b9b2a6',
      sun: '#e3d8c5',
      beacon: '#c8402f',
      fg: '#1d1b19',
      muted: '#6f685e',
      pin: '#c8402f',
      'pin-text': '#faf7f1',
      walker: '#c8402f',
      route: '#1d1b19',
      ground: '#1d1b19',
      bg2: '#faf7f1',
      lamp: '#fffdf890',
      lamp2: '#ffffff00',
      trail: '#c8402f80',
      glow: '#c8402f00',
      shadow: '#1d1b1926',
      stroke: '2.1',
      thin: '0.9',
    },
  },
};
export type NearbyWalkTheme = keyof typeof THEMES;
const THEME_IDS = Object.keys(THEMES) as NearbyWalkTheme[];
const themeVars = (t: NearbyWalkTheme) =>
  Object.fromEntries(Object.entries(THEMES[t].vars).map(([k, v]) => [`--nw-${k}`, v])) as CSSProperties;

export const DEFAULT_PLACES: NearbyPlace[] = [
  { id: 'botanical', name: 'Monuments', km: 1.2, walkMinutes: 15 },
  { id: 'rail', name: 'Museums', km: 2.4, walkMinutes: 28 },
  { id: 'checkpost', name: 'Temples', km: 3.1, walkMinutes: 36 },
  { id: 'homestay', name: 'Homestays', km: 4.0, walkMinutes: 48 },
  { id: 'ridge', name: 'Scenery', km: 5.2, walkMinutes: 60 },
];

const W = 1200;
const FLIP = `translate(${W},0) scale(-1,1)`;
const ROUTE =
  'M100 262 C100 274 112 279 130 279 L870 279 C910 279 938 262 960 236 C986 204 1030 178 1076 174';

type SlotLayout = {
  i: number;
  hit: [number, number, number, number];
  lbl: [number, number, 'middle' | 'end'];
};

const SLOT_1: SlotLayout = { i: 1, hit: [195, 94, 145, 170], lbl: [267, 114, 'middle'] };
const SLOT_2: SlotLayout = { i: 2, hit: [348, 106, 172, 158], lbl: [435, 128, 'middle'] };
const SLOT_3: SlotLayout = { i: 3, hit: [552, 126, 136, 138], lbl: [620, 142, 'middle'] };
const SLOT_4: SlotLayout = { i: 4, hit: [716, 122, 178, 142], lbl: [805, 140, 'middle'] };
const SLOT_5: SlotLayout = { i: 5, hit: [954, 14, 160, 250], lbl: [1062, 66, 'end'] };

const LAYOUT: Record<string, SlotLayout> = {
  botanical: SLOT_1,
  myeongdong: SLOT_1,
  rail: SLOT_2,
  station: SLOT_2,
  checkpost: SLOT_3,
  gate: SLOT_3,
  homestay: SLOT_4,
  palace: SLOT_4,
  ridge: SLOT_5,
  tower: SLOT_5,
};

const d = (i: number) => ({ '--d': `${i * 120}ms` }) as CSSProperties;
const tw = (s: number) => ({ '--tw': `${s}s` }) as CSSProperties;

// Western Ghats Shola Ridge & Biodiversity Watchtower (mirrored to far right)
function SholaRidge() {
  return (
    <>
      <path className="nw-hill" d="M0 262C30 230 70 175 118 172C170 169 230 215 300 262Z" />
      <path className="nw-stone" d="M98 176L108 134H128L138 176Z" />
      <path className="nw-line" d="M104 154H132M110 134V104M126 134V104" />
      <rect className="nw-wall" x="100" y="92" width="36" height="12" rx="3" />
      <path className="nw-roof" d="M95 92L118 76L141 92Z" />
      <path className="nw-line" d="M118 76V46M113 56H123" />
      <circle className="nw-ring" cx="118" cy="42" r="3.5" />
      <circle className="nw-beacon" cx="118" cy="42" r="3.5" />
      {/* Shola ridge trees */}
      <circle className="nw-hill" cx="62" cy="224" r="14" />
      <circle className="nw-hill" cx="176" cy="212" r="16" />
      <path className="nw-line" d="M62 238V250M176 228V244" />
    </>
  );
}

// Malnad / Kodagu Eco-Homestay with tiled pitched roof & solar panel
function EcoHomestay() {
  return (
    <>
      <rect className="nw-stone" x="330" y="248" width="130" height="14" />
      <rect className="nw-wall" x="344" y="206" width="102" height="42" />
      {/* Veranda pillars */}
      <path className="nw-line" d="M358 206V248M382 206V248M418 206V248M436 206V248" />
      {/* Lit eco-homestay windows & door */}
      <rect className="nw-lit nw-tw" style={tw(0.5)} x="364" y="218" width="12" height="14" rx="2" />
      <rect className="nw-door" x="392" y="220" width="16" height="28" rx="2" />
      <rect className="nw-lit nw-tw" style={tw(1.4)} x="422" y="218" width="12" height="14" rx="2" />
      {/* Pitched Mangalore tile roof */}
      <path className="nw-roof" d="M326 206L395 168L464 206Z" />
      {/* Rooftop solar array */}
      <path className="nw-lit" d="M372 178L392 167L408 176L388 187Z" />
    </>
  );
}

// Forest Sanctuary Checkpost Archway (KFD style)
function ForestCheckpost() {
  return (
    <>
      <path className="nw-stone" d="M532 262V220H628V262H598V238Q580 222 562 238V262Z" />
      <path className="nw-thin" d="M532 236H560M600 236H628M532 249H562M598 249H628" />
      {/* Timber checkpost beam & sign */}
      <rect className="nw-wall" x="554" y="196" width="52" height="14" rx="2" />
      <path className="nw-thin" d="M562 203H598" />
      <path className="nw-roof" d="M524 196L580 174L636 196Z" />
      {/* Bamboo barrier */}
      <path className="nw-line" d="M518 242H546" />
      <circle className="nw-beacon" cx="546" cy="242" r="2.5" />
    </>
  );
}

// Heritage Indian Railway Junction with arched facade & electric catenary
function HeritageRail() {
  return (
    <>
      <rect className="nw-wall" x="688" y="208" width="154" height="54" />
      <rect className="nw-wall" x="740" y="186" width="50" height="76" />
      <path className="nw-dome" d="M748 186A17 17 0 0 1 782 186Z" />
      <path className="nw-line" d="M765 169V156" />
      <circle className="nw-wall" cx="765" cy="154" r="2.5" />
      {/* Side minarets / domes */}
      <rect className="nw-wall" x="694" y="198" width="14" height="10" />
      <path className="nw-dome" d="M694 198A7 7 0 0 1 708 198Z" />
      <rect className="nw-wall" x="822" y="198" width="14" height="10" />
      <path className="nw-dome" d="M822 198A7 7 0 0 1 836 198Z" />
      {/* Clock & arched entrance */}
      <circle className="nw-thin" cx="765" cy="204" r="6" />
      <path className="nw-lit" d="M755 262V240Q765 228 775 240V262Z" />
      {[698, 716, 796, 814].map((x, i) => (
        <path
          key={x}
          className={i === 1 ? 'nw-lit nw-tw' : 'nw-thin'}
          d={`M${x} 248V232Q${x + 6} 224 ${x + 12} 232V248Z`}
        />
      ))}
      {/* Electric rail overhead catenary mast */}
      <path className="nw-thin" d="M674 262V188H688" />
    </>
  );
}

// Lalbagh Botanical Glasshouse & Tropical Canopy
function BotanicalCanopy() {
  return (
    <>
      {/* Glasshouse conservatory */}
      <rect className="nw-wall" x="884" y="218" width="84" height="44" />
      <path className="nw-stone" d="M884 218Q926 178 968 218Z" />
      <path className="nw-thin" d="M904 218V262M926 198V262M948 218V262" />
      <path className="nw-lit" d="M918 262V242Q926 232 934 242V262Z" />
      {/* Flanking tropical canopy trees */}
      <circle className="nw-hill" cx="876" cy="224" r="18" />
      <path className="nw-line" d="M876 242V262" />
      <circle className="nw-hill" cx="980" cy="216" r="22" />
      <path className="nw-line" d="M980 238V262" />
    </>
  );
}

// Bengaluru Transit Hub (Origin) with solar roof & EV shuttle bay
function TransitOrigin() {
  return (
    <>
      <rect className="nw-wall" x="1030" y="154" width="140" height="108" />
      <rect className="nw-stone" x="1024" y="148" width="152" height="7" />
      <path className="nw-thin" d="M1030 190H1170M1030 226H1170" />
      {[164, 200].flatMap((y) =>
        [1046, 1089, 1132].map((x, i) => (
          <rect
            key={`${x}-${y}`}
            className={(x + y) % 3 === 0 ? 'nw-lit nw-tw' : i === 1 ? 'nw-lit' : 'nw-win'}
            style={tw((x % 7) * 0.4)}
            x={x}
            y={y}
            width="22"
            height="16"
            rx="2"
          />
        )),
      )}
      <rect className="nw-win" x="1046" y="236" width="22" height="16" rx="2" />
      <rect className="nw-lit" x="1132" y="236" width="22" height="16" rx="2" />
      <rect className="nw-door" x="1086" y="232" width="28" height="30" rx="3" />
      {/* Rooftop solar pergola */}
      <path className="nw-line" d="M1044 148L1054 128H1146L1156 148" />
      <rect className="nw-lit" x="1062" y="132" width="32" height="10" rx="2" />
      <rect className="nw-lit" x="1104" y="132" width="32" height="10" rx="2" />
    </>
  );
}

const DRAW: Record<string, () => JSX.Element> = {
  ridge: SholaRidge,
  tower: SholaRidge,
  homestay: EcoHomestay,
  palace: EcoHomestay,
  checkpost: ForestCheckpost,
  gate: ForestCheckpost,
  rail: HeritageRail,
  station: HeritageRail,
  botanical: BotanicalCanopy,
  myeongdong: BotanicalCanopy,
};

/** Interactive line-drawing eco-corridor walk from your origin hub to the Western Ghats ridge. */
export function NearbyWalk({
  places = DEFAULT_PLACES,
  origin = 'Bengaluru Hub',
  ariaLabel,
  hint = 'Plan anywhere using EcoRoute',
  theme,
  defaultTheme = 'classic',
  onThemeChange,
  showThemes = true,
  cursorEffect = true,
  children,
  className,
  style,
}: NearbyWalkProps) {
  const [ownTheme, setOwnTheme] = useState(defaultTheme);
  const current = theme ?? ownTheme;
  const pick = (t: NearbyWalkTheme) => {
    if (theme === undefined) setOwnTheme(t);
    onThemeChange?.(t);
  };
  const ref = useRef<HTMLDivElement | null>(null);
  const list = places.filter((p) => DRAW[p.id] && LAYOUT[p.id]);

  const [shown, setShown] = useState(false);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      setShown(true);
      return;
    }
    setArmed(true);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.25) setShown(true);
        else if (!e.isIntersecting) setShown(false);
      },
      { threshold: [0, 0.25] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const [active, setActive] = useState<string | null>(null);
  const touch = useRef(false);
  const off = (id: string) => setActive((a) => (a === id ? null : a));
  const toggle = (id: string) => setActive((a) => (a === id ? null : id));

  useEffect(() => {
    const card = ref.current;
    if (!cursorEffect || !card || !matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches)
      return;
    const dots = Array.from(card.querySelectorAll('.nw-dot')) as HTMLElement[];
    const hist: number[][] = [];
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      raf = 0,
      idle = 0,
      inside = false;
    const tick = () => {
      const dx = tx - x,
        dy = ty - y;
      x += dx * 0.2;
      y += dy * 0.2;
      hist.unshift([x, y]);
      hist.length = Math.min(hist.length, dots.length * 2);
      const [ox, oy] = hist[hist.length - 1];
      const spread = Math.hypot(x - ox, y - oy);
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      card.style.setProperty('--nw-trail-o', String(Math.min(1, spread / 50)));
      dots.forEach((dot, k) => {
        const [px, py] = hist[Math.min(k * 2, hist.length - 1)];
        dot.style.transform = `translate3d(${px}px,${py}px,0) scale(${1 - (k / dots.length) * 0.6})`;
      });
      idle = Math.abs(dx) + Math.abs(dy) < 0.3 && spread < 0.5 ? idle + 1 : 0;
      raf = idle > 2 ? 0 : requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!inside) {
        inside = true;
        x = tx;
        y = ty;
        hist.length = 0;
        card.dataset.lamp = '';
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const leave = () => {
      inside = false;
      delete card.dataset.lamp;
    };
    card.addEventListener('pointermove', move, { passive: true });
    card.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerleave', leave);
    };
  }, [cursorEffect]);

  return (
    <section
      data-nearby-walk=""
      data-armed={armed || undefined}
      data-shown={shown || undefined}
      className={cn('nw-section', className)}
      style={{ ...themeVars(current), ...style }}
    >
      <style>{CSS}</style>
      {hint && <p className="nw-hint">{hint}</p>}
      <div ref={ref} className="nw-card">
        {cursorEffect && <div className="nw-fx nw-lamp" aria-hidden="true" />}
        <div className="nw-svg-scroll">
          <svg
            className="nw-svg"
            viewBox={`0 0 ${W} 300`}
            role="group"
            aria-label={ariaLabel ?? `${origin} and corridor stops: ${list.map((p) => p.name).join(', ')}`}
          >
            <g transform={FLIP} aria-hidden="true">
              <path className="nw-cloud nw-cloudA" d="M300 58a14 14 0 0 1 26-6a11 11 0 0 1 19 8h-45z" />
              <path className="nw-cloud nw-cloudB" d="M820 44a16 16 0 0 1 30-7a12 12 0 0 1 21 9h-51z" />
            </g>

            {list.map((p) => {
              const { i, hit, lbl } = LAYOUT[p.id];
              const Draw = DRAW[p.id];
              const [lx, ly, anchor] = lbl;
              const on = active === p.id;
              return (
                <g
                  key={p.id}
                  className="nw-spot"
                  tabIndex={0}
                  role="button"
                  aria-label={p.name}
                  aria-pressed={on}
                  data-active={on || undefined}
                  onPointerDown={(e) => (touch.current = e.pointerType !== 'mouse')}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(p.id)}
                  onPointerLeave={(e) => e.pointerType === 'mouse' && off(p.id)}
                  onClick={() => touch.current && toggle(p.id)}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && setActive(p.id)}
                  onBlur={() => off(p.id)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle(p.id))}
                >
                  <rect className="nw-hit" x={hit[0]} y={hit[1]} width={hit[2]} height={hit[3]} />
                  <g className="nw-bob">
                    <g className={cn('nw-rise', (p.id === 'ridge' || p.id === 'tower') && 'nw-far')} style={d(i)}>
                      <g transform={FLIP}>
                        <Draw />
                      </g>
                    </g>
                  </g>
                  <g className="nw-lbl" style={d(i)}>
                    <text x={lx} y={ly + 10} textAnchor={anchor} className="nw-name">
                      {p.name}
                    </text>
                  </g>
                </g>
              );
            })}

            <g className="nw-rise" style={d(0)}>
              <g transform={FLIP}>
                <TransitOrigin />
              </g>
            </g>

            <path className="nw-ground" d={`M0 262H${W}`} />
            <path className="nw-route" d={ROUTE} />
            <circle className="nw-walker" r="4" style={{ offsetPath: `path("${ROUTE}")` }} />
            <circle className="nw-walker nw-walker2" r="4" style={{ offsetPath: `path("${ROUTE}")` }} />
          </svg>
        </div>
        {cursorEffect && (
          <>
            <div className="nw-fx nw-lamp2" aria-hidden="true" />
            <div className="nw-fx nw-trail" aria-hidden="true">
              {Array.from({ length: 10 }, (_, k) => (
                <span
                  key={k}
                  className="nw-dot"
                  style={{ opacity: `calc(var(--nw-trail-o, 0) * ${1 - k / 10})` }}
                />
              ))}
            </div>
          </>
        )}
      </div>
      {showThemes && (
        <div role="group" aria-label="Colour theme" className="nw-themes">
          {THEME_IDS.map((t) => (
            <button
              key={t}
              type="button"
              aria-label={`Theme: ${THEMES[t].label}`}
              aria-pressed={current === t}
              title={THEMES[t].label}
              onClick={() => pick(t)}
              className={cn('nw-theme-btn', current === t && 'nw-theme-active')}
            >
              <span className="nw-theme-dot" style={{ background: THEMES[t].dot }} />
            </button>
          ))}
        </div>
      )}
      {children}
    </section>
  );
}

export default NearbyWalk;

const VARS = Object.keys(THEMES.classic.vars);
const NUMS = ['stroke', 'thin'];
const CSS = `
${VARS.map((k) =>
  NUMS.includes(k)
    ? `@property --nw-${k}{syntax:"<number>";inherits:true;initial-value:1.8}`
    : `@property --nw-${k}{syntax:"<color>";inherits:true;initial-value:transparent}`,
).join('\n')}
[data-nearby-walk]{background:linear-gradient(var(--nw-page),var(--nw-page2));display:flex;width:100%;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:56px 24px;color:var(--nw-fg)}
[data-nearby-walk]{--nw-ease:cubic-bezier(0.22,1,0.36,1);transition:${VARS.map((k) => `--nw-${k} .6s ease`).join(',')}}
[data-nearby-walk] .nw-hint{margin:0;text-align:center;font-size:13.5px;line-height:20px;font-weight:500;letter-spacing:0.01em;color:var(--nw-muted)}
[data-nearby-walk] .nw-card{position:relative;isolation:isolate;width:100%;max-width:1200px;overflow:hidden;border-radius:20px;padding:24px 2.5% 20px;background:linear-gradient(var(--nw-bg2),var(--nw-bg) 82%);box-shadow:0 0 0 1px color-mix(in srgb,var(--nw-ink) 7%,transparent),0 30px 60px -20px var(--nw-shadow)}
[data-nearby-walk] .nw-card{--mx:-999px;--my:-999px}
[data-nearby-walk] .nw-svg-scroll{width:100%;overflow-x:auto;scrollbar-width:none}
[data-nearby-walk] .nw-svg-scroll::-webkit-scrollbar{display:none}
[data-nearby-walk] .nw-svg{position:relative;z-index:1;display:block;height:auto;width:100%;min-width:680px;overflow:visible}
[data-nearby-walk] .nw-themes{display:flex;justify-content:center;gap:10px}
[data-nearby-walk] .nw-theme-btn{display:grid;width:28px;height:28px;cursor:pointer;place-items:center;border-radius:9999px;border:none;background:transparent;padding:0;outline:none;transition:box-shadow .3s ease}
[data-nearby-walk] .nw-theme-btn:focus-visible{outline:2px solid var(--nw-ink);outline-offset:2px}
[data-nearby-walk] .nw-theme-active{box-shadow:0 0 0 1.5px var(--nw-ink)}
[data-nearby-walk] .nw-theme-dot{width:16px;height:16px;border-radius:9999px;box-shadow:inset 0 0 0 1px rgba(0,0,0,0.18);transition:transform .2s ease}
[data-nearby-walk] .nw-theme-btn:hover .nw-theme-dot{transform:scale(1.1)}
[data-nearby-walk] .nw-fx{display:none;position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .45s ease}
@media (hover:hover) and (prefers-reduced-motion:no-preference){[data-nearby-walk] .nw-fx{display:block}}
[data-nearby-walk] .nw-card[data-lamp] .nw-fx{opacity:1}
[data-nearby-walk] .nw-lamp{z-index:0;background:radial-gradient(220px circle at var(--mx) var(--my),var(--nw-lamp),transparent 70%)}
[data-nearby-walk] .nw-lamp2{z-index:2;mix-blend-mode:soft-light;background:radial-gradient(160px circle at var(--mx) var(--my),var(--nw-lamp2),transparent 70%)}
[data-nearby-walk] .nw-trail{z-index:2}
[data-nearby-walk] .nw-dot{position:absolute;left:-3.5px;top:-3.5px;width:7px;height:7px;border-radius:50%;background:var(--nw-trail);will-change:transform}
[data-nearby-walk] .nw-spot{cursor:pointer;outline:none}
[data-nearby-walk] .nw-hit{fill:transparent;pointer-events:all}
[data-nearby-walk] .nw-spot>:not(.nw-hit){pointer-events:none}
[data-nearby-walk] .nw-spot:focus-visible .nw-name{text-decoration:underline;text-underline-offset:3px}
[data-nearby-walk] .nw-bob{transform-box:fill-box;transform-origin:center bottom}
[data-nearby-walk] .nw-km,[data-nearby-walk] .nw-walk{transition:opacity .3s var(--nw-ease),filter .3s var(--nw-ease);font-variant-numeric:tabular-nums}
[data-nearby-walk] .nw-km,[data-nearby-walk] .nw-spot[data-active] .nw-walk{opacity:0;filter:blur(3px)}
[data-nearby-walk] .nw-spot[data-active] .nw-km{opacity:1;filter:none}
[data-nearby-walk] .nw-spot[data-active] .nw-name{fill:var(--nw-ink)}
[data-nearby-walk] :is(.nw-line,.nw-thin,.nw-wall,.nw-stone,.nw-roof,.nw-dome,.nw-hill,.nw-lit,.nw-win,.nw-door,.nw-ground){stroke:var(--nw-ink);stroke-width:var(--nw-stroke);stroke-linejoin:round;stroke-linecap:round}
[data-nearby-walk] :is(.nw-line,.nw-thin){fill:none}
[data-nearby-walk] .nw-thin{stroke-width:var(--nw-thin)}
[data-nearby-walk] .nw-wall{fill:var(--nw-wall)}
[data-nearby-walk] .nw-stone{fill:var(--nw-stone)}
[data-nearby-walk] :is(.nw-roof,.nw-dome,.nw-door){fill:var(--nw-roof)}
[data-nearby-walk] .nw-hill{fill:var(--nw-hill);stroke:none}
[data-nearby-walk] .nw-win{fill:var(--nw-win);stroke-width:var(--nw-thin)}
[data-nearby-walk] .nw-lit{fill:var(--nw-sun);stroke-width:var(--nw-thin)}
[data-nearby-walk] .nw-far{opacity:.82}
[data-nearby-walk] .nw-bulb{fill:var(--nw-sun);stroke:var(--nw-ink);stroke-width:.8}
[data-nearby-walk] .nw-ground{fill:none;stroke:var(--nw-ground);stroke-width:calc(var(--nw-stroke) + .2);stroke-dasharray:1200}
[data-nearby-walk] .nw-route{fill:none;stroke:var(--nw-route);stroke-width:1.6;stroke-linecap:round;stroke-dasharray:2 9;opacity:.55}
[data-nearby-walk] .nw-walker{display:none;fill:var(--nw-walker);stroke:var(--nw-bg);stroke-width:1.5}
@supports (offset-path:path("M0 0")){[data-nearby-walk] .nw-walker{display:block;offset-rotate:0deg}}
[data-nearby-walk] .nw-cloud{fill:var(--nw-cloud);stroke:var(--nw-cloud-line);stroke-width:1.2}
[data-nearby-walk] .nw-beacon{fill:var(--nw-beacon);stroke:var(--nw-ink);stroke-width:1;filter:drop-shadow(0 0 3px var(--nw-glow)) drop-shadow(0 0 8px var(--nw-glow))}
[data-nearby-walk] .nw-ring{fill:none;stroke:var(--nw-beacon);stroke-width:1.5;opacity:0;transform-box:fill-box;transform-origin:center}
[data-nearby-walk] .nw-pin :is(rect,path){fill:var(--nw-pin)}
[data-nearby-walk] .nw-pin text{fill:var(--nw-pin-text);font-size:13.5px;font-weight:600}
[data-nearby-walk] text{font-family:inherit}
[data-nearby-walk] .nw-name{fill:var(--nw-fg);font-size:15px;font-weight:600}
[data-nearby-walk] .nw-dist{fill:var(--nw-muted);font-size:13.5px}
@media (max-width:640px){
  [data-nearby-walk]{padding:40px 16px}
  [data-nearby-walk] .nw-card{padding:16px 16px 14px;border-radius:16px}
}
@media (prefers-reduced-motion:no-preference){
[data-nearby-walk][data-armed]:not([data-shown]) :is(.nw-rise,.nw-lbl,.nw-route,.nw-walker){opacity:0}
[data-nearby-walk][data-armed] .nw-ground{stroke-dashoffset:1200}
[data-nearby-walk][data-shown] .nw-ground{animation:nw-draw .9s var(--nw-ease) forwards}
[data-nearby-walk][data-shown] .nw-rise{animation:nw-rise .7s var(--nw-ease) var(--d) both}
[data-nearby-walk][data-shown] .nw-far{animation-name:nw-rise-far}
[data-nearby-walk][data-shown] .nw-lbl{animation:nw-fade .5s ease calc(var(--d) + 250ms) both}
[data-nearby-walk][data-shown] .nw-route{animation:nw-fade-route .6s ease .9s both,nw-flow 2.4s linear .9s infinite}
[data-nearby-walk][data-shown] .nw-walker{animation:nw-fade .4s ease 1.2s both,nw-walk 16s linear 1.2s infinite}
[data-nearby-walk][data-shown] .nw-walker2{animation:nw-fade .4s ease 1.2s both,nw-walk 16s linear -6.8s infinite}
[data-nearby-walk] .nw-beacon{animation:nw-blink 1.6s ease-in-out infinite}
[data-nearby-walk] .nw-ring{animation:nw-pulse 1.6s ease-out infinite}
[data-nearby-walk] .nw-tw{animation:nw-twinkle 3.2s ease-in-out var(--tw,0s) infinite alternate}
[data-nearby-walk] .nw-cloudA{animation:nw-driftA 18s ease-in-out infinite alternate}
[data-nearby-walk] .nw-cloudB{animation:nw-driftB 22s ease-in-out infinite alternate}
[data-nearby-walk] .nw-spot[data-active] .nw-bob{animation:nw-bounce .6s cubic-bezier(0.34,1.56,0.64,1) 1}
}
@keyframes nw-bounce{40%{transform:translateY(-10px)}}
@keyframes nw-draw{to{stroke-dashoffset:0}}
@keyframes nw-rise{from{opacity:0;transform:translateY(14px);filter:blur(4px)}}
@keyframes nw-rise-far{from{opacity:0;transform:translateY(14px);filter:blur(4px)}to{opacity:.82}}
@keyframes nw-fade{from{opacity:0}}
@keyframes nw-fade-route{from{opacity:0}to{opacity:.55}}
@keyframes nw-flow{to{stroke-dashoffset:-22}}
@keyframes nw-walk{from{offset-distance:0%}to{offset-distance:100%}}
@keyframes nw-blink{50%{opacity:.35}}
@keyframes nw-pulse{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(3.2)}}
@keyframes nw-twinkle{to{opacity:.55}}
@keyframes nw-driftA{to{transform:translateX(40px)}}
@keyframes nw-driftB{to{transform:translateX(-36px)}}
`;
