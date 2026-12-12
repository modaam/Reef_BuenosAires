/** Ask AI side panel: the conversation, links to what an answer mentions, and suggested questions. */
import { useEffect, useRef, useState } from 'react';
import { useUi } from '../../app/uiStore';
import { goJoint, goMaintenance, goRobot, goToFinding } from '../lib/nav';
import { findingById, robotById, robotShort, useRevision } from '../lib/sim';
import { IconChevron, IconClose } from '../components/Icons';
import { cx } from '../components/Primitives';
import { buildAskContext } from './context';
import { suggestQuestions, type AskLink } from './provider';
import { useAsk } from './store';

function follow(link: AskLink) {
  const t = link.target;
  if (t.type === 'robot') return goRobot(t.robotId, 'summary');
  if (t.type === 'joint') return goJoint(t.robotId, t.joint);
  if (t.type === 'procedure') return goMaintenance(t.findingId);
  const f = findingById(t.findingId);
  if (f) goToFinding(f);
}

/** The input used by the panel and by the Overview's Ask AI card. */
export function AskInput({ onAsk, autoFocus, placeholder = 'Ask about your robots…' }: { onAsk: (q: string) => void; autoFocus?: boolean; placeholder?: string }) {
  const [q, setQ] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  return (
    <form
      className="askinput"
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.trim()) return;
        onAsk(q);
        setQ('');
      }}
    >
      <input ref={ref} className="askinput__field" type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label="Ask a question" />
      <button type="submit" className="askinput__go" aria-label="Ask" disabled={!q.trim()}>
        <IconChevron size={14} />
      </button>
    </form>
  );
}

export function AskChips({ questions, onAsk }: { questions: string[]; onAsk: (q: string) => void }) {
  return (
    <div className="askchips">
      {questions.map((q) => (
        <button key={q} type="button" className="askchip" onClick={() => onAsk(q)}>
          {q}
        </button>
      ))}
    </div>
  );
}

export function AskDrawer() {
  useRevision();
  const open = useAsk((s) => s.open);
  const turns = useAsk((s) => s.turns);
  const focusId = useAsk((s) => s.focusRobotId);
  const submit = useAsk((s) => s.submit);
  const close = useAsk((s) => s.close);
  const scenarios = useUi((s) => s.scenariosOpen);
  const body = useRef<HTMLDivElement>(null);
  // One side panel at a time: opening Scenarios puts this one away.
  useEffect(() => {
    if (scenarios && useAsk.getState().open) close();
  }, [scenarios, close]);
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight });
  }, [turns]);
  const robot = focusId ? robotById(focusId) : undefined;
  const last = turns[turns.length - 1];
  const suggestions = !open ? [] : last?.answer ? last.answer.suggestions : turns.length === 0 ? suggestQuestions(buildAskContext(focusId)) : [];
  return (
    <aside className={cx('drawer askdrawer', open && 'is-open')} aria-label="Ask AI" aria-hidden={!open} inert={!open}>
      <header className="drawer__head">
        <div className="drawer__titles">
          <h2 className="drawer__title">
            Ask AI <span className="askdrawer__demo">demo</span>
          </h2>
          <p className="drawer__sub">{robot ? `About ${robotShort(robot)}, from its live data.` : 'Answers come from the live plant data.'}</p>
        </div>
        <button type="button" className="iconbtn iconbtn--s" onClick={close} aria-label="Close">
          <IconClose size={12} />
        </button>
      </header>
      <div className="drawer__body askdrawer__body" ref={body}>
        {turns.map((t) => (
          <div key={t.id} className="askturn">
            <p className="askturn__q">{t.question}</p>
            {t.answer ? (
              <div className={cx('askturn__a', !t.answer.intent && 'askturn__a--unknown')}>
                {t.answer.text.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {t.answer.links.length > 0 && (
                  <div className="askturn__links">
                    {t.answer.links.map((l) => (
                      <button key={l.label} type="button" className="asklink" onClick={() => follow(l)}>
                        {l.label}
                        <IconChevron size={11} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="askturn__a askturn__a--wait">{t.failed ? 'The answer could not be loaded. Please ask again.' : 'Looking at the plant…'}</p>
            )}
          </div>
        ))}
        {suggestions.length > 0 && (
          <div className="askdrawer__suggest">
            <span className="micro">{turns.length ? 'Ask next' : 'Try asking'}</span>
            <AskChips questions={suggestions} onAsk={(q) => void submit(q)} />
          </div>
        )}
      </div>
      <footer className="askdrawer__foot">
        <AskInput onAsk={(q) => void submit(q)} autoFocus={open} placeholder={robot ? `Ask about ${robotShort(robot)}…` : undefined} />
      </footer>
    </aside>
  );
}
