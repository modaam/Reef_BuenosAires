/**
 * A floating layer anchored to its trigger: menus, the Demo controls, the shortcuts list.
 * Grows from the trigger corner (scale 0.97 + fade, 160 ms in, 120 ms out). Escape and a click outside close it;
 * arrow keys move between its items. Opened from a keyboard shortcut it appears at once.
 */
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { cx } from '../components/Primitives';
import { viaKeyboard } from './keyboard';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

type Custom = { instant: boolean; reduce: boolean };

const VARIANTS: Variants = {
  open: { opacity: 1, scale: 1, transition: { duration: 0.16, ease: EASE_OUT } },
  closed: (c: Custom) => ({
    opacity: 0,
    scale: c.reduce ? 1 : 0.97,
    transition: { duration: c.instant ? 0 : 0.12, ease: EASE_OUT },
  }),
};

const ITEM = '[role="menuitem"]:not(:disabled), .pop__item:not(:disabled)';

export function Popover({
  open,
  onClose,
  anchor,
  origin = 'top right',
  role = 'menu',
  label,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** The trigger: clicks on it are not "outside", and focus returns to it on Escape. */
  anchor: RefObject<HTMLElement | null>;
  origin?: 'top right' | 'top left' | 'bottom left' | 'bottom right';
  role?: 'menu' | 'dialog';
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = !!useReducedMotion();
  const custom: Custom = { instant: viaKeyboard(), reduce };
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    // Take focus so the arrow keys and Tab work inside; the layer itself shows no ring.
    el?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        const inside = !!el && el.contains(document.activeElement);
        close.current();
        if (inside) anchor.current?.focus();
        return;
      }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && el && el.contains(document.activeElement)) {
        const items = Array.from(el.querySelectorAll<HTMLElement>(ITEM));
        if (!items.length) return;
        e.preventDefault();
        e.stopPropagation();
        const i = items.indexOf(document.activeElement as HTMLElement);
        const next = e.key === 'ArrowDown' ? (i + 1) % items.length : i <= 0 ? items.length - 1 : i - 1;
        items[next].focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (el?.contains(t) || anchor.current?.contains(t)) return;
      close.current();
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown, true);
    };
  }, [open, anchor]);

  return (
    <AnimatePresence custom={custom}>
      {open && (
        <motion.div
          key="pop"
          ref={ref}
          className={cx('pop', className)}
          role={role}
          aria-label={label}
          tabIndex={-1}
          style={{ transformOrigin: origin }}
          variants={VARIANTS}
          custom={custom}
          initial={custom.instant ? false : 'closed'}
          animate="open"
          exit="closed"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
