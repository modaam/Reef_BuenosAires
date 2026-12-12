/** Colours and fonts for canvas drawing. Mirrors the CSS custom properties in css/tokens.css. */
export const C = {
  paper: '#F7F8FA',
  panel: '#FFFFFF',
  ink: '#171B22',
  muted: '#4B5361',
  faint: '#667080',
  rule: '#E3E6EA',
  ruleSoft: '#ECEEF1',
  grey: '#B8BFC9',
  blue: '#1F78D1',
  bluePale: 'rgba(31, 120, 209, 0.1)',
  orange: '#E5600F',
  orangePale: 'rgba(229, 96, 15, 0.08)',
  red: '#D92D2D',
  green: '#1E9E57',
  amber: '#E09A1A',
} as const;

/** Chart labels use the sans font too (monospace is kept for real codes only). */
export const MONO = '"Geist Variable", system-ui, sans-serif';
export const SANS = '"Geist Variable", system-ui, sans-serif';

export const monoFont = (px: number) => `400 ${px}px ${MONO}`;
export const sansFont = (px: number, weight = 450) => `${weight} ${px}px ${SANS}`;
