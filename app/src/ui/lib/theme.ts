/** Colours and fonts for canvas drawing. Mirrors the CSS custom properties in css/tokens.css. */
export const C = {
  paper: '#F5F4EF',
  panel: '#FFFFFF',
  ink: '#14140F',
  muted: '#6B6A63',
  faint: '#A3A198',
  rule: '#DEDCD3',
  ruleSoft: '#ECEAE3',
  grey: '#B9B7AE',
  blue: '#2F5BFF',
  bluePale: 'rgba(47, 91, 255, 0.08)',
  orange: '#E8590C',
  orangePale: 'rgba(232, 89, 12, 0.08)',
  green: '#2F9E44',
  amber: '#D9A106',
} as const;

export const MONO = '"DM Mono", ui-monospace, Menlo, monospace';
export const SANS = '"Instrument Sans Variable", system-ui, sans-serif';

export const monoFont = (px: number) => `400 ${px}px ${MONO}`;
export const sansFont = (px: number, weight = 450) => `${weight} ${px}px ${SANS}`;
