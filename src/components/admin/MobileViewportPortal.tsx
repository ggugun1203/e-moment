import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const IFRAME_SRC_DOC =
  '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8" /></head><body></body></html>';

export interface MobileViewportPortalProps {
  /** Logical mobile viewport width in px (default 390px — true iPhone layout) */
  width?: number;
  /** Logical mobile viewport height in px (default 760px — sets 100vh for hero covers) */
  height?: number;
  /** Optional className applied to the outer iframe element */
  className?: string;
  /** Optional inline style applied to the outer iframe element */
  style?: React.CSSProperties;
  /** ClassName applied to the portal root div inside the iframe body */
  rootClassName?: string;
  /** Optional inline style applied to the portal root div inside the iframe body */
  rootStyle?: React.CSSProperties;
  /** When true, applies overflow-y auto and hides scrollbars for interactive/auto scrolling */
  scrollable?: boolean;
  /** Accessible iframe title */
  title?: string;
  /** Ref forwarded to the portal root element inside the iframe (for domToPng capture) */
  rootRef?: React.MutableRefObject<HTMLDivElement | null>;
  /** Ref forwarded to the iframe's scrolling container (for Showcase auto-scroll) */
  scrollElRef?: React.MutableRefObject<HTMLElement | null>;
  /** Fires whenever iframe styles & fonts are synced and ready */
  onReadyChange?: (ready: boolean) => void;
  children: React.ReactNode;
}

/**
 * Renders children inside a same-origin iframe locked to a mobile CSS viewport (default 390px).
 * This guarantees Tailwind responsive breakpoints (sm:/md:/lg:/xl:) behave identically to a
 * real smartphone instead of triggering desktop multi-column layouts inside a narrow container.
 */
export const MobileViewportPortal: React.FC<MobileViewportPortalProps> = ({
  width = 390,
  height = 760,
  className = '',
  style,
  rootClassName = '',
  rootStyle,
  scrollable = false,
  title = 'Preview Mobile Undangan',
  rootRef,
  scrollElRef,
  onReadyChange,
  children,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [mountNode, setMountNode] = useState<HTMLDivElement | null>(null);
  const [stylesReady, setStylesReady] = useState(false);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let disposed = false;

    const setupIframe = async () => {
      const doc = iframe.contentDocument;
      if (!doc || !doc.head || !doc.body || disposed) return;

      // Clear previous synced tags only if re-initializing
      doc.head.querySelectorAll('[data-em-synced="true"]').forEach((el) => el.remove());

      const baseStyle = doc.createElement('style');
      baseStyle.setAttribute('data-em-synced', 'true');
      baseStyle.textContent = `
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          width: 100%;
          height: ${scrollable ? '100%' : 'auto'};
          min-height: 100%;
          background: #ffffff;
          -webkit-font-smoothing: antialiased;
          overflow-x: clip;
          ${scrollable ? 'overflow-y: hidden;' : ''}
        }
        html {
          font-size: 16px;
        }
        #em-mobile-portal-root {
          width: 100%;
          box-sizing: border-box;
          ${
            scrollable
              ? 'height: 100%; overflow-y: auto; overflow-x: hidden; scrollbar-width: none; -ms-overflow-style: none;'
              : ''
          }
        }
        ${scrollable ? '#em-mobile-portal-root::-webkit-scrollbar { display: none; }' : ''}
      `;
      doc.head.appendChild(baseStyle);

      // Copy <style> tags (e.g. Vite dev Tailwind v4 styles)
      const parentStyles = Array.from(document.head.querySelectorAll('style'));
      parentStyles.forEach((styleEl) => {
        const clone = doc.createElement('style');
        clone.setAttribute('data-em-synced', 'true');
        if (styleEl.media) clone.media = styleEl.media;
        clone.textContent = styleEl.textContent;
        doc.head.appendChild(clone);
      });

      // Copy <link rel="stylesheet"> tags (prod CSS bundle + Google Fonts) and wait for load
      const parentLinks = Array.from(
        document.head.querySelectorAll('link[rel="stylesheet"]')
      ) as HTMLLinkElement[];

      const linkPromises = parentLinks.map(
        (linkEl) =>
          new Promise<void>((resolve) => {
            const href = linkEl.getAttribute('href');
            if (!href) {
              resolve();
              return;
            }
            const clone = doc.createElement('link');
            clone.setAttribute('data-em-synced', 'true');
            clone.rel = 'stylesheet';
            clone.href = linkEl.href; // resolved absolute URL
            if (linkEl.media) clone.media = linkEl.media;
            if (/fonts\.googleapis\.com/i.test(linkEl.href) || linkEl.crossOrigin) {
              clone.crossOrigin = 'anonymous';
            }
            const timer = window.setTimeout(resolve, 2600);
            clone.onload = () => {
              window.clearTimeout(timer);
              resolve();
            };
            clone.onerror = () => {
              window.clearTimeout(timer);
              resolve();
            };
            doc.head.appendChild(clone);
          })
      );

      let container = doc.getElementById('em-mobile-portal-root') as HTMLDivElement | null;
      if (!container) {
        container = doc.createElement('div');
        container.id = 'em-mobile-portal-root';
        doc.body.appendChild(container);
      }

      setMountNode(container);
      if (rootRef) rootRef.current = container;
      if (scrollElRef) {
        scrollElRef.current = scrollable
          ? container
          : ((doc.scrollingElement || doc.documentElement) as HTMLElement);
      }

      await Promise.all(linkPromises);
      if (doc.fonts?.ready) {
        await Promise.race([
          doc.fonts.ready,
          new Promise<void>((r) => window.setTimeout(r, 2200)),
        ]);
      }

      if (!disposed) {
        setStylesReady(true);
        onReadyChange?.(true);
      }
    };

    const handleLoad = () => {
      void setupIframe();
    };

    iframe.addEventListener('load', handleLoad);
    if (iframe.contentDocument?.readyState === 'complete' && iframe.contentDocument.body) {
      void setupIframe();
    }

    return () => {
      disposed = true;
      iframe.removeEventListener('load', handleLoad);
      if (rootRef) rootRef.current = null;
      if (scrollElRef) scrollElRef.current = null;
      onReadyChange?.(false);
    };
    // Intentionally initialize once per mount (scrollable changes handled via style effect below)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep container class/style in sync after mount
  useEffect(() => {
    if (!mountNode) return;
    mountNode.className = rootClassName;
    if (rootStyle) {
      Object.assign(mountNode.style, rootStyle);
    }
    if (rootRef) rootRef.current = mountNode;
  }, [mountNode, rootClassName, rootStyle, rootRef]);

  return (
    <>
      <iframe
        ref={iframeRef}
        srcDoc={IFRAME_SRC_DOC}
        title={title}
        className={className}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          border: '0',
          display: 'block',
          backgroundColor: '#FFFFFF',
          ...style,
        }}
        data-styles-ready={stylesReady ? 'true' : 'false'}
      />
      {mountNode && createPortal(children, mountNode)}
    </>
  );
};
