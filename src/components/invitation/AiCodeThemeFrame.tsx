import React, { useEffect, useMemo, useRef } from 'react';
import { InvitationDoc, WishDoc } from '../../types';
import { resolveCouplePortraits } from '../../lib/couplePortraits';

interface AiCodeThemeFrameProps {
  invitation: InvitationDoc;
  htmlTemplate: string;
  guestName?: string;
  mode?: 'preview' | 'public';
  wishes: WishDoc[];
  isOpened: boolean;
  onOpenInvitation: () => void;
  audioPlaying: boolean;
  onToggleAudio: () => void;
  onRenderFallback?: (reason: string) => void;
  onSubmitRsvp?: (payload: {
    guestName: string;
    phone: string;
    status: 'attending' | 'not_attending' | 'pending';
    attendeesCount: number;
    session: string;
    message: string;
  }) => Promise<void>;
  onSubmitWish?: (payload: {
    authorName: string;
    relation: string;
    message: string;
    attendanceBadge: 'attending' | 'not_attending' | 'pending';
  }) => Promise<void>;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, 'https://e-moment.web.id');
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

function formatDateId(raw?: string): string {
  if (!raw) return 'Sabtu, 18 Oktober 2025';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function buildBridgeScript(token: string, initialOpened: boolean): string {
  const safeToken = JSON.stringify(token);
  const startOpenLiteral = initialOpened ? 'true' : 'false';
  return `<style>
  .em-toast {
    position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%);
    background: rgba(24,20,16,0.92); color: #fff; font-size: 12px;
    padding: 9px 16px; border-radius: 999px; z-index: 9999;
    font-family: system-ui, sans-serif; box-shadow: 0 8px 24px rgba(0,0,0,0.22);
    opacity: 0; pointer-events: none; transition: opacity 0.25s ease;
  }
  .em-toast.show { opacity: 1; }
  /* Never allow cover/invitation to stay invisible due to broken entrance keyframes */
  section#cover, #cover, main#invitation, #invitation {
    visibility: visible !important;
  }
</style>
<script>
(function(){
  var TOKEN = ${safeToken};
  var isOpened = ${startOpenLiteral};

  function post(type, payload){
    try {
      window.parent.postMessage({ source: 'emoment-ai-theme', token: TOKEN, type: type, payload: payload || {} }, '*');
    } catch (_e) {}
  }

  // Swallow stray runtime errors from AI-generated inline scripts so the page never freezes
  window.addEventListener('error', function(ev){
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
  });
  window.addEventListener('unhandledrejection', function(ev){
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
  });

  function findCoverAndMain(){
    var cover = document.getElementById('cover') || document.querySelector('section.cover, .cover-section, [data-emoment-cover]');
    var inv = document.getElementById('invitation') || document.querySelector('main');
    return { cover: cover, inv: inv };
  }

  function syncStage(){
    var pair = findCoverAndMain();
    var cover = pair.cover;
    var inv = pair.inv;
    // DOM-aware safety: if either landmark is missing or nested, show everything so screen is NEVER blank!
    if (!cover || !inv || cover === inv || inv.contains(cover) || cover.contains(inv)) {
      if (cover) {
        cover.style.display = '';
        cover.style.opacity = '1';
      }
      if (inv) {
        inv.style.display = '';
        inv.style.opacity = '1';
      }
      return;
    }
    if (isOpened) {
      cover.style.display = 'none';
      inv.style.display = '';
      inv.style.opacity = '1';
    } else {
      cover.style.display = '';
      cover.style.opacity = '1';
      inv.style.display = 'none';
    }
  }

  syncStage();

  // Safety check after DOM settles: report empty screen to parent so fallback renderer can take over
  function checkContentVisible(){
    syncStage();
    try {
      var textLen = (document.body && document.body.innerText ? document.body.innerText : '').replace(/\\s+/g, '').length;
      if (textLen < 12) {
        post('render-empty', { reason: 'empty-dom' });
        return;
      }
      var pair = findCoverAndMain();
      var activeEl = isOpened ? (pair.inv || document.body) : (pair.cover || document.body);
      if (activeEl) {
        var rect = activeEl.getBoundingClientRect();
        if (rect.height < 40 && pair.cover && pair.inv && !pair.inv.contains(pair.cover) && !pair.cover.contains(pair.inv)) {
          pair.cover.style.display = '';
          pair.inv.style.display = '';
        }
        var cs = window.getComputedStyle(activeEl);
        if (cs && cs.opacity === '0') {
          activeEl.style.opacity = '1';
        }
      }
    } catch (_e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(checkContentVisible, 180); });
  } else {
    setTimeout(checkContentVisible, 180);
  }

  function toast(msg){
    var el = document.getElementById('em-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'em-toast';
      el.className = 'em-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__emToastT);
    window.__emToastT = setTimeout(function(){ el.classList.remove('show'); }, 2400);
  }

  document.addEventListener('click', function(ev){
    var target = ev.target;
    var btn = target && target.closest ? target.closest('[data-emoment-action], [data-copy], button') : null;
    if (!btn) return;
    var copyVal = btn.getAttribute('data-copy');
    if (copyVal) {
      ev.preventDefault();
      post('copy', { text: copyVal });
      toast('Nomor rekening disalin');
      return;
    }
    var act = btn.getAttribute('data-emoment-action');
    var btnText = (btn.textContent || '').trim().toLowerCase();
    if (act === 'open' || (!act && btnText.indexOf('buka undangan') !== -1)) {
      ev.preventDefault();
      isOpened = true;
      syncStage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      post('open', {});
    } else if (act === 'toggle-audio') {
      ev.preventDefault();
      post('toggle-audio', {});
    }
  });

  document.addEventListener('submit', function(ev){
    var form = ev.target;
    if (!form || !form.getAttribute) return;
    var kind = form.getAttribute('data-emoment-form');
    if (!kind) return;
    ev.preventDefault();
    var fd = new FormData(form);
    if (kind === 'rsvp') {
      post('rsvp', {
        guestName: String(fd.get('guestName') || ''),
        phone: String(fd.get('phone') || ''),
        status: String(fd.get('status') || 'attending'),
        attendeesCount: Number(fd.get('attendeesCount') || 1) || 1,
        session: 'Akad & Resepsi',
        message: String(fd.get('message') || '')
      });
      toast('Konfirmasi kehadiran terkirim');
      var m = form.querySelector('textarea[name="message"]');
      if (m) m.value = '';
    } else if (kind === 'wish') {
      post('wish', {
        authorName: String(fd.get('authorName') || ''),
        relation: String(fd.get('relation') || 'Tamu'),
        message: String(fd.get('message') || ''),
        attendanceBadge: 'attending'
      });
      toast('Ucapan & doa terkirim');
      var wm = form.querySelector('textarea[name="message"]');
      if (wm) wm.value = '';
    }
  });

  // Live countdown ticker
  var cdEl = document.querySelector('[data-countdown-target]') || document.querySelector('.countdown');
  if (cdEl) {
    var rawTarget = cdEl.getAttribute('data-countdown-target') || '';
    var targetMs = new Date(rawTarget).getTime();
    if (!isNaN(targetMs)) {
      function tick(){
        var diff = Math.max(0, targetMs - Date.now());
        var d = Math.floor(diff / 86400000);
        var h = Math.floor((diff % 86400000) / 3600000);
        var m = Math.floor((diff % 3600000) / 60000);
        var s = Math.floor((diff % 60000) / 1000);
        var pad = function(n){ return (n < 10 ? '0' : '') + n; };
        var ed = document.querySelector('[data-cd="days"]');
        var eh = document.querySelector('[data-cd="hours"]');
        var em = document.querySelector('[data-cd="minutes"]');
        var es = document.querySelector('[data-cd="seconds"]');
        if (ed) ed.textContent = pad(d);
        if (eh) eh.textContent = pad(h);
        if (em) em.textContent = pad(m);
        if (es) es.textContent = pad(s);
      }
      tick();
      setInterval(tick, 1000);
    }
  }

  window.addEventListener('message', function(ev){
    var d = ev.data;
    if (!d || d.source !== 'emoment-parent' || d.token !== TOKEN) return;
    if (d.type === 'set-opened') {
      isOpened = Boolean(d.opened);
      syncStage();
      window.scrollTo({ top: 0 });
    } else if (d.type === 'toast' && d.text) {
      toast(String(d.text));
    }
  });
})();
</script>`;
}

export const AiCodeThemeFrame: React.FC<AiCodeThemeFrameProps> = ({
  invitation,
  htmlTemplate,
  guestName,
  mode = 'preview',
  wishes,
  isOpened,
  onOpenInvitation,
  onToggleAudio,
  onRenderFallback,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const bridgeToken = useMemo(() => `em-${Math.random().toString(36).slice(2, 12)}`, []);
  const initialOpenedRef = useRef(isOpened);

  // Build a stable content signature so parent re-renders don't reload the iframe srcDoc
  const c = invitation.content;
  const ov = invitation.styleOverrides || {};
  const contentKey = useMemo(() => {
    return JSON.stringify({
      g: c.groomName,
      b: c.brideName,
      gf: c.groomFullName,
      bf: c.brideFullName,
      gp: c.groomPhoto,
      bp: c.bridePhoto,
      cp: c.coverPhoto,
      bg: (ov.backgroundImage || '').slice(0, 120) + (ov.backgroundImage || '').length,
      cd: c.ceremonyDate,
      ct: c.ceremonyTime,
      cv: c.ceremonyVenue,
      ca: c.ceremonyAddress,
      rd: c.receptionDate,
      rt: c.receptionTime,
      rv: c.receptionVenue,
      ra: c.receptionAddress,
      q: c.openingQuote,
      qs: c.openingQuoteSource,
      h: c.invitationHeadline,
      cm: c.closingMessage,
      mu: c.mapsUrl,
      iso: c.weddingDateIso,
      ls: (c.loveStory || []).length,
      gl: (c.galleryPhotos || []).length,
      gt: (c.giftAccounts || []).length,
      gn: guestName || '',
      wl: (wishes || []).length,
    });
  }, [c, ov.backgroundImage, guestName, wishes]);

  const hydratedHtml = useMemo(() => {
    const primaryBg = safeUrl(ov.backgroundImage) || safeUrl(c.coverPhoto);
    const coverPhoto = safeUrl(c.coverPhoto) || safeUrl(ov.backgroundImage);
    const resolvedPortraits = resolveCouplePortraits(c, { isDark: Boolean(ov.backgroundColor && /^#0|^#1|^#2/.test(ov.backgroundColor)) });
    const groomPhoto = safeUrl(resolvedPortraits.groomPhoto) || safeUrl(c.groomPhoto) || coverPhoto;
    const bridePhoto = safeUrl(resolvedPortraits.bridePhoto) || safeUrl(c.bridePhoto) || coverPhoto;

    const storyHtml = (
      c.loveStory && c.loveStory.length > 0
        ? c.loveStory
        : [
            {
              id: '1',
              year: '2021',
              title: 'Awal Pertemuan',
              description: 'Pertemuan hangat yang menumbuhkan cerita indah di antara kami.',
            },
            {
              id: '2',
              year: '2023',
              title: 'Komitmen Bersama',
              description: 'Saling melangkah beriringan menuju masa depan penuh harapan.',
            },
          ]
    )
      .map(
        (s) =>
          `<div style="padding:14px 16px;border-radius:14px;border:1px solid rgba(140,120,100,0.22);background:rgba(255,255,255,0.62);margin-bottom:8px;">
            <div style="font-size:11px;font-weight:600;opacity:0.75;letter-spacing:0.12em;">${escapeHtml(s.year)}</div>
            <div style="font-size:16px;font-weight:600;margin:2px 0 4px;">${escapeHtml(s.title)}</div>
            <div style="font-size:13px;opacity:0.82;">${escapeHtml(s.description)}</div>
          </div>`
      )
      .join('');

    const galleryList = (c.galleryPhotos || []).map(safeUrl).filter(Boolean);
    const galleryHtml = (galleryList.length > 0 ? galleryList : [coverPhoto].filter(Boolean))
      .slice(0, 8)
      .map((u, idx) => `<img src="${escapeHtml(u)}" alt="Galeri ${idx + 1}" loading="lazy" />`)
      .join('');

    const giftHtml = (c.giftAccounts || [])
      .map(
        (acc) =>
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:14px;border:1px solid rgba(140,120,100,0.24);background:rgba(255,255,255,0.62);text-align:left;">
            <div>
              <div style="font-size:11px;font-weight:600;opacity:0.8;">${escapeHtml(acc.bankName)}</div>
              <div style="font-size:16px;font-weight:700;font-variant-numeric:tabular-nums;">${escapeHtml(acc.accountNumber)}</div>
              <div style="font-size:12px;opacity:0.78;">a.n. ${escapeHtml(acc.accountHolder)}</div>
            </div>
            <button type="button" data-copy="${escapeHtml(acc.accountNumber)}" style="padding:7px 14px;border-radius:999px;border:1px solid currentColor;background:transparent;font-size:12px;font-weight:600;cursor:pointer;">Salin</button>
          </div>`
      )
      .join('');

    const wishesHtml = (wishes || [])
      .slice(0, 12)
      .map(
        (w) =>
          `<div style="padding:12px 14px;border-radius:12px;border:1px solid rgba(140,120,100,0.2);background:rgba(255,255,255,0.52);">
            <div style="font-size:12px;font-weight:600;">${escapeHtml(w.authorName)}${
              w.relation ? ` · <span style="opacity:0.7;font-weight:400;">${escapeHtml(w.relation)}</span>` : ''
            }</div>
            <div style="font-size:13px;opacity:0.84;margin-top:4px;">${escapeHtml(w.message)}</div>
          </div>`
      )
      .join('');

    const tokens: Record<string, string> = {
      '{{GROOM_NAME}}': escapeHtml(c.groomName),
      '{{BRIDE_NAME}}': escapeHtml(c.brideName),
      '{{GROOM_FULL_NAME}}': escapeHtml(c.groomFullName || c.groomName),
      '{{BRIDE_FULL_NAME}}': escapeHtml(c.brideFullName || c.brideName),
      '{{GROOM_PARENTS}}': escapeHtml(`Putra dari Bpk. ${c.groomFather || '-'} & Ibu ${c.groomMother || '-'}`),
      '{{BRIDE_PARENTS}}': escapeHtml(`Putri dari Bpk. ${c.brideFather || '-'} & Ibu ${c.brideMother || '-'}`),
      '{{GROOM_PHOTO}}': escapeHtml(groomPhoto),
      '{{BRIDE_PHOTO}}': escapeHtml(bridePhoto),
      '{{COVER_PHOTO}}': escapeHtml(coverPhoto),
      '{{AI_BG_IMAGE}}': escapeHtml(primaryBg),
      '{{CEREMONY_DATE}}': escapeHtml(formatDateId(c.ceremonyDate)),
      '{{CEREMONY_TIME}}': escapeHtml(c.ceremonyTime || '08.00 - 10.00 WIB'),
      '{{CEREMONY_VENUE}}': escapeHtml(c.ceremonyVenue || ''),
      '{{CEREMONY_ADDRESS}}': escapeHtml(c.ceremonyAddress || ''),
      '{{RECEPTION_DATE}}': escapeHtml(formatDateId(c.receptionDate || c.ceremonyDate)),
      '{{RECEPTION_TIME}}': escapeHtml(c.receptionTime || '11.00 - 14.00 WIB'),
      '{{RECEPTION_VENUE}}': escapeHtml(c.receptionVenue || c.ceremonyVenue || ''),
      '{{RECEPTION_ADDRESS}}': escapeHtml(c.receptionAddress || c.ceremonyAddress || ''),
      '{{OPENING_QUOTE}}': escapeHtml(c.openingQuote || ''),
      '{{OPENING_QUOTE_SOURCE}}': escapeHtml(c.openingQuoteSource || ''),
      '{{HEADLINE}}': escapeHtml(c.invitationHeadline || ''),
      '{{CLOSING_MESSAGE}}': escapeHtml(c.closingMessage || ''),
      '{{GUEST_NAME}}': escapeHtml(guestName || 'Tamu Undangan Tercinta'),
      '{{MAPS_URL}}': escapeHtml(safeUrl(c.mapsUrl) || '#'),
      '{{WEDDING_DATE_ISO}}': escapeHtml(c.weddingDateIso || c.ceremonyDate || ''),
      '{{LOVE_STORY_HTML}}': storyHtml,
      '{{GALLERY_HTML}}': galleryHtml,
      '{{GIFT_HTML}}': giftHtml,
      '{{WISHES_HTML}}': wishesHtml,
    };

    let output = htmlTemplate;
    // Safely close unclosed <style> / <script> if truncated before injecting bridge
    const styleOpens = (output.match(/<style\b/gi) || []).length;
    const styleCloses = (output.match(/<\/style>/gi) || []).length;
    if (styleOpens > styleCloses) {
      output += '\n</style>';
    }
    const scriptOpens = (output.match(/<script\b/gi) || []).length;
    const scriptCloses = (output.match(/<\/script>/gi) || []).length;
    if (scriptOpens > scriptCloses) {
      output += '\n</script>';
    }

    for (const [k, v] of Object.entries(tokens)) {
      output = output.split(k).join(v);
    }

    const bridge = buildBridgeScript(bridgeToken, initialOpenedRef.current);
    if (/<\/body>/i.test(output)) {
      return output.replace(/<\/body>/i, () => `${bridge}\n</body>`);
    }
    return `${output}\n${bridge}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [htmlTemplate, contentKey, bridgeToken]);

  useEffect(() => {
    const frame = iframeRef.current?.contentWindow;
    if (!frame) return;
    frame.postMessage(
      { source: 'emoment-parent', token: bridgeToken, type: 'set-opened', opened: isOpened },
      '*'
    );
  }, [isOpened, bridgeToken]);

  useEffect(() => {
    const onMessage = async (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || data.source !== 'emoment-ai-theme' || data.token !== bridgeToken) return;
      if (data.type === 'open') {
        onOpenInvitation();
      } else if (data.type === 'toggle-audio') {
        onToggleAudio();
      } else if (data.type === 'render-empty') {
        onRenderFallback?.(String(data.payload?.reason || 'empty-dom'));
      } else if (data.type === 'copy' && data.payload?.text) {
        navigator.clipboard?.writeText(String(data.payload.text)).catch(() => {});
      } else if (data.type === 'rsvp' && onSubmitRsvp) {
        const p = data.payload || {};
        try {
          await onSubmitRsvp({
            guestName: String(p.guestName || 'Tamu').slice(0, 120),
            phone: String(p.phone || '').slice(0, 40),
            status: p.status === 'not_attending' ? 'not_attending' : 'attending',
            attendeesCount: Math.min(20, Math.max(0, Number(p.attendeesCount) || 1)),
            session: String(p.session || 'Akad & Resepsi'),
            message: String(p.message || '').slice(0, 500),
          });
        } catch {
          iframeRef.current?.contentWindow?.postMessage(
            {
              source: 'emoment-parent',
              token: bridgeToken,
              type: 'toast',
              text: 'Gagal menyimpan RSVP saat ini.',
            },
            '*'
          );
        }
      } else if (data.type === 'wish' && onSubmitWish) {
        const p = data.payload || {};
        try {
          await onSubmitWish({
            authorName: String(p.authorName || 'Tamu').slice(0, 120),
            relation: String(p.relation || 'Tamu').slice(0, 80),
            message: String(p.message || '').slice(0, 600),
            attendanceBadge: 'attending',
          });
        } catch {
          iframeRef.current?.contentWindow?.postMessage(
            {
              source: 'emoment-parent',
              token: bridgeToken,
              type: 'toast',
              text: 'Gagal mengirim ucapan saat ini.',
            },
            '*'
          );
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [bridgeToken, onOpenInvitation, onToggleAudio, onRenderFallback, onSubmitRsvp, onSubmitWish]);

  return (
    <iframe
      ref={iframeRef}
      title={`Tema Undangan AI — ${invitation.content.groomName} & ${invitation.content.brideName}`}
      sandbox="allow-scripts allow-forms"
      srcDoc={hydratedHtml}
      className={
        mode === 'public'
          ? 'w-full min-h-[100dvh] h-[100dvh] border-0 block bg-[#FAF7F2]'
          : 'w-full h-[620px] min-h-[590px] border-0 block bg-[#FAF7F2]'
      }
    />
  );
};
