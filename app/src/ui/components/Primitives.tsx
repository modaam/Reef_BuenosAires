/** Design-system building blocks. All styling lives in css/; these only pick classes. */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { FindingStage, RobotMode } from '../../sim/contract';
import { MODE, STAGE, healthTone, type Tone } from '../lib/words';
import { pct } from '../lib/format';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

export function Micro({ children, className, tone }: { children: ReactNode; className?: string; tone?: Tone }) {
  return <span className={cx('micro', tone && `t-${tone}`, className)}>{children}</span>;
}

export function Card({
  label,
  meta,
  children,
  className,
  tone,
  flush,
  id,
}: {
  label?: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: 'alert' | 'warn' | 'twin' | 'ok';
  flush?: boolean;
  id?: string;
}) {
  return (
    <section className={cx('card', tone && `card--${tone}`, flush && 'card--flush', className)} id={id}>
      {(label || meta) && (
        <header className="card__head">
          {label && <span className="micro">{label}</span>}
          {meta && <span className="card__meta">{meta}</span>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Dot({ tone, pulse }: { tone: Tone; pulse?: boolean }) {
  return <span className={cx('dot', `dot--${tone}`, pulse && 'dot--pulse')} aria-hidden="true" />;
}

export function Chip({ tone, children, title, solid }: { tone: Tone; children: ReactNode; title?: string; solid?: boolean }) {
  return (
    <span className={cx('chip', `chip--${tone}`, solid && 'chip--solid')} title={title}>
      <Dot tone={tone} />
      {children}
    </span>
  );
}

/** The robot's machine state, everywhere it is shown: Running, Reduced, Stopped, Fault, Service, Off, Idle. */
export function ModeBadge({ mode, long }: { mode: RobotMode; long?: boolean }) {
  const m = MODE[mode] ?? MODE.idle;
  return <Chip tone={m.tone}>{long ? m.label : m.short}</Chip>;
}

/** A finding's severity, everywhere it is shown: Watch, Degrading, Critical, Failed. */
export function StageBadge({ stage }: { stage: FindingStage }) {
  return <span className={cx('stagetag', `stagetag--${stage}`)}>{STAGE[stage].label}</span>;
}

export function Code({ code, text }: { code: string; text?: string }) {
  return (
    <span className="code" title={text}>
      <span className="code__id">{code}</span>
      {text && <span className="code__text">{text}</span>}
    </span>
  );
}

export function HealthBar({ value, width, thin, tone }: { value: number; width?: number | string; thin?: boolean; tone?: Tone }) {
  const v = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  const t = tone ?? healthTone(value);
  return (
    <span
      className={cx('hbar', thin && 'hbar--thin', `hbar--${t}`)}
      style={width !== undefined ? { width } : undefined}
      role="meter"
      aria-valuenow={Math.round(v * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span className="hbar__fill" style={{ transform: `scaleX(${v})` }} />
    </span>
  );
}

export function HealthValue({ value }: { value: number }) {
  return <span className={cx('hval', `t-${healthTone(value)}`)}>{pct(value)}</span>;
}

/** Six cells, one per joint, coloured by joint health. */
export function JointStrip({
  values,
  active,
  onHover,
  onPick,
}: {
  values: number[];
  active?: number | null;
  onHover?: (j: number | null) => void;
  onPick?: (j: number) => void;
}) {
  return (
    <span className="jstrip" onMouseLeave={onHover ? () => onHover(null) : undefined}>
      {values.map((h, i) => (
        <span
          key={i}
          className={cx('jstrip__cell', `jstrip__cell--${healthTone(h)}`, active === i && 'is-active')}
          title={`J${i + 1} · ${pct(h)}`}
          onMouseEnter={onHover ? () => onHover(i) : undefined}
          onClick={
            onPick
              ? (e) => {
                  e.stopPropagation();
                  onPick(i);
                }
              : undefined
          }
        />
      ))}
    </span>
  );
}

export function Figure({
  label,
  value,
  unit,
  sub,
  tone,
  size = 'm',
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  sub?: ReactNode;
  tone?: Tone;
  size?: 's' | 'm' | 'l';
  className?: string;
}) {
  return (
    <div className={cx('fig', `fig--${size}`, className)}>
      <span className="micro">{label}</span>
      <span className={cx('fig__value', tone && `t-${tone}`)}>
        {value}
        {unit && <span className="fig__unit">{unit}</span>}
      </span>
      {sub && <span className="fig__sub">{sub}</span>}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'quiet' | 'danger';
  size?: 's' | 'm';
  icon?: ReactNode;
};
export function Button({ variant = 'secondary', size = 'm', icon, className, children, ...rest }: BtnProps) {
  return (
    <button type="button" className={cx('btn', `btn--${variant}`, `btn--${size}`, className)} {...rest}>
      {icon}
      {children && <span>{children}</span>}
    </button>
  );
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={cx('switch', on && 'is-on')}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!on);
      }}
    >
      <span className="switch__thumb" />
    </button>
  );
}

export function Seg<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
  size = 'm',
  label,
}: {
  options: { value: T; label: ReactNode; title?: string; disabled?: boolean }[];
  value: T | null;
  onChange: (v: T) => void;
  disabled?: boolean;
  size?: 's' | 'm';
  label?: string;
}) {
  return (
    <div className={cx('seg', `seg--${size}`, disabled && 'is-disabled')} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={cx('seg__opt', value === o.value && 'is-on')}
          title={o.title}
          disabled={disabled || o.disabled}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Label / value row used in spec lists and tables. */
export function KV({ k, v, sub, tone }: { k: ReactNode; v: ReactNode; sub?: ReactNode; tone?: Tone }) {
  return (
    <div className="kv">
      <span className="kv__k">{k}</span>
      <span className={cx('kv__v', tone && `t-${tone}`)}>
        {v}
        {sub && <span className="kv__sub">{sub}</span>}
      </span>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty__title">{title}</span>
      {children && <span className="empty__body">{children}</span>}
    </div>
  );
}
