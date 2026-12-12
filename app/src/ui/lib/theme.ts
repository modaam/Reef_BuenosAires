/** Colours and fonts for canvas drawing. Mirrors the CSS custom properties in css/tokens.css. */
export const C = {
  paper: '#F2F2F2',
  panel: '#FFFFFF',
  ink: '#141414',
  muted: '#5C5C5C',
  faint: '#757575',
  rule: '#D9D9D9',
  ruleSoft: '#E8E8E8',
  grey: '#B5B5B5',
  blue: '#2F5BFF',
  bluePale: 'rgba(47, 91, 255, 0.08)',
  orange: '#E8590C',
  orangePale: 'rgba(232, 89, 12, 0.08)',
  red: '#D11A2A',
  green: '#2F9E44',
  amber: '#D9A106',
} as const;

export const MONO = '"DM Mono", ui-monospace, Menlo, monospace';
export const SANS = '"Instrument Sans Variable", system-ui, sans-serif';

export const monoFont = (px: number) => `400 ${px}px ${MONO}`;
export const sansFont = (px: number, weight = 450) => `${weight} ${px}px ${SANS}`;
