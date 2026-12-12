/** Minimal line icons, drawn on a 16 px grid with a 1.25 px stroke in currentColor. */
import type { ProcedureStep } from '../../sim/contract';
import markUrl from '../assets/ayna-mark.png';

type P = { size?: number; className?: string };

function Svg({ size = 16, className, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconPlay = (p: P) => (
  <Svg {...p}>
    <path d="M5 3.5v9l7-4.5z" fill="currentColor" stroke="none" />
  </Svg>
);
export const IconPause = (p: P) => (
  <Svg {...p}>
    <path d="M5.5 3.5v9M10.5 3.5v9" strokeWidth={1.6} />
  </Svg>
);
export const IconClose = (p: P) => (
  <Svg {...p}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </Svg>
);
export const IconChevron = (p: P) => (
  <Svg {...p}>
    <path d="M6 3.5L10.5 8 6 12.5" />
  </Svg>
);
export const IconSidebar = (p: P) => (
  <Svg {...p}>
    <rect x="2" y="3" width="12" height="10" rx="1.5" />
    <path d="M6 3v10" />
  </Svg>
);
export const IconChevronDown = (p: P) => (
  <Svg {...p}>
    <path d="M3.5 6L8 10.5 12.5 6" />
  </Svg>
);
export const IconBack = (p: P) => (
  <Svg {...p}>
    <path d="M12.5 8h-9M7 4.5L3.5 8 7 11.5" />
  </Svg>
);
export const IconRecentre = (p: P) => (
  <Svg {...p}>
    <path d="M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3" />
    <circle cx="8" cy="8" r="1.6" />
  </Svg>
);
export const IconExplode = (p: P) => (
  <Svg {...p}>
    <rect x="6" y="6" width="4" height="4" />
    <path d="M2.5 2.5l2.5 2.5M13.5 2.5L11 5M2.5 13.5L5 11M13.5 13.5L11 11" />
  </Svg>
);
export const IconLabels = (p: P) => (
  <Svg {...p}>
    <path d="M2.5 13.5l4-4" />
    <rect x="7" y="3" width="6.5" height="4.5" />
    <circle cx="2.5" cy="13.5" r="0.6" fill="currentColor" />
  </Svg>
);
export const IconOrbit = (p: P) => (
  <Svg {...p}>
    <ellipse cx="8" cy="8" rx="6" ry="2.6" />
    <circle cx="8" cy="8" r="1.4" />
    <path d="M12.6 4.2l1.4 1.4-1.9.4" />
  </Svg>
);
export const IconCheck = (p: P) => (
  <Svg {...p}>
    <path d="M3 8.5l3 3 7-7" />
  </Svg>
);
export const IconPlus = (p: P) => (
  <Svg {...p}>
    <path d="M8 3v10M3 8h10" />
  </Svg>
);
export const IconReset = (p: P) => (
  <Svg {...p}>
    <path d="M3 8a5 5 0 1 0 1.5-3.6" />
    <path d="M3 2.5v2.5h2.5" />
  </Svg>
);
export const IconWrench = (p: P) => (
  <Svg {...p}>
    <path d="M10.2 2.6a3 3 0 0 0-3.6 3.9L2.7 10.4a1.2 1.2 0 0 0 0 1.7l1.2 1.2a1.2 1.2 0 0 0 1.7 0l3.9-3.9a3 3 0 0 0 3.9-3.6l-1.9 1.9-1.8-.3-.3-1.8z" />
  </Svg>
);
export const IconKeys = (p: P) => (
  <Svg {...p}>
    <rect x="1.5" y="4" width="13" height="8" rx="1" />
    <path d="M4 6.5h.01M6.5 6.5h.01M9 6.5h.01M11.5 6.5h.01M5 9.5h6" />
  </Svg>
);
export const IconLayers = (p: P) => (
  <Svg {...p}>
    <path d="M8 2.5l5.5 3L8 8.5l-5.5-3z" />
    <path d="M2.5 8.5L8 11.5l5.5-3" />
    <path d="M2.5 11L8 14l5.5-3" />
  </Svg>
);
export const IconArrowUpRight = (p: P) => (
  <Svg {...p}>
    <path d="M5 11l6-6M6 5h5v5" />
  </Svg>
);

/* ── Navigation ────────────────────────────────────────────────────────────── */

export const IconOverview = (p: P) => (
  <Svg {...p}>
    <rect x="2.5" y="2.5" width="5" height="6" />
    <rect x="9.5" y="2.5" width="4" height="3.5" />
    <rect x="9.5" y="8" width="4" height="5.5" />
    <rect x="2.5" y="10.5" width="5" height="3" />
  </Svg>
);
/** A six-axis arm in three strokes. */
export const IconFleet = (p: P) => (
  <Svg {...p}>
    <path d="M3 13.5h6" />
    <path d="M6 13.5v-3l2.5-4 4 1.5" />
    <circle cx="8.5" cy="6.5" r="1.1" />
    <path d="M12.5 8l1-1.5" />
  </Svg>
);
export const IconLab = (p: P) => (
  <Svg {...p}>
    <path d="M6 2.5h4M6.8 2.5v4.2L3.2 12.6a.9.9 0 0 0 .8 1.4h8a.9.9 0 0 0 .8-1.4L9.2 6.7V2.5" />
    <path d="M4.8 10h6.4" />
  </Svg>
);
export const IconMaintenance = (p: P) => (
  <Svg {...p}>
    <path d="M10.2 2.6a3 3 0 0 0-3.6 3.9L2.7 10.4a1.2 1.2 0 0 0 0 1.7l1.2 1.2a1.2 1.2 0 0 0 1.7 0l3.9-3.9a3 3 0 0 0 3.9-3.6l-1.9 1.9-1.8-.3-.3-1.8z" />
  </Svg>
);
export const IconSettings = (p: P) => (
  <Svg {...p}>
    <path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6" />
    <circle cx="10" cy="4.5" r="1.5" />
    <circle cx="6" cy="11.5" r="1.5" />
  </Svg>
);
export const IconBell = (p: P) => (
  <Svg {...p}>
    <path d="M4 11.5V7.5a4 4 0 0 1 8 0v4l1 1.2H3z" />
    <path d="M6.6 14a1.5 1.5 0 0 0 2.8 0" />
  </Svg>
);
export const IconCards = (p: P) => (
  <Svg {...p}>
    <rect x="2.5" y="2.5" width="4.5" height="4.5" />
    <rect x="9" y="2.5" width="4.5" height="4.5" />
    <rect x="2.5" y="9" width="4.5" height="4.5" />
    <rect x="9" y="9" width="4.5" height="4.5" />
  </Svg>
);
export const IconTable = (p: P) => (
  <Svg {...p}>
    <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
  </Svg>
);
export const IconArrowLeft = (p: P) => (
  <Svg {...p}>
    <path d="M10 3.5L5.5 8 10 12.5" />
  </Svg>
);
export const IconArrowRight = (p: P) => (
  <Svg {...p}>
    <path d="M6 3.5L10.5 8 6 12.5" />
  </Svg>
);
export const IconSort = (p: P) => (
  <Svg {...p}>
    <path d="M5.5 6.5L8 4l2.5 2.5M5.5 9.5L8 12l2.5-2.5" />
  </Svg>
);
/** Breadcrumb separator. */
export const IconSlash = (p: P) => (
  <Svg {...p}>
    <path d="M10 2.5L6 13.5" />
  </Svg>
);
/** Ask AI: a speech bubble. */
export const IconChat = (p: P) => (
  <Svg {...p}>
    <path d="M2.5 4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7l-3 2.5V11.5h.5a2 2 0 0 1-2-2z" />
    <path d="M5.5 6h5M5.5 8.5h3" />
  </Svg>
);
export const IconArrowUp = (p: P) => (
  <Svg {...p}>
    <path d="M8 13V3.5M4 7.5L8 3.5l4 4" />
  </Svg>
);
/** The plant clock in the top bar. */
export const IconClock = (p: P) => (
  <Svg {...p}>
    <circle cx="8" cy="8" r="5.5" />
    <path d="M8 5v3.2l2 1.3" />
  </Svg>
);
export const IconBolt = (p: P) => (
  <Svg {...p}>
    <path d="M9 2L4 9h4l-1 5 5-7H8z" />
  </Svg>
);

/* ── Procedure step kinds ──────────────────────────────────────────────────── */

const STEP: Record<ProcedureStep['kind'], (p: P) => React.ReactElement> = {
  safety: (p) => (
    <Svg {...p}>
      <rect x="3.5" y="7" width="9" height="6.5" rx="0.5" />
      <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" />
      <path d="M8 9.5v1.5" />
    </Svg>
  ),
  access: (p) => (
    <Svg {...p}>
      <rect x="2.5" y="4.5" width="11" height="8" />
      <path d="M2.5 4.5l2-2h7l2 2" />
      <path d="M6 8.5h4" />
    </Svg>
  ),
  replace: (p) => (
    <Svg {...p}>
      <path d="M3 5.5h9l-2.2-2.2M13 10.5H4l2.2 2.2" />
    </Svg>
  ),
  adjust: (p) => (
    <Svg {...p}>
      <path d="M3 4.5h10M3 11.5h10" />
      <circle cx="6" cy="4.5" r="1.4" fill="#fff" />
      <circle cx="10.5" cy="11.5" r="1.4" fill="#fff" />
    </Svg>
  ),
  calibrate: (p) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="5" />
      <path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3" />
      <circle cx="8" cy="8" r="0.7" fill="currentColor" />
    </Svg>
  ),
  verify: (p) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M5.5 8.2l1.8 1.8 3.4-3.6" />
    </Svg>
  ),
  restart: (p) => (
    <Svg {...p}>
      <path d="M12.8 8A4.8 4.8 0 1 1 11 4.2" />
      <path d="M11.5 1.8v2.8H8.7" />
    </Svg>
  ),
};

export function StepIcon({ kind, size = 16 }: { kind: ProcedureStep['kind']; size?: number }) {
  const I = STEP[kind] ?? STEP.verify;
  return <I size={size} />;
}

/**
 * The Ayna mark: the four letters a-y-n-a cut into a 2 x 2 block.
 * The artwork is a PNG used as a mask, so it is painted in currentColor and follows the text colour around it.
 */
export function ReefMark({ size = 18 }: { size?: number }) {
  const mask = `url(${markUrl}) center / contain no-repeat`;
  return <span aria-hidden="true" className="reef-mark" style={{ width: size, height: size, WebkitMask: mask, mask }} />;
}

/** The lockup: mark, then the lowercase wordmark in Geist semibold. `size` is the word's font size. */
export function Wordmark({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <span className={className ? `brand ${className}` : 'brand'} style={{ fontSize: size }}>
      <ReefMark size={Math.round(size * 1.375)} />
      <span className="brand__word">ayna</span>
    </span>
  );
}
