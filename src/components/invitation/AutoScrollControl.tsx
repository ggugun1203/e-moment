import React, { useEffect, useRef, useState } from 'react';
import { ChevronsDown, Pause } from 'lucide-react';

interface AutoScrollControlProps {
  active: boolean;
  isPreview?: boolean;
  isDark?: boolean;
  accentColor?: string;
}

type ScrollTarget = HTMLElement | Window;

function findScrollContainer(startEl: HTMLElement | null): ScrollTarget {
  let node: HTMLElement | null = startEl?.parentElement || null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const isScrollableStyle =
      overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay';
    if (isScrollableStyle && node.scrollHeight > node.clientHeight + 24) {
      return node;
    }
    node = node.parentElement;
  }
  return window;
}

function getScrollTop(target: ScrollTarget): number {
  if (target === window) {
    return window.scrollY || document.documentElement.scrollTop || 0;
  }
  return (target as HTMLElement).scrollTop;
}

function getMaxScroll(target: ScrollTarget): number {
  if (target === window) {
    const el = document.scrollingElement || document.documentElement;
    return Math.max(0, el.scrollHeight - window.innerHeight);
  }
  const el = target as HTMLElement;
  return Math.max(0, el.scrollHeight - el.clientHeight);
}

function setScrollTop(target: ScrollTarget, value: number) {
  if (target === window) {
    window.scrollTo({ top: value, behavior: 'auto' });
  } else {
    (target as HTMLElement).scrollTop = value;
  }
}

export const AutoScrollControl: React.FC<AutoScrollControlProps> = ({
  active,
  isPreview = false,
  isDark = false,
  accentColor = '#B8894A',
}) => {
  const [scrolling, setScrolling] = useState(false);
  const [speed, setSpeed] = useState<'slow' | 'normal'>('slow');
  const controlRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const carryRef = useRef<number>(0);

  useEffect(() => {
    if (!active) {
      setScrolling(false);
    }
  }, [active]);

  useEffect(() => {
    if (!active || !scrolling) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const target = findScrollContainer(controlRef.current);
    const pxPerSec = speed === 'slow' ? 36 : 64;
    let lastTs = performance.now();
    carryRef.current = getScrollTop(target);

    const stopOnUserInput = (e?: Event) => {
      if (e && controlRef.current && e.target instanceof Node && controlRef.current.contains(e.target)) {
        return;
      }
      if (e instanceof KeyboardEvent) {
        const navKeys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '];
        if (!navKeys.includes(e.key)) return;
      }
      setScrolling(false);
    };

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - lastTs));
      lastTs = now;
      const maxScroll = getMaxScroll(target);
      if (maxScroll <= 2) {
        setScrolling(false);
        return;
      }

      carryRef.current += (pxPerSec * dt) / 1000;
      if (carryRef.current >= maxScroll) {
        setScrollTop(target, maxScroll);
        setScrolling(false);
        return;
      }

      setScrollTop(target, carryRef.current);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    const eventTarget: EventTarget = target === window ? window : target;
    eventTarget.addEventListener('wheel', stopOnUserInput, { passive: true });
    eventTarget.addEventListener('touchstart', stopOnUserInput, { passive: true });
    window.addEventListener('keydown', stopOnUserInput, { passive: true });

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      eventTarget.removeEventListener('wheel', stopOnUserInput);
      eventTarget.removeEventListener('touchstart', stopOnUserInput);
      window.removeEventListener('keydown', stopOnUserInput);
    };
  }, [active, scrolling, speed]);

  if (!active) return null;

  const surface = isDark ? 'rgba(22, 22, 24, 0.9)' : 'rgba(255, 253, 249, 0.94)';
  const border = isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(30, 27, 24, 0.16)';
  const text = isDark ? '#F5F2EC' : '#1E1B18';

  const inner = (
    <div
      ref={controlRef}
      className="pointer-events-auto flex items-center gap-1 select-none"
    >
      {scrolling && (
        <button
          type="button"
          onClick={() => setSpeed((prev) => (prev === 'slow' ? 'normal' : 'slow'))}
          aria-label={speed === 'slow' ? 'Ubah kecepatan ke normal' : 'Ubah kecepatan ke pelan'}
          className="h-9 px-2.5 rounded-full border text-[10px] font-semibold tracking-wider uppercase shadow-md transition-colors cursor-pointer"
          style={{ backgroundColor: surface, borderColor: border, color: text }}
        >
          {speed === 'slow' ? '1x' : '2x'}
        </button>
      )}
      <button
        type="button"
        onClick={() => setScrolling((prev) => !prev)}
        aria-label={scrolling ? 'Hentikan autoscroll' : 'Mulai autoscroll halus'}
        className="h-9 px-3 rounded-full border shadow-md inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide transition-colors cursor-pointer"
        style={{
          backgroundColor: scrolling ? accentColor : surface,
          borderColor: scrolling ? accentColor : border,
          color: scrolling ? '#FFFFFF' : text,
        }}
      >
        {scrolling ? (
          <>
            <Pause className="w-3.5 h-3.5" />
            <span>Jeda</span>
          </>
        ) : (
          <>
            <ChevronsDown className="w-3.5 h-3.5" style={{ color: accentColor }} />
            <span>Auto</span>
          </>
        )}
      </button>
    </div>
  );

  if (isPreview) {
    return (
      <div className="sticky bottom-16 z-30 h-0 overflow-visible flex justify-end items-end pr-3 pointer-events-none">
        {inner}
      </div>
    );
  }

  return (
    <div className="fixed bottom-20 right-4 z-30 pointer-events-none">
      {inner}
    </div>
  );
};
