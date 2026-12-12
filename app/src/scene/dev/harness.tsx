/**
 * Dev harness for the 3D module (not part of the app), on the real engine:
 *   http://127.0.0.1:5181/src/scene/dev/harness.html?layout=wide&robot=A2
 * layout = wide | square | compact | grid | small | combo | ghost | switch
 * robot, ghost, sel=A2, joint, comp, mode=solid|twin|heat, explode=0|1, orbit=0|1, lab=1 (open a lab
 * on `robot` and stage its test copy over its baseline), scenario=defId:robot:joint:severity,
 * damage=A2:2:gearbox:0.85, cool=A4:2:0.15, ts=1800 (sim seconds per real second)
 * window.__harness: { page(n) } switches the "switch" layout's page (stress test).
 */
import '@fontsource-variable/instrument-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import { StrictMode, useEffect, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { getEngine, getOps, startRuntime, useRuntimeStatus } from '../../app/runtime';
import { useUi, type ViewMode } from '../../app/uiStore';
import type { ComponentKind } from '../../sim/contract';
import { RobotStage, RobotThumb, preloadScene } from '../index';

const P = new URLSearchParams(location.search);
const LAYOUT = P.get('layout') ?? 'wide';
let ROBOT = P.get('robot') ?? 'A2';
let GHOST = P.get('ghost');
const IDS = ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4'];

preloadScene();
void startRuntime().then(() => {
  const ui = useUi.getState();
  if (P.get('orbit') === '0') ui.setAutoOrbit(false);
  setTimeout(() => {
    const sc = P.get('scenario');
    if (sc) for (const one of sc.split(';')) {
      const [def, robotId, joint, sev] = one.split(':');
      getOps().activate(def, { robotId, joint: Number(joint) }, Number(sev));
    }
    // physics levers for deterministic proof shots: damage=A2:2:gearbox:0.85  cool=A4:2:0.15  ts=1800
    const eng = getEngine();
    for (const one of (P.get('damage') ?? '').split(';').filter(Boolean)) {
      const [id, j, kind, d] = one.split(':');
      eng.getRobot(id)?.setDamage(Number(j), kind as ComponentKind, Number(d));
    }
    for (const one of (P.get('cool') ?? '').split(';').filter(Boolean)) {
      const [id, j, f] = one.split(':');
      eng.getRobot(id)?.setCooling(Number(j), Number(f));
    }
    if (P.get('ts')) eng.setTimeScale(Number(P.get('ts')));
    const sel = P.get('sel');
    if (sel) {
      const joint = P.get('joint');
      const comp = P.get('comp') as ComponentKind | null;
      if (comp && joint !== null) ui.selectComponent(sel, Number(joint), comp);
      else if (joint !== null) ui.selectJoint(sel, Number(joint));
      else ui.selectRobot(sel);
      if (P.get('explode') === '1') ui.setExploded(true);
    }
    const mode = P.get('mode') as ViewMode | null;
    if (mode) ui.setViewMode(mode);
  }, 400);
});

const card: CSSProperties = { background: '#fff', border: '1px solid #DEDCD3', borderRadius: 4, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 };
const mono: CSSProperties = { fontFamily: "'DM Mono', monospace", fontSize: 11, color: '#6B6A63' };

function Chrome({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div style={{ display: 'flex', height: '100%' }}>
      <div style={{ width: 200, borderRight: '1px solid #DEDCD3', background: '#fff', padding: 16 }}>
        <div style={{ fontWeight: 600, fontSize: 15 }}>Reef</div>
        <div style={{ ...mono, marginTop: 4 }}>Plant 1</div>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{ height: 52, borderBottom: '1px solid #DEDCD3', background: '#fff', display: 'flex', alignItems: 'center', padding: '0 20px', fontSize: 15 }}>{title}</div>
        <div style={{ flex: 1, padding: 20, minHeight: 0, overflow: 'auto' }}>{children}</div>
      </div>
    </div>
  );
}

function Grid({ w, h }: { w: number; h: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, ${w + 22}px)`, gap: 14 }}>
      {IDS.map((id) => (
        <div key={id} style={card}>
          <div style={{ width: w, height: h, borderRadius: 3, overflow: 'hidden' }}>
            <RobotThumb robotId={id} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <b>{id}</b>
            <span style={mono}>{id.startsWith('A') ? 'IRB 6700' : 'UR10e'}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function Lab() {
  const status = useRuntimeStatus();
  const [ids, setIds] = useState<[string, string] | null>(null);
  useEffect(() => {
    if (status !== 'ready') return;
    const eng = getEngine();
    if (typeof eng.openLab === 'function') {
      const lab = eng.openLab(ROBOT);
      // make the test copy visibly different: heavier payload, low supply
      lab.test.setPayload((lab.test.state.payloadActualKg ?? 0) + (ROBOT.startsWith('A') ? 120 : 6));
      setIds([lab.test.id, lab.baseline.id]);
    } else setIds([ROBOT, GHOST ?? (ROBOT.startsWith('A') ? 'A4' : 'B3')]);
  }, [status]);
  if (!ids) return null;
  return <RobotStage robotId={ids[0]} ghostRobotId={ids[1]} />;
}

function App() {
  const [page, setPage] = useState(0);
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__harness = { page: (n: number) => setPage(n) };
  }, []);
  if (LAYOUT === 'wide')
    return (
      <Chrome title={`Robot ${ROBOT} · 3D twin`}>
        <div style={{ display: 'flex', gap: 16, height: '100%' }}>
          <div style={{ flex: 1, border: '1px solid #DEDCD3', borderRadius: 4, overflow: 'hidden' }}>
            <RobotStage robotId={ROBOT} ghostRobotId={GHOST} />
          </div>
          <div style={{ ...card, width: 280 }}>
            <div style={mono}>INSPECTOR</div>
          </div>
        </div>
      </Chrome>
    );
  if (LAYOUT === 'square')
    return (
      <Chrome title={`Robot ${ROBOT} · Summary`}>
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ width: 560, height: 560, border: '1px solid #DEDCD3', borderRadius: 4, overflow: 'hidden' }}>
            <RobotStage robotId={ROBOT} />
          </div>
          <div style={{ ...card, flex: 1, height: 560 }}>
            <div style={mono}>PER-JOINT HEALTH</div>
          </div>
        </div>
      </Chrome>
    );
  if (LAYOUT === 'compact')
    return (
      <Chrome title="Compact">
        <div style={{ display: 'flex', gap: 16 }}>
          {[ROBOT, ROBOT.startsWith('A') ? 'B2' : 'A3'].map((id) => (
            <div key={id} style={{ width: 360, height: 240, border: '1px solid #DEDCD3', borderRadius: 4, overflow: 'hidden' }}>
              <RobotStage robotId={id} compact interactive={false} />
            </div>
          ))}
        </div>
      </Chrome>
    );
  if (LAYOUT === 'grid')
    return (
      <Chrome title="Fleet">
        <Grid w={280} h={160} />
      </Chrome>
    );
  if (LAYOUT === 'small')
    return (
      <Chrome title="Overview">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 420 }}>
          {IDS.map((id) => (
            <div key={id} style={{ ...card, flexDirection: 'row', alignItems: 'center', padding: 8 }}>
              <div style={{ width: 96, height: 72, borderRadius: 3, overflow: 'hidden', flex: 'none' }}>
                <RobotThumb robotId={id} />
              </div>
              <b style={{ fontSize: 13 }}>{id}</b>
              <span style={mono}>{id.startsWith('A') ? 'ABB IRB 6700' : 'UR10e'}</span>
            </div>
          ))}
        </div>
      </Chrome>
    );
  if (LAYOUT === 'combo')
    return (
      <Chrome title="Test Lab">
        <div style={{ display: 'flex', gap: 16, height: '100%' }}>
          <div style={{ width: 210, display: 'flex', flexDirection: 'column', gap: 8, overflow: 'auto' }}>
            {IDS.map((id) => (
              <div key={id} style={{ ...card, padding: 6 }}>
                <div style={{ width: 196, height: 96, borderRadius: 3, overflow: 'hidden' }}>
                  <RobotThumb robotId={id} />
                </div>
                <span style={{ fontSize: 12 }}>{id}</span>
              </div>
            ))}
          </div>
          <div style={{ flex: 1, border: '1px solid #DEDCD3', borderRadius: 4, overflow: 'hidden' }}>
            <Lab />
          </div>
        </div>
      </Chrome>
    );
  if (LAYOUT === 'ghost')
    return (
      <Chrome title={`Test Lab · ${ROBOT}`}>
        <div style={{ height: '100%', border: '1px solid #DEDCD3', borderRadius: 4, overflow: 'hidden' }}>
          <Lab />
        </div>
      </Chrome>
    );
  // switch: alternate pages with stages and thumbs (mount / unmount stress test)
  return (
    <Chrome title={`Page ${page}`}>
      {page % 3 === 0 && <Grid w={240} h={140} />}
      {page % 3 === 1 && (
        <div style={{ height: 520, border: '1px solid #DEDCD3', borderRadius: 4, overflow: 'hidden' }}>
          <RobotStage robotId={IDS[page % 8]} />
        </div>
      )}
      {page % 3 === 2 && (
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ width: 400, height: 300 }}>
            <RobotStage robotId={IDS[(page + 3) % 8]} compact />
          </div>
          <div style={{ width: 160, height: 100 }}>
            <RobotThumb robotId={IDS[(page + 1) % 8]} />
          </div>
        </div>
      )}
    </Chrome>
  );
}

void ROBOT;
void GHOST;
// hot reloads of shared modules re-run this file: keep one root
const w = window as unknown as { __harnessRoot?: ReturnType<typeof createRoot> };
w.__harnessRoot ??= createRoot(document.getElementById('root')!);
w.__harnessRoot.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
