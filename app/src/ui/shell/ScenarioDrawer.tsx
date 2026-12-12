/**
 * Scenario drawer: real-world causes grouped as Machine, Power, Environment, Operation.
 * Each row has a target picker, a toggle and — once running — a severity slider with a live readout.
 */
import { useEffect, useRef, useState } from 'react';
import { getEngine, getOps, useTick } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { ActiveScenario, RobotModelId, RobotSim, ScenarioDef, ScenarioGroup, ScenarioTarget } from '../../sim/contract';
import { LAYOUT } from '../../sim/layout';
import { NB, num } from '../lib/format';
import { useLocal } from '../lib/localStore';
import { fleetRobotId, jointLabel, lineShort, robotById, robotShort, robots, useRevision } from '../lib/sim';
import { GROUP } from '../lib/words';
import { IconClose, IconPlus } from '../components/Icons';
import { Guard } from '../components/Guard';
import { Button, Toggle, cx } from '../components/Primitives';

const GROUPS: ScenarioGroup[] = ['machine', 'power', 'environment', 'operation'];

export function ScenarioDrawer() {
  const open = useUi((s) => s.scenariosOpen);
  const setOpen = useUi((s) => s.setScenariosOpen);
  useRevision();
  const ops = getOps();
  const [confirmReset, setConfirmReset] = useState(false);
  // Keep the rows mounted only while the drawer is (or is sliding) open.
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    setConfirmReset(false);
    const id = window.setTimeout(() => setMounted(false), 300);
    return () => window.clearTimeout(id);
  }, [open]);

  return (
    <aside className={cx('drawer', open && 'is-open')} aria-hidden={!open} aria-label="Scenarios" inert={!open}>
      <header className="drawer__head">
        <div className="drawer__titles">
          <span className="micro">Scenarios</span>
          <h2 className="drawer__title">Switch on a real-world cause</h2>
          <p className="drawer__sub">The physics produces the effects. The diagnosis has to find them.</p>
        </div>
        <button type="button" className="iconbtn" onClick={() => setOpen(false)} aria-label="Close scenarios" title="Close (S)">
          <IconClose />
        </button>
      </header>

      {mounted && <ActiveList confirmReset={confirmReset} setConfirmReset={setConfirmReset} />}

      {mounted && (
        <div className="drawer__body">
          {GROUPS.map((g) => {
            const defs = ops.catalog.filter((d) => d.group === g);
            if (!defs.length) return null;
            return (
              <section key={g} className="sgroup">
                <header className="sgroup__head">
                  <span className="micro">{GROUP[g].label}</span>
                  <span className="sgroup__hint">{GROUP[g].hint}</span>
                </header>
                {defs.map((d) => (
                  <Guard key={d.id} label={d.title}>
                    <ScenarioRow def={d} />
                  </Guard>
                ))}
              </section>
            );
          })}
          {ops.catalog.length === 0 && <p className="drawer__empty">No scenarios are available for this plant.</p>}
        </div>
      )}
    </aside>
  );
}

/* ── Active list (pinned) ──────────────────────────────────────────────────── */

function ActiveList({ confirmReset, setConfirmReset }: { confirmReset: boolean; setConfirmReset: (v: boolean) => void }) {
  useTick(4);
  const ops = getOps();
  const active = ops.active;
  return (
    <div className="sactive">
      <div className="sactive__head">
        <span className="micro">Active · {active.length}</span>
        {!confirmReset ? (
          <Button
            size="s"
            variant="ghost"
            onClick={() => setConfirmReset(true)}
            disabled={active.length === 0 && ops.findings.length === 0 && ops.workOrders.every((w) => w.status === 'done')}
          >
            Reset all
          </Button>
        ) : (
          <span className="sactive__confirm">
            <span>Restore every robot, the supply and the room?</span>
            <Button
              size="s"
              variant="primary"
              onClick={() => {
                ops.resetAll();
                setConfirmReset(false);
              }}
            >
              Reset
            </Button>
            <Button size="s" variant="ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
          </span>
        )}
      </div>
      {active.length === 0 ? (
        <p className="sactive__empty">Nothing running. Every robot works in a healthy plant.</p>
      ) : (
        <ul className="sactive__list">
          {active.map((a) => {
            const def = ops.catalog.find((d) => d.id === a.defId);
            return (
              <li key={a.id} className="sactive__item">
                <span className="live-dot" aria-hidden="true" />
                <span className="sactive__label">{a.label}</span>
                <span className="sactive__val mono">{def ? severityText(def, a.severity) : ''}</span>
                <span className="sactive__lvl" aria-hidden="true">
                  <span style={{ transform: `scaleX(${clamp01(a.level)})` }} />
                </span>
                <button type="button" className="iconbtn iconbtn--s" onClick={() => ops.deactivate(a.id)} aria-label={`Stop ${a.label}`} title="Stop">
                  <IconClose size={12} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ── One scenario ──────────────────────────────────────────────────────────── */

function fits(def: ScenarioDef, model: RobotModelId): boolean {
  return !def.models || def.models.length === 0 || def.models.includes(model);
}

function defaultJoint(def: ScenarioDef, r: RobotSim): number {
  return def.defaultJoint?.[r.model] ?? 1;
}

/** The target a scenario row will use: presenter's pick, else the current selection, else sensible defaults. */
function useRowTarget(def: ScenarioDef): ScenarioTarget {
  const picked = useLocal((s) => s.scenarioTargets[def.id]);
  // The lab puts its copy's id (LAB:A2:test) in the shared selection: target the source robot instead.
  const selRobot = useUi((s) => fleetRobotId(s.robotId));
  const selJoint = useUi((s) => s.joint);
  const selLine = useUi((s) => s.lineId);
  if (def.scope === 'plant') return picked?.lineId ? { lineId: picked.lineId } : {};
  if (def.scope === 'line') {
    if (picked?.lineId) return { lineId: picked.lineId };
    const r = robotById(selRobot);
    return { lineId: r?.lineId ?? selLine ?? LAYOUT.lines[0]?.id };
  }
  let r = robotById(picked?.robotId ?? selRobot);
  if (!r || !fits(def, r.model)) r = robots().find((x) => fits(def, x.model));
  if (!r) return {};
  if (def.scope === 'robot') return { robotId: r.id };
  let joint = picked?.robotId === r.id && picked.joint !== undefined ? picked.joint : undefined;
  if (joint === undefined) joint = !picked && selRobot === r.id && selJoint !== null ? selJoint : defaultJoint(def, r);
  joint = Math.max(0, Math.min(r.spec.joints.length - 1, joint));
  return { robotId: r.id, joint };
}

function ScenarioRow({ def }: { def: ScenarioDef }) {
  useRevision();
  const ops = getOps();
  const instances = ops.active.filter((a) => a.defId === def.id);
  const on = instances.length > 0;
  const target = useRowTarget(def);
  const setPicked = useLocal((s) => s.setScenarioTarget);
  const [adding, setAdding] = useState(false);
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    if (!refused) return;
    const id = window.setTimeout(() => setRefused(false), 3500);
    return () => window.clearTimeout(id);
  }, [refused]);
  const applicable = def.scope === 'plant' || def.scope === 'line' || robots().some((r) => fits(def, r.model));

  const start = (t: ScenarioTarget) => {
    const a = ops.activate(def.id, t, def.adjustable ? def.severityDefault : undefined);
    setRefused(!a);
    if (a) setAdding(false);
    return a;
  };

  return (
    <div className={cx('srow', on && 'is-on', !applicable && 'is-disabled')}>
      <div className="srow__top">
        <div className="srow__text">
          <span className="srow__title">{def.title}</span>
          <span className="srow__summary">{def.summary}</span>
          <span className="srow__meta mono">
            <span>{paceWord(def.develops)}</span>
            {def.progressive && <span>grows by itself</span>}
            <span>{scopeWord(def)}</span>
          </span>
        </div>
        <Toggle
          on={on}
          label={def.title}
          disabled={!applicable}
          onChange={(v) => {
            if (v) start(target);
            else instances.forEach((a) => ops.deactivate(a.id));
          }}
        />
      </div>

      {!on && applicable && <TargetPicker def={def} target={target} onChange={(t) => setPicked(def.id, t)} />}

      {refused && <p className="srow__refused">This cause does not apply to that target.</p>}

      {on && instances.map((a) => <ActiveInstance key={a.id} def={def} a={a} />)}

      {on && (def.scope === 'joint' || def.scope === 'robot' || def.scope === 'line') && (
        <div className="srow__add">
          {!adding ? (
            <button type="button" className="linkbtn" onClick={() => setAdding(true)}>
              <IconPlus size={12} />
              Add on another {def.scope === 'line' ? 'line' : 'robot'}
            </button>
          ) : (
            <div className="srow__adding">
              <TargetPicker def={def} target={target} onChange={(t) => setPicked(def.id, t)} />
              <Button size="s" variant="primary" onClick={() => start(target)}>
                Start
              </Button>
              <Button size="s" variant="ghost" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** "months" → "over months"; words that are not a duration stay as they are ("immediate", "continuous"). */
function paceWord(d: string): string {
  const w = (d ?? '').trim();
  if (!w) return '';
  return /^(immediate|instant|sudden|continuous|constant|on|off|at once|now)/i.test(w) ? w : `over ${w}`;
}

function scopeWord(def: ScenarioDef): string {
  switch (def.scope) {
    case 'joint':
      return 'one joint';
    case 'robot':
      return 'one robot';
    case 'line':
      return 'one line';
    case 'plant':
      return 'whole plant';
  }
}

function TargetPicker({ def, target, onChange }: { def: ScenarioDef; target: ScenarioTarget; onChange: (t: ScenarioTarget) => void }) {
  if (def.scope === 'plant' || def.scope === 'line') {
    return (
      <div className="tpick">
        <span className="tpick__label micro">Target</span>
        <div className="tpick__seg">
          {def.scope === 'plant' && (
            <button type="button" className={cx('tpick__opt', !target.lineId && 'is-on')} onClick={() => onChange({})}>
              Whole plant
            </button>
          )}
          {LAYOUT.lines.map((l) => (
            <button key={l.id} type="button" className={cx('tpick__opt', target.lineId === l.id && 'is-on')} onClick={() => onChange({ lineId: l.id })}>
              {lineShort(l.id)}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const r = robotById(target.robotId);
  return (
    <div className="tpick">
      <span className="tpick__label micro">Target</span>
      <select
        className="select"
        value={target.robotId ?? ''}
        onChange={(e) => {
          const nr = robotById(e.target.value);
          if (!nr) return;
          onChange(
            def.scope === 'joint'
              ? { robotId: nr.id, joint: target.joint !== undefined && nr.model === r?.model ? target.joint : defaultJoint(def, nr) }
              : { robotId: nr.id },
          );
        }}
        aria-label="Robot"
      >
        {robots().map((x) => (
          <option key={x.id} value={x.id} disabled={!fits(def, x.model)}>
            {x.id} · {robotShort(x)}
          </option>
        ))}
      </select>
      {def.scope === 'joint' && r && (
        <select className="select" value={target.joint ?? 0} onChange={(e) => onChange({ robotId: r.id, joint: Number(e.target.value) })} aria-label="Joint">
          {r.spec.joints.map((j) => (
            <option key={j.index} value={j.index}>
              {j.tag} · {j.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function ActiveInstance({ def, a }: { def: ScenarioDef; a: ActiveScenario }) {
  useTick(6);
  const ops = getOps();
  const t = a.target;
  const r = robotById(t.robotId);
  const retarget = (nt: ScenarioTarget) => {
    const sev = a.severity;
    ops.deactivate(a.id);
    ops.activate(def.id, nt, def.adjustable ? sev : undefined);
  };
  const targetText =
    def.scope === 'plant'
      ? t.lineId
        ? lineShort(t.lineId)
        : 'Whole plant'
      : def.scope === 'line'
        ? lineShort(t.lineId ?? '')
        : `${robotShort(r)}${def.scope === 'joint' && t.joint !== undefined ? ` · ${jointLabel(r, t.joint)}` : ''}`;
  return (
    <div className="sinst">
      <div className="sinst__target">
        <span className="micro">On</span>
        <span className="sinst__target-text">{targetText}</span>
        <Retarget def={def} target={t} onChange={retarget} />
      </div>
      {def.adjustable ? (
        <SeveritySlider def={def} a={a} />
      ) : (
        <div className="sinst__readout">
          <span className="micro">Level</span>
          <span className="mono">
            {Math.round(clamp01(a.level) * 100)}
            {NB}%
          </span>
        </div>
      )}
      <div className="sinst__since mono">running for {sinceText(getEngine().clock.simHours - a.startedSimHours)}</div>
    </div>
  );
}

function Retarget({ def, target, onChange }: { def: ScenarioDef; target: ScenarioTarget; onChange: (t: ScenarioTarget) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ScenarioTarget>(target);
  if (!open)
    return (
      <button
        type="button"
        className="linkbtn"
        onClick={() => {
          setDraft(target);
          setOpen(true);
        }}
      >
        Change
      </button>
    );
  return (
    <span className="retarget">
      <TargetPicker def={def} target={draft} onChange={setDraft} />
      <Button
        size="s"
        variant="primary"
        onClick={() => {
          setOpen(false);
          if (JSON.stringify(draft) !== JSON.stringify(target)) onChange(draft);
        }}
      >
        Apply
      </Button>
    </span>
  );
}

function SeveritySlider({ def, a }: { def: ScenarioDef; a: ActiveScenario }) {
  const ops = getOps();
  const min = def.severityMin ?? 0;
  const max = def.severityMax ?? 100;
  const span = max - min || 1;
  const step = span <= 2 ? 0.01 : span <= 20 ? 0.1 : 1;
  const [drag, setDrag] = useState<number | null>(null);
  const dragging = useRef(false);
  const value = drag ?? a.severity;
  const p = clamp01((value - min) / span);
  return (
    <div className="sev">
      <div className="sev__head">
        <span className="micro">{def.severityLabel ?? 'Severity'}</span>
        <span className="sev__val">{severityText(def, value)}</span>
      </div>
      <input
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : min}
        style={{ ['--p' as string]: `${p * 100}%` }}
        onPointerDown={() => {
          dragging.current = true;
        }}
        onPointerUp={() => {
          dragging.current = false;
          setDrag(null);
        }}
        onBlur={() => setDrag(null)}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (dragging.current) setDrag(v);
          ops.setSeverity(a.id, v);
        }}
        aria-label={def.severityLabel ?? 'Severity'}
      />
      <div className="sev__scale mono">
        <span>{severityText(def, min)}</span>
        <span>{severityText(def, max)}</span>
      </div>
    </div>
  );
}

function severityText(def: ScenarioDef, v: number): string {
  const span = (def.severityMax ?? 100) - (def.severityMin ?? 0);
  const dp = span <= 2 ? 2 : span <= 20 ? 1 : 0;
  const unit = def.severityUnit ?? '';
  return `${num(v, dp)}${unit ? NB + unit : ''}`;
}

function sinceText(h: number): string {
  if (!Number.isFinite(h) || h < 0) return '–';
  if (h < 1 / 60) return 'a moment';
  if (h < 1) return `${Math.round(h * 60)}${NB}min`;
  if (h < 48) return `${num(h, h < 10 ? 1 : 0)}${NB}h`;
  return `${num(h / 24, 1)}${NB}days`;
}

const clamp01 = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);
