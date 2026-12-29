import { useEffect, type DependencyList, type RefObject } from 'react';

export function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null;
  const doc = el.ownerDocument || document;
  const win = doc.defaultView || window;
  let current = el.parentElement;
  while (current && current !== doc.body && current !== doc.documentElement) {
    const style = win.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      current.scrollHeight > current.clientHeight + 4
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

interface RevealBatchState {
  lastAt: number;
  count: number;
}

const revealBatchMap = new WeakMap<object, RevealBatchState>();

/**
 * Tracks elements revealed in the same scroll/observer burst (within ~160ms)
 * so side-by-side or stacked cards entering simultaneously receive a clean sequential stagger.
 */
export function claimRevealBatchDelay(
  scopeKey: object | null | undefined,
  stepMs = 240,
  maxSteps = 4
): number {
  const key = scopeKey || revealBatchMap;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const prev = revealBatchMap.get(key);
  if (!prev || now - prev.lastAt > 160) {
    revealBatchMap.set(key, { lastAt: now, count: 1 });
    return 0;
  }
  const slot = Math.min(prev.count, maxSteps);
  prev.count += 1;
  prev.lastAt = now;
  return slot * stepMs;
}

/**
 * Applies optional batch stagger + clears the temporary inline delay after completion
 * so hover/focus transitions stay crisp.
 */
export function revealElementWithBatch(
  el: HTMLElement,
  activeClass: string,
  scopeKey: object | null | undefined,
  stepMs = 220,
  maxSteps = 4
): void {
  if (el.classList.contains(activeClass)) return;
  const batchDelay = claimRevealBatchDelay(scopeKey, stepMs, maxSteps);
  if (batchDelay > 0 && !el.dataset.emStaggerApplied) {
    el.dataset.emStaggerApplied = '1';
    const doc = el.ownerDocument || document;
    const win = doc.defaultView || window;
    const computedDelayStr = win.getComputedStyle(el).transitionDelay || '0s';
    const firstDelay = computedDelayStr.split(',')[0]?.trim() || '0s';
    const baseMs = firstDelay.endsWith('ms')
      ? parseFloat(firstDelay) || 0
      : (parseFloat(firstDelay) || 0) * 1000;
    const prevInlineDelay = el.style.transitionDelay;
    el.style.transitionDelay = `${Math.round(baseMs + batchDelay)}ms`;
    win.setTimeout(() => {
      el.style.transitionDelay = prevInlineDelay;
    }, Math.round(baseMs + batchDelay + 1700));
  }
  el.classList.add(activeClass);
}

const DEFAULT_SELECTOR = '[data-em-reveal]';

export function useElementRevealObserver(
  containerRef: RefObject<HTMLElement | null>,
  deps: DependencyList = [],
  options?: {
    selector?: string;
    activeClass?: string;
    triggerRatio?: number;
    batchStepMs?: number;
  }
): void {
  const selector = options?.selector || DEFAULT_SELECTOR;
  const activeClass = options?.activeClass || 'em-in';
  const triggerRatio = options?.triggerRatio ?? 0.78;
  const batchStepMs = options?.batchStepMs ?? 200;

  useEffect(() => {
    const rootEl = containerRef.current;
    if (!rootEl) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      rootEl.querySelectorAll<HTMLElement>(selector).forEach((node) => {
        node.classList.add(activeClass);
      });
      return;
    }

    const doc = rootEl.ownerDocument || document;
    const win = doc.defaultView || window;
    const scrollRoot = findScrollParent(rootEl);
    const batchScope: object = scrollRoot || rootEl;

    const checkVisible = () => {
      const nodes = Array.from(rootEl.querySelectorAll<HTMLElement>(selector));
      if (nodes.length === 0) return true;

      let triggerLine = win.innerHeight * triggerRatio;
      let nearBottom =
        win.scrollY + win.innerHeight >= doc.documentElement.scrollHeight - 40;

      if (scrollRoot) {
        const rootRect = scrollRoot.getBoundingClientRect();
        triggerLine = rootRect.top + rootRect.height * triggerRatio;
        nearBottom =
          scrollRoot.scrollTop + scrollRoot.clientHeight >= scrollRoot.scrollHeight - 40;
      }

      const pendingToReveal: Array<{ node: HTMLElement; top: number; left: number }> = [];
      let allDone = true;
      for (const node of nodes) {
        if (node.classList.contains(activeClass)) continue;
        const rect = node.getBoundingClientRect();
        if (rect.height === 0 && rect.width === 0) {
          allDone = false;
          continue;
        }
        if (rect.top <= triggerLine || nearBottom) {
          pendingToReveal.push({ node, top: rect.top, left: rect.left });
        } else {
          allDone = false;
        }
      }

      if (pendingToReveal.length > 0) {
        pendingToReveal.sort((a, b) => Math.abs(a.top - b.top) > 12 ? a.top - b.top : a.left - b.left);
        for (const item of pendingToReveal) {
          revealElementWithBatch(item.node, activeClass, batchScope, batchStepMs, 4);
        }
      }
      return allDone;
    };

    const observer = new (win.IntersectionObserver || IntersectionObserver)(
      (entries) => {
        const hit = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => ({
            node: entry.target as HTMLElement,
            top: entry.boundingClientRect.top,
            left: entry.boundingClientRect.left,
          }))
          .sort((a, b) => (Math.abs(a.top - b.top) > 12 ? a.top - b.top : a.left - b.left));

        for (const item of hit) {
          revealElementWithBatch(item.node, activeClass, batchScope, batchStepMs, 4);
          observer.unobserve(item.node);
        }
      },
      {
        root: scrollRoot,
        rootMargin: '0px 0px -15% 0px',
        threshold: 0.08,
      }
    );

    const observePending = () => {
      const nodes = rootEl.querySelectorAll<HTMLElement>(selector);
      nodes.forEach((node) => {
        if (!node.classList.contains(activeClass)) {
          observer.observe(node);
        }
      });
    };

    observePending();
    checkVisible();

    const scrollTarget: HTMLElement | Window = scrollRoot || win;
    const onScroll = () => {
      checkVisible();
    };
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    win.addEventListener('resize', onScroll, { passive: true });

    const mutationObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            observePending();
            checkVisible();
          })
        : null;

    if (mutationObserver) {
      mutationObserver.observe(rootEl, { childList: true, subtree: true });
    }

    const t1 = window.setTimeout(checkVisible, 90);
    const t2 = window.setTimeout(checkVisible, 360);
    const t3 = window.setTimeout(checkVisible, 850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      observer.disconnect();
      mutationObserver?.disconnect();
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selector, activeClass, triggerRatio, batchStepMs, ...deps]);
}
