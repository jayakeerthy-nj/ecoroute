# EcoRoute Brand & Design System

## 1. Brand Identity
- **Product**: EcoRoute — a biodiversity-sensitive travel planner and carbon comparison engine for journeys across India.
- **Character**: Measured, grounded, field-ready.
- **World**: Topographic maps, railway timetables, and warm ivory field-journal paper with deep forest ink.
- **Brand Symbol**: Folded map with a terracotta location pin (`EcoRouteMark` in [brand-mark.tsx](frontend/src/components/ui/brand-mark.tsx) and [favicon.svg](frontend/public/favicon.svg)).

---

## 2. Color Palette & Font Colors

All interface colors are defined as CSS custom properties in [frontend/src/styles/index.css](frontend/src/styles/index.css). Components must use semantic tokens rather than hardcoded hex values so light and dark themes remain accessible (WCAG AA >= 4.5:1 contrast).

### Light Theme (Warm Ivory Paper — Default)
| Token | Hex / Value | Role |
|---|---|---|
| `--bg-canvas` | `#FAF7F2` | Page background |
| `--bg-surface` | `#FFFFFF` | Cards, inputs, modals |
| `--bg-surface-warm` | `#F3EEE6` | Alternating bands, recessed panels |
| `--color-ink` | `#1B1F1C` | Primary headings & body text |
| `--color-ink-muted` | `#5E665F` | Secondary descriptions & labels |
| `--color-ink-subtle` | `#8C948D` | Captions & helper text |
| `--color-primary` | `#1F4D3A` | Primary actions, active accents, verified green |
| `--color-moss` | `#6B8F71` | Secondary nature/botanical accent |
| `--color-terracotta` | `#C2603A` | Map pin & warm highlight (used sparingly) |
| `--color-caution` | `#B45309` | Warnings, economical route highlight |
| `--border-hairline` | `#E4DDD0` | 1px card & section dividers |

### Dark Theme (`[data-theme="dark"]` — Nocturnal Field Journal)
| Token | Hex / Value | Role |
|---|---|---|
| `--bg-canvas` | `#0D1210` | Deep forest-black canvas |
| `--bg-surface` | `#151C18` | Elevated card surface |
| `--bg-surface-warm` | `#19221D` | Warm dark panel |
| `--color-ink` | `#EDEBE4` | Primary text |
| `--color-ink-muted` | `#9AA39B` | Secondary text |
| `--color-ink-subtle` | `#6A746B` | Muted meta text |
| `--color-primary` | `#5FB58A` | Primary sage accent |
| `--color-moss` | `#8DB593` | Botanical accent |
| `--color-terracotta` | `#E08A62` | Warm terracotta accent |
| `--color-caution` | `#FBBF24` | Caution & economical route highlight |
| `--border-hairline` | `rgba(255, 255, 255, 0.08)` | Hairline borders |

### Dark Map Surface (CartoDB / Leaflet Panel)
- Map header/footer text uses `#FFFFFF` (primary), `#E2E8F0` / `#CBD5E1` (secondary), and `#94A3B8` (muted, >= 6.5:1 on `#070E14`).
- Corridor lines: Fastest `#38BDF8`, Economical `#F59E0B`, Greenest `#10B981`.

---

## 3. Typography
- **Display**: `'Plus Jakarta Sans'`, `'Outfit'`, system sans (`--font-display`) — weights `600`–`700`, tight tracking (`-0.02em` to `-0.03em`) only on large headings.
- **Body / UI**: `'Inter'`, system sans (`--font-sans`) — weights `400`–`600`, `1.6` line-height, `65ch` max measure.
- **Tabular / Telemetry**: `'JetBrains Mono'`, monospace (`--font-mono`) with `font-variant-numeric: tabular-nums` on emissions (`kg CO₂e`), distances (`km`), and coordinates.
- **Labels**: Sentence case for `.eyebrow` and section headings (no all-caps wide-tracked labels or UI emojis).

---

## 4. Layout, Spacing & Motion
- **Grid & Widths**: `--max-content-width: 1200px`, 4px spacing scale, card radius `14px` (`--radius-card`), control radius `10px` (`--radius-md`).
- **Responsive Breakpoints**:
  - `<= 1024px`: Split explore/map grids collapse to `1fr`.
  - `<= 900px`: Horizontal `From <-> To` search bars stack to `1fr`.
  - `<= 768px`: Top nav collapses to fixed bottom mobile nav; feature rows & login split cards stack vertically.
  - `<= 640px`: Compact header & hero padding; card grids use `minmax(min(100%, 300px), 1fr)` to prevent overflow on `360px` viewports.
- **Motion**:
  - `Hero3DStage` ([hero-3d-stage.tsx](frontend/src/components/ui/hero-3d-stage.tsx)): Pointer-driven 3D tilt + scroll depth parallax with `requestAnimationFrame` (pauses offscreen).
  - `NearbyWalk` ([nearby-walk-menu.tsx](frontend/src/components/ui/nearby-walk-menu.tsx)): Scroll-triggered corridor illustration with `IntersectionObserver` and 4 theme presets.
  - `[data-reveal]` scroll reveals ([useScrollReveal.ts](frontend/src/lib/useScrollReveal.ts)) using `cubic-bezier(0.16, 1, 0.3, 1)`.
  - All spatial animations respect `@media (prefers-reduced-motion: reduce)`.
