/** Loading and error screens. */
import { getRuntimeError } from '../../app/runtime';
import { LAYOUT } from '../../sim/layout';
import { ReefMark } from './Icons';
import { Button, cx } from './Primitives';

export function LoadingScreen({ leaving }: { leaving?: boolean }) {
  return (
    <div className={cx('startup', leaving && 'is-leaving')} role="status" aria-live="polite">
      <div className="startup__center">
        <div className="startup__brand">
          <ReefMark size={30} />
          <span className="startup__word">Reef</span>
        </div>
        <p className="startup__tag">Robots and their physics twins, side by side.</p>
        <div className="startup__bar" aria-hidden="true">
          <span />
        </div>
        <ol className="startup__steps mono">
          <li>Robot models</li>
          <li>Physics</li>
          <li>Twins</li>
          <li>Plant</li>
        </ol>
      </div>
      <div className="startup__foot mono">
        {LAYOUT.name} · {LAYOUT.lines.length} lines · {LAYOUT.cells.length} robots
      </div>
    </div>
  );
}

export function ErrorScreen() {
  const msg = getRuntimeError();
  return (
    <div className="startup startup--error" role="alert">
      <div className="startup__center">
        <div className="startup__brand">
          <ReefMark size={30} />
          <span className="startup__word">Reef</span>
        </div>
        <p className="startup__err-title">The plant could not start.</p>
        <p className="startup__tag">The robots and their twins did not load. Reloading usually fixes it.</p>
        {msg && <pre className="startup__msg mono">{msg}</pre>}
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    </div>
  );
}
