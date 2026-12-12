/**
 * DEV ONLY — standalone entry for the Test Lab and Maintenance pages while the app shell is being rebuilt.
 *
 *   http://127.0.0.1:5185/src/ui/pages/lab/dev/index.html#/lab/A2
 *   http://127.0.0.1:5185/src/ui/pages/lab/dev/index.html#/maintenance
 *
 * Starts the real runtime and mounts one page in a frame the size of the shell's page area
 * (left rail + top bar, both inert stand-ins). `?frame=0` mounts the page full-window instead.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '../../../styles.css';
import { startRuntime, useRuntimeStatus } from '../../../../app/runtime';
import { useRoute } from '../../../lib/router';
import { LabPage } from '../LabPage';
import { MaintenancePage } from '../../maintenance/MaintenancePage';

void startRuntime();

const FRAME = new URLSearchParams(window.location.search).get('frame') !== '0';

function DevRoot() {
  const status = useRuntimeStatus();
  const route = useRoute();
  if (status !== 'ready') return <div style={{ padding: 24, fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6B6A63' }}>Starting the physics…</div>;
  const page =
    route.page === 'maintenance' ? (
      <MaintenancePage findingId={route.findingId} workOrderId={route.workOrderId} />
    ) : (
      <LabPage robotId={route.page === 'lab' ? route.robotId : null} />
    );
  if (!FRAME) return <div style={{ position: 'fixed', inset: 0 }}>{page}</div>;
  return (
    <div style={{ position: 'fixed', inset: 0, display: 'grid', gridTemplateColumns: '208px 1fr', gridTemplateRows: '48px 1fr' }}>
      <div style={{ gridRow: '1 / 3', borderRight: '1px solid #DEDCD3', background: '#F5F4EF' }} />
      <div style={{ borderBottom: '1px solid #DEDCD3', background: '#F5F4EF' }} />
      <main style={{ position: 'relative', minWidth: 0, minHeight: 0, overflow: 'hidden' }}>{page}</main>
    </div>
  );
}

// Re-use the root when this entry is re-executed by a hot update.
const w = window as unknown as { __labDevRoot?: ReturnType<typeof createRoot> };
w.__labDevRoot ??= createRoot(document.getElementById('root')!);
w.__labDevRoot.render(
  <StrictMode>
    <DevRoot />
  </StrictMode>,
);
