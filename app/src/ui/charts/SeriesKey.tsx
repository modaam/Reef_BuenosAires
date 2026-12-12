/** Legend for chart series: a short line swatch in each series colour, then its name ("Measured", "Twin"). */
export type SeriesTone = 'ink' | 'twin' | 'alert' | 'stop' | 'grey';

export interface SeriesKeyItem {
  label: string;
  tone: SeriesTone;
  dashed?: boolean;
}

const MEASURED_TWIN: SeriesKeyItem[] = [
  { label: 'Measured', tone: 'ink' },
  { label: 'Twin', tone: 'twin' },
];

export function SeriesKey({ items = MEASURED_TWIN, className }: { items?: SeriesKeyItem[]; className?: string }) {
  return (
    <span className={className ? `skey ${className}` : 'skey'}>
      {items.map((i) => (
        <span key={i.label} className="skey__item">
          <i className={`skey__sw skey__sw--${i.tone}${i.dashed ? ' skey__sw--dashed' : ''}`} aria-hidden="true" />
          {i.label}
        </span>
      ))}
    </span>
  );
}
