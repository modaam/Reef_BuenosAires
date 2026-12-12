/**
 * Side drawer over the right side of the panel, under the top bar. Slides in on the drawer curve (320 ms) and out
 * faster (200 ms); with reduced motion it fades. Opened from a keyboard shortcut it appears at once.
 */
import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { IconClose } from '../components/Icons';
import { cx } from '../components/Primitives';
import { viaKeyboard } from './keyboard';

const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

type Custom = { instant: boolean; reduce: boolean };

const VARIANTS: Variants = {
  open: { x: 0, opacity: 1, transition: { duration: 0.32, ease: EASE_DRAWER } },
  closed: (c: Custom) => ({
    x: c.reduce ? 0 : '104%',
    opacity: c.reduce ? 0 : 1,
    transition: { duration: c.instant ? 0 : 0.2, ease: EASE_DRAWER },
  }),
};

export function Drawer({
  open,
  label,
  title,
  sub,
  onClose,
  closeHint,
  className,
  children,
}: {
  open: boolean;
  label: string;
  title: ReactNode;
  sub?: ReactNode;
  onClose: () => void;
  /** Tooltip of the close button, e.g. "Close (Esc)". */
  closeHint: string;
  className?: string;
  children: ReactNode;
}) {
  const reduce = !!useReducedMotion();
  const custom: Custom = { instant: viaKeyboard(), reduce };
  return (
    <AnimatePresence custom={custom}>
      {open && (
        <motion.aside
          key="drawer"
          className={cx('drawer', className)}
          aria-label={label}
          variants={VARIANTS}
          custom={custom}
          initial={custom.instant ? false : 'closed'}
          animate="open"
          exit="closed"
        >
          <header className="drawer__head">
            <div className="drawer__titles">
              <h2 className="drawer__title">{title}</h2>
              {sub && <p className="drawer__sub">{sub}</p>}
            </div>
            <button type="button" className="iconbtn iconbtn--s drawer__close" onClick={onClose} aria-label={`Close ${label}`} title={closeHint}>
              <IconClose size={14} />
            </button>
          </header>
          {children}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
