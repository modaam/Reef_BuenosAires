/** Colours and fonts for canvas drawing. Mirrors the CSS custom properties in css/tokens.css. */
export const C = {
  paper: '#F4F8FC',
  panel: '#FFFFFF',
  ink: '#1B2A41',
  muted: '#5B6B82',
  faint: '#6F7E94',
  rule: '#D5E0EC',
  ruleSoft: '#E6EDF5',
  grey: '#B3C0D1',
  blue: '#1F78D1',
  bluePale: 'rgba(31, 120, 209, 0.1)',
  orange: '#E8590C',
  orangePale: 'rgba(232, 89, 12, 0.08)',
  red: '#E5484D',
  green: '#2FA36B',
  amber: '#E8A23A',
} as const;

/** Chart labels use the sans font too (monospace is kept for real codes only). */
export const MONO = '"Instrument Sans Variable", system-ui, sans-serif';
export const SANS = '"Instrument Sans Variable", system-ui, sans-serif';

export const monoFont = (px: number) => `400 ${px}px ${MONO}`;
export const sansFont = (px: number, weight = 450) => `${weight} ${px}px ${SANS}`;
