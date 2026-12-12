/** Error boundary: one failing panel must never take the whole screen down during a live demo. */
import { Component, type ReactNode } from 'react';

export class Guard extends Component<{ children: ReactNode; label?: string; resetKey?: string }, { failed: boolean; key?: string }> {
  state: { failed: boolean; key?: string } = { failed: false, key: this.props.resetKey };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: { resetKey?: string }, state: { failed: boolean; key?: string }) {
    // A new subject gets a fresh chance.
    if (props.resetKey !== state.key) return { failed: false, key: props.resetKey };
    return null;
  }

  componentDidCatch(err: unknown) {
    console.error(`[reef ui] ${this.props.label ?? 'panel'} failed`, err);
  }

  render() {
    if (this.state.failed)
      return (
        <div className="guard">
          <span className="micro">{this.props.label ?? 'Panel'}</span>
          <span>This view could not be drawn from the current data. Select another item or go back.</span>
        </div>
      );
    return this.props.children;
  }
}
