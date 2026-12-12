/** Lab actions that are not components (kept apart so the components hot-reload cleanly). */
import type { StopReason } from '../../../sim/contract';
import { STOP_REASON } from '../../lib/words';
import type { LabContext } from './session';

const CANNOT_RESET: Partial<Record<StopReason, string>> = {
  undervoltage: 'The supply is still too low. Bring the voltage back up first.',
  overvoltage: 'The supply is still too high. Bring the voltage back down first.',
  phase_loss: 'A phase is still missing.',
  power_loss: 'There is no power. Switch the mains back on.',
  ambient_out_of_range: 'The room is still outside the allowed range.',
  motor_overtemperature: 'The winding has to cool below its warning limit first. Lower the load or add a pause.',
  drive_overtemperature: 'The drives have to cool down first.',
  joint_seized: 'The joint is seized. Reset all puts a healthy copy back.',
  payload_mismatch: 'The payload setting still does not match the load.',
  brake_fault: 'The brake no longer holds the arm. Reset all to start again.',
  encoder_fault: 'The encoder has failed. Lower its damage or Reset all.',
  communication_loss: 'The cable has failed. Lower its damage or Reset all.',
  overcurrent: 'The motor has failed. Lower its ageing or Reset all.',
  too_many_stops: 'Too many stops on one joint: the controller wants service. Reset all.',
};

export function resetController(ctx: LabContext): void {
  const t = ctx.session?.test;
  if (!t) return;
  const reason = t.state.stopReason;
  const was = t.state.mode;
  if (was !== 'protective_stop' && was !== 'fault' && was !== 'idle' && was !== 'powered_off') {
    ctx.view.setState({ resetNote: 'Nothing to reset: the controller is running.' });
    return;
  }
  const ok = t.reset();
  ctx.view.setState({
    resetNote: ok
      ? 'Controller reset. The robot ramps back up.'
      : (reason && CANNOT_RESET[reason]) ?? `The cause is still present${reason ? `: ${STOP_REASON[reason].toLowerCase()}` : ''}.`,
  });
}

