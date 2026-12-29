import React, { useEffect, useRef, useState } from 'react';
import { claimRevealBatchDelay, findScrollParent } from '../../lib/useElementRevealObserver';

interface ScrollRevealItemProps {
  /** Base class applied always (e.g. "reveal-item reveal-child-left" or "c-anim c-anim-left") */
  baseClass?: string;
  /** Class appended once THIS individual element enters the viewport */
  visibleClass?: string;
  className?: string;
  style?: React.CSSProperties;
  /** Viewport height ratio from top where reveal triggers (0.78 keeps lower cards off until scrolled in) */
  triggerRatio?: number;
  /** Explicit stagger delay added cleanly relative to base reveal */
  delayMs?: number;
  /** Extra automatic delay when multiple cards trigger in the exact same frame (side-by-side desktop grids) */
  batchStepMs?: number;
  as?: 'div' | 'article';
  children: React.ReactNode;
}

/**
 * Independent per-card viewport scroll reveal primitive.
 * Ensures stacked cards (Mempelai Pria vs Wanita, Akad vs Resepsi, Love Story, Gallery tiles)
 * animate when each individual card enters the viewport, while side-by-side desktop cards
 * automatically stagger sequentially instead of firing simultaneously.
 */
export const ScrollRevealItem: React.FC<ScrollRevealItemProps> = ({
  baseClass = 'reveal-item',
  visibleClass = 'reveal-item-visible',
  className = '',
  style,
  triggerRatio = 0.78,
  delayMs = 0,
  batchStepMs = 300,
  as = 'div',
  children,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [computedDelay, setComputedDelay] = useState<number>(delayMs);

  useEffect(() => {
    setVisible(false);
    setComputedDelay(delayMs);

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const doc = el.ownerDocument || document;
    const win = doc.defaultView || window;
    if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const scrollRoot = findScrollParent(el);
    const scopeKey: object = scrollRoot || doc.body;
    let triggered = false;

    const triggerNow = () => {
      if (triggered) return;
      triggered = true;
      const batchDelay = batchStepMs > 0 ? claimRevealBatchDelay(scopeKey, batchStepMs, 4) : 0;
      if (batchDelay > 0) {
        setComputedDelay(delayMs + batchDelay);
      }
      setVisible(true);
    };

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return false;
      if (scrollRoot) {
        const rootRect = scrollRoot.getBoundingClientRect();
        const triggerLine = rootRect.top + rootRect.height * triggerRatio;
        const nearBottom =
          scrollRoot.scrollTop + scrollRoot.clientHeight >= scrollRoot.scrollHeight - 40;
        if (rect.top <= triggerLine || nearBottom) {
          triggerNow();
          return true;
        }
      } else {
        const triggerLine = win.innerHeight * triggerRatio;
        const nearBottom =
          win.scrollY + win.innerHeight >= doc.documentElement.scrollHeight - 40;
        if (rect.top <= triggerLine || nearBottom) {
          triggerNow();
          return true;
        }
      }
      return false;
    };

    const observer = new (win.IntersectionObserver || IntersectionObserver)(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggerNow();
            observer.disconnect();
            break;
          }
        }
      },
      {
        root: scrollRoot,
        rootMargin: '0px 0px -15% 0px',
        threshold: 0.08,
      }
    );
    observer.observe(el);

    const scrollTarget: HTMLElement | Window = scrollRoot || win;
    const onScroll = () => {
      if (checkPosition()) {
        observer.disconnect();
        scrollTarget.removeEventListener('scroll', onScroll);
      }
    };
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    win.addEventListener('resize', onScroll, { passive: true });

    const initTimer = win.setTimeout(() => {
      if (checkPosition()) {
        observer.disconnect();
        scrollTarget.removeEventListener('scroll', onScroll);
      }
    }, 100);

    return () => {
      observer.disconnect();
      scrollTarget.removeEventListener('scroll', onScroll);
      win.removeEventListener('resize', onScroll);
      win.clearTimeout(initTimer);
    };
  }, [delayMs, batchStepMs, triggerRatio]);

  const Tag = as;
  const mergedStyle: React.CSSProperties = {
    ...(computedDelay > 0 ? { transitionDelay: `${computedDelay}ms` } : {}),
    ...style,
  };

  return (
    <Tag
      ref={ref}
      className={`${baseClass} ${visible ? visibleClass : ''} ${className}`.trim()}
      style={mergedStyle}
    >
      {children}
    </Tag>
  );
};
