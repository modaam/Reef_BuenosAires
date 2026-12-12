/**
 * Left column: presets and every variable of the test copy, grouped. Each row subscribes to its own
 * value, so dragging one slider re-renders that row only; lever writes happen once per frame.
 */
import type { ReactNode } from 'react';
import { useUi } from '../../../app/uiStore';
import type { ComponentKind } from '../../../sim/contract';
import { NB, num } from '../../lib/format';
import { IconReset } from '../../components/Icons';
import { Button, Seg, Toggle, cx } from '../../components/Primitives';
import { resetController } from './actions';
import { useLab, useStoreVersion, useVal } from './context';
import { hottestJoint } from './session';
import { JOINT_WEAR, K, PRESETS, ROBOT_WEAR, type ChoiceDef, type RangeDef, type SwitchDef, type Val } from './settings';

export function Variables() {
  const ctx = useLab();
  const abb = ctx.m.abb;
  return (
    <div className="lab-vars">
      <Presets />
      <div className="lab-vars__body">
        <Group title="Load and duty" keys={[K.payload, K.payloadKnown, K.speed, K.pause]}>
          <RangeRow k={K.payload} />
          <PayloadSetting />
          <RangeRow k={K.speed} />
          <RangeRow k={K.pause} />
        </Group>
        <Group title="Power" keys={[K.supply, K.unbalance, K.phaseLoss, K.powerOn]}>
          <RangeRow k={K.supply} />
          {abb && <RangeRow k={K.unbalance} />}
          {abb && <SwitchRow k={K.phaseLoss} />}
          <ChoiceRow k={K.powerOn} />
        </Group>
        <Group title="Environment" keys={[K.ambient, K.dust, K.floorVib]}>
          <RangeRow k={K.ambient} />
          <RangeRow k={K.dust} />
          <RangeRow k={K.floorVib} />
        </Group>
        <Condition />
        <Events />
      </div>
    </div>
  );
}

/* ── Presets ───────────────────────────────────────────────────────────────── */

function Presets() {
  const ctx = useLab();
  const active = ctx.view((s) => s.preset);
  const setActive = (id: string | null) => ctx.view.setState({ preset: id });
  useStoreVersion();
  const changed = ctx.store.changedKeys().length;
  const act = PRESETS.find((p) => p.id === active);
  return (
    <section className="lab-presets">
      <header className="lab-presets__head">
        <span className="micro">Presets</span>
        <Button
          size="s"
          variant="secondary"
          icon={<IconReset size={13} />}
          disabled={changed === 0 && ctx.test.state.mode === ctx.base.state.mode && !active}
          onClick={() => ctx.resetAll()}
          title="Put the test copy back to the baseline"
        >
          Reset all
        </Button>
      </header>
      <div className="lab-presets__grid">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={cx('lab-preset', active === p.id && 'is-on')}
            title={p.hint(ctx.m)}
            onClick={() => {
              // Every preset starts from a fresh copy of the baseline, so it is a clean A/B test.
              ctx.resetAll();
              const r = p.build(ctx.m, ctx.store, hottestJoint(ctx.base));
              setActive(p.id);
              ctx.view.setState(r.joint !== undefined ? { joint: r.joint, focus: false } : { focus: false });
              useUi.getState().setViewMode(r.view ?? 'solid');
              ctx.ramp.start(r.targets, 900);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      <p className="lab-presets__note">
        {act ? (
          <>
            <span className="lab-presets__on">{act.label}</span> · {act.hint(ctx.m)}
          </>
        ) : changed ? (
          `${changed} variable${changed > 1 ? 's' : ''} changed from the baseline`
        ) : (
          'Same as the baseline. Drag a variable or pick a preset.'
        )}
      </p>
    </section>
  );
}

/* ── Group ─────────────────────────────────────────────────────────────────── */

function Group({ title, keys, children, right }: { title: string; keys?: string[]; children: ReactNode; right?: ReactNode }) {
  const ctx = useLab();
  useStoreVersion();
  const n = keys ? keys.filter((k) => ctx.store.isChanged(k)).length : 0;
  return (
    <section className="lab-group">
      <header className="lab-group__head">
        <span className="micro">{title}</span>
        {n > 0 && <span className="lab-group__count mono">{n} changed</span>}
        {right}
      </header>
      {children}
    </section>
  );
}

/* ── Rows ──────────────────────────────────────────────────────────────────── */

const pctOf = (d: RangeDef, v: number) => Math.max(0, Math.min(1, (v - d.min) / (d.max - d.min || 1)));
/** Position of the thumb centre for a fraction (the 14 px thumb travels inside the track). */
const at = (p: number) => `calc(7px + (100% - 14px) * ${p.toFixed(4)})`;

function fmtVal(d: RangeDef, v: number): string {
  return num(v, d.dp);
}

/**
 * A slider for one key — or, with `keys`, for several joints at once (the first one is shown and
 * dragging writes them all).
 */
function RangeRow({ k, keys, label }: { k: string; keys?: string[]; label?: string }) {
  const ctx = useLab();
  const d = ctx.m.defs.get(k) as RangeDef | undefined;
  const raw = useVal(k);
  if (!d || d.kind !== 'range') return null;
  const v = typeof raw === 'number' ? raw : d.min;
  const nomRaw = ctx.store.nominal(k);
  const nom = typeof nomRaw === 'number' ? nomRaw : v;
  const changed = Math.abs(v - nom) > d.step * 0.25;
  const p = pctOf(d, v);
  const pn = pctOf(d, nom);
  const lo = Math.min(p, pn);
  const hi = Math.max(p, pn);
  const all = keys ?? [k];
  const write = (x: number) => {
    for (const key of all) {
      ctx.ramp.release(key);
      ctx.store.set(key, x);
    }
  };
  const diff = v - nom;
  return (
    <div className={cx('lab-var', changed && 'is-changed')}>
      <div className="lab-var__head">
        <span className="lab-var__label">{label ?? d.label}</span>
        {changed && (
          <span className="lab-var__diff mono">
            {diff > 0 ? '+' : '−'}
            {num(Math.abs(diff), d.dp)}
          </span>
        )}
        <span className="lab-var__val">
          {fmtVal(d, v)}
          <span className="lab-var__unit">{d.unit}</span>
        </span>
        <button
          type="button"
          className={cx('lab-var__reset', changed && 'is-on')}
          onClick={() => {
            for (const key of all) {
              ctx.ramp.release(key);
              const nv = ctx.store.nominal(key);
              if (nv !== undefined) ctx.store.set(key, nv);
            }
          }}
          tabIndex={changed ? 0 : -1}
          aria-label={`Back to ${fmtVal(d, nom)} ${d.unit}`}
          title={`Back to the baseline: ${fmtVal(d, nom)}${NB}${d.unit}`}
        >
          <IconReset size={12} />
        </button>
      </div>
      <div className="lab-var__track">
        <input
          type="range"
          className="lab-range"
          min={d.min}
          max={d.max}
          step={d.step}
          value={v}
          aria-label={label ?? d.label}
          aria-valuetext={`${fmtVal(d, v)} ${d.unit}`}
          style={{ ['--a' as string]: at(lo), ['--b' as string]: at(hi) }}
          onChange={(e) => write(Number(e.target.value))}
        />
        <span className="lab-var__nom" style={{ left: at(pn) }} title={`Baseline ${fmtVal(d, nom)} ${d.unit}`} />
      </div>
      <div className="lab-var__scale mono">
        <span>
          {num(d.min, d.dp === 2 ? 0 : d.dp > 0 && Math.abs(d.min) < 10 ? 0 : 0)}
          {NB}
          {d.unit}
        </span>
        <span className="lab-var__base">baseline {fmtVal(d, nom)}</span>
        <span>
          {num(d.max, 0)}
          {NB}
          {d.unit}
        </span>
      </div>
      <p className="lab-var__hint">{d.hint}</p>
    </div>
  );
}

function ChoiceRow({ k, keys, labels }: { k: string; keys?: string[]; labels?: Record<string, string> }) {
  const ctx = useLab();
  const d = ctx.m.defs.get(k) as ChoiceDef | undefined;
  const v = useVal(k);
  if (!d || d.kind !== 'choice') return null;
  const changed = ctx.store.isChanged(k);
  const all = keys ?? [k];
  return (
    <div className={cx('lab-var lab-var--choice', changed && 'is-changed')}>
      <div className="lab-var__head">
        <span className="lab-var__label">{d.label}</span>
      </div>
      <div className="lab-var__seg">
        <Seg<string>
          size="s"
          label={d.label}
          value={String(v)}
          onChange={(x) => {
            const opt = d.options.find((o) => String(o.value) === x);
            if (!opt) return;
            for (const key of all) ctx.store.set(key, opt.value as Val);
          }}
          options={d.options.map((o) => ({ value: String(o.value), label: labels?.[String(o.value)] ?? o.label }))}
        />
      </div>
      <p className="lab-var__hint">{d.hint}</p>
    </div>
  );
}

function SwitchRow({ k }: { k: string }) {
  const ctx = useLab();
  const d = ctx.m.defs.get(k) as SwitchDef | undefined;
  const v = useVal(k);
  if (!d || d.kind !== 'switch') return null;
  const on = v === true;
  return (
    <div className={cx('lab-var lab-var--choice', on && d.onIsFault && 'is-fault')}>
      <div className="lab-var__head">
        <span className="lab-var__label">{d.label}</span>
        <span className={cx('lab-var__state mono', on && d.onIsFault && 't-alert')}>{on ? 'Yes' : 'No'}</span>
        <Toggle on={on} label={d.label} onChange={(x) => ctx.store.set(k, x)} />
      </div>
      <p className="lab-var__hint">{d.hint}</p>
    </div>
  );
}

function PayloadSetting() {
  const ctx = useLab();
  const kg = ctx.m.configuredKg;
  return (
    <ChoiceRow
      k={K.payloadKnown}
      labels={{ true: 'Follows the load', false: `Stays at ${num(kg, ctx.m.abb ? 0 : 1)}${NB}kg` }}
    />
  );
}

/* ── Condition (per joint) ─────────────────────────────────────────────────── */

function Condition() {
  const ctx = useLab();
  const joint = ctx.view((s) => s.joint);
  const spec = ctx.m.spec;
  const robotKeys = [K.cabCooling, ...ROBOT_WEAR.map((r) => K.wear(r.joint, r.c))];
  const allKeys = (f: (j: number) => string) => spec.joints.map((_, j) => f(j));
  return (
    <Group title="Condition" keys={[...robotKeys, ...spec.joints.flatMap((_, j) => jointKeys(j))]}>
      <JointPicker />
      {joint >= 0 ? (
        <JointRows j={joint} />
      ) : (
        <>
          <RangeRow k={K.cooling(0)} keys={allKeys(K.cooling)} />
          <RangeRow k={K.lube(0)} keys={allKeys(K.lube)} />
          {JOINT_WEAR.map((c) => (
            <RangeRow key={c} k={K.wear(0, c)} keys={allKeys((j) => K.wear(j, c))} />
          ))}
          <ChoiceRow k={K.brake(0)} keys={allKeys(K.brake)} />
          <RangeRow k={K.calib(0)} keys={allKeys(K.calib)} />
        </>
      )}
      <div className="lab-subhead micro">Whole robot</div>
      <RangeRow k={K.cabCooling} />
      {ROBOT_WEAR.map((r) => (ctx.m.defs.has(K.wear(r.joint, r.c)) ? <RangeRow key={r.c} k={K.wear(r.joint, r.c)} /> : null))}
    </Group>
  );
}

const jointKeys = (j: number) => [K.cooling(j), K.lube(j), K.brake(j), K.calib(j), ...JOINT_WEAR.map((c) => K.wear(j, c))];

/** J1…J6 + All. Marks the joints whose condition differs from the baseline. */
function JointPicker() {
  const ctx = useLab();
  const joint = ctx.view((s) => s.joint);
  useStoreVersion();
  const spec = ctx.m.spec;
  const changedOn = (j: number) => jointKeys(j).some((k) => ctx.store.isChanged(k));
  const js = joint >= 0 ? spec.joints[joint] : null;
  return (
    <div className="lab-joints">
      <Seg<number>
        size="s"
        label="Joint"
        value={joint}
        onChange={(j) => ctx.view.setState({ joint: j, focus: j >= 0 })}
        options={[
          ...spec.joints.map((j) => ({
            value: j.index,
            label: <span className={cx('mono', changedOn(j.index) && 'lab-joints__mark')}>{j.tag}</span>,
            title: j.label,
          })),
          { value: -1, label: <span className="mono">All</span>, title: 'Change every joint at once' },
        ]}
      />
      {js && <span className="lab-joints__name">{js.label}</span>}
    </div>
  );
}

function JointRows({ j }: { j: number }) {
  const ctx = useLab();
  const comps = ctx.m.spec.joints[j].components;
  return (
    <>
      <RangeRow k={K.cooling(j)} />
      <RangeRow k={K.lube(j)} />
      {JOINT_WEAR.filter((c: ComponentKind) => comps.includes(c)).map((c) => (
        <RangeRow key={c} k={K.wear(j, c)} />
      ))}
      <ChoiceRow k={K.brake(j)} />
      <RangeRow k={K.calib(j)} />
    </>
  );
}

/* ── Events ────────────────────────────────────────────────────────────────── */

const IMPULSE = { ur10e: [20, 60, 150], irb6700: [60, 150, 600] } as const;

function Events() {
  const ctx = useLab();
  const joint = ctx.view((s) => s.joint);
  const impulse = ctx.view((s) => s.impulse);
  const imp = IMPULSE[ctx.m.model];
  const js = joint >= 0 ? ctx.m.spec.joints[joint] : null;
  const seized = ctx.view((s) => s.seized);
  return (
    <Group title="Events">
      <div className="lab-event">
        <div className="lab-var__head">
          <span className="lab-var__label">Collision</span>
          <Seg<number>
            size="s"
            label="Impulse"
            value={impulse}
            onChange={(v) => ctx.view.setState({ impulse: v as 0 | 1 | 2 })}
            options={imp.map((n, i) => ({ value: i, label: <span className="mono">{`${n}${NB}N·s`}</span>, title: ['Light knock', 'Hard hit', 'Crash'][i] }))}
          />
        </div>
        <div className="lab-event__row">
          <p className="lab-var__hint">A blow on the tool. The controller should detect it and stop.</p>
          <Button size="s" variant="secondary" onClick={() => ctx.session?.test.triggerCollision(imp[impulse])}>
            Hit
          </Button>
        </div>
      </div>
      <div className="lab-event">
        <div className="lab-event__row">
          <div>
            <span className="lab-var__label">Seize a joint</span>
            <p className="lab-var__hint">{js ? `Locks ${js.label} mechanically. Reset all frees it.` : 'Pick one joint above to seize it.'}</p>
          </div>
          <Button
            size="s"
            variant="secondary"
            disabled={!js || seized.includes(joint)}
            onClick={() => {
              if (!js) return;
              ctx.session?.test.seizeJoint(js.index);
              ctx.view.setState({ seized: [...seized, js.index] });
            }}
          >
            {js ? `Seize ${js.tag}` : 'Seize'}
          </Button>
        </div>
      </div>
      <div className="lab-event">
        <div className="lab-event__row">
          <div>
            <span className="lab-var__label">Reset controller</span>
            <p className="lab-var__hint">Clears a protective stop if its cause is gone, like the button on the pendant.</p>
          </div>
          <Button size="s" variant="secondary" onClick={() => resetController(ctx)}>
            Reset
          </Button>
        </div>
      </div>
    </Group>
  );
}
