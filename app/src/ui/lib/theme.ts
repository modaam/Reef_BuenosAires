/** Colours and fonts for canvas drawing. Mirrors the CSS custom properties in css/tokens.css. */
export const C = {
  paper: '#E9EDF2',
  panel: '#FFFFFF',
  ink: '#1F2226',
  muted: '#566070',
  faint: '#6B7482',
  rule: '#D5DBE3',
  ruleSoft: '#E6EAF0',
  grey: '#AEB6C2',
  blue: '#3D5FC4',
  bluePale: 'rgba(61, 95, 196, 0.1)',
  orange: '#E8590C',
  orangePale: 'rgba(232, 89, 12, 0.08)',
  red: '#E5484D',
  green: '#2FA36B',
  amber: '#E8A23A',
} as const;

export const MONO = '"DM Mono", ui-monospace, Menlo, monospace';
export const SANS = '"Instrument Sans Variable", system-ui, sans-serif';

export const monoFont = (px: number) => `400 ${px}px ${MONO}`;
export const sansFont = (px: number, weight = 450) => `${weight} ${px}px ${SANS}`;
