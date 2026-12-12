/** Loading and error screens: the Ayna lockup on white, a thin loading bar or the error and a way out. */
import { getRuntimeError } from '../../app/runtime';
import { LAYOUT } from '../../sim/layout';
import { Wordmark } from './Icons';
import { Button, cx } from './Primitives';

export function LoadingScreen({ leaving }: { leaving?: boolean }) {
  return (
    <div className={cx('startup', leaving && 'is-leaving')} role="status" aria-live="polite" aria-label="Loading">
      <div className="startup__center">
        <Wordmark size={22} className="startup__brand" />
        <span className="loadbar startup__bar" aria-hidden="true">
          <span />
        </span>
        <p className="startup__note">Starting {LAYOUT.name}: robots, physics and twins</p>
      </div>
    </div>
  );
}

export function ErrorScreen() {
  const msg = getRuntimeError();
  return (
    <div className="startup startup--error" role="alert">
      <div className="startup__center">
        <Wordmark size={22} className="startup__brand" />
        <div className="startup__err">
          <h1 className="startup__err-title">The plant could not start</h1>
          <p className="startup__err-body">The robots and their twins did not load. Reloading usually fixes it.</p>
        </div>
        {msg && <pre className="startup__msg">{msg}</pre>}
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    </div>
  );
}
