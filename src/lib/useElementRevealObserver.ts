import { useEffect, type DependencyList, type RefObject } from 'react';

export function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let current = el?.parentElement || null;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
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

const DEFAULT_SELECTOR = '[data-em-reveal]';

export function useElementRevealObserver(
  containerRef: RefObject<HTMLElement | null>,
  deps: DependencyList = [],
  options?: {
    selector?: string;
    activeClass?: string;
    triggerRatio?: number;
  }
): void {
  const selector = options?.selector || DEFAULT_SELECTOR;
  const activeClass = options?.activeClass || 'em-in';
  const triggerRatio = options?.triggerRatio ?? 0.86;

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

    const scrollRoot = findScrollParent(rootEl);

    const checkVisible = () => {
      const nodes = Array.from(rootEl.querySelectorAll<HTMLElement>(selector));
      if (nodes.length === 0) return true;

      let triggerLine = window.innerHeight * triggerRatio;
      let nearBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 48;

      if (scrollRoot) {
        const rootRect = scrollRoot.getBoundingClientRect();
        triggerLine = rootRect.top + rootRect.height * triggerRatio;
        nearBottom =
          scrollRoot.scrollTop + scrollRoot.clientHeight >= scrollRoot.scrollHeight - 48;
      }

      let allDone = true;
      for (const node of nodes) {
        if (node.classList.contains(activeClass)) continue;
        const rect = node.getBoundingClientRect();
        if (rect.height === 0 && rect.width === 0) {
          allDone = false;
          continue;
        }
        if (rect.top <= triggerLine || nearBottom) {
          node.classList.add(activeClass);
        } else {
          allDone = false;
        }
      }
      return allDone;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            target.classList.add(activeClass);
            observer.unobserve(target);
          }
        }
      },
      {
        root: scrollRoot,
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.04,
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

    const scrollTarget: HTMLElement | Window = scrollRoot || window;
    const onScroll = () => {
      checkVisible();
    };
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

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
  }, [selector, activeClass, triggerRatio, ...deps]);
}
