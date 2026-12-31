import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Gift,
  Heart,
  Home,
  Image as ImageIcon,
  Instagram,
  Link2,
  MapPin,
  MessageCircle,
  Music,
  Pause,
  Play,
  QrCode,
  Send,
  Share2,
  Volume2,
  X,
} from 'lucide-react';
import { InvitationDoc, SectionType, TemplateConfig, WishDoc } from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';
import { formatParentLine, resolveCouplePortraits } from '../../lib/couplePortraits';
import { revealElementWithBatch } from '../../lib/useElementRevealObserver';
import { SafeImage } from './TemplateOrnaments';
import { useInvitationShare } from './useInvitationShare';

interface FullBleedModernProps {
  invitation: InvitationDoc;
  template: TemplateConfig;
  guestName?: string;
  mode?: 'preview' | 'public';
  wishes: WishDoc[];
  isOpened: boolean;
  onOpenInvitation: () => void;
  audioPlaying: boolean;
  onToggleAudio: () => void;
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

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAYS_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) return d;
  return new Date(Date.now() + 30 * 86400000);
}

function formatDotDate(d: Date): string {
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function formatLongDateId(raw?: string): string {
  if (!raw) return 'Sabtu, 18 Oktober 2026';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function parseInstagram(raw?: string): { handle: string; url: string } | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/[/?#].*$/, '')
    .trim();
  if (!cleaned || !/^[a-zA-Z0-9._]+$/.test(cleaned)) return null;
  return { handle: `@${cleaned}`, url: `https://instagram.com/${cleaned}` };
}

function buildSevenDayStrip(target: Date): Array<{ day: number; label: string; isTarget: boolean }> {
  const result: Array<{ day: number; label: string; isTarget: boolean }> = [];
  for (let offset = -3; offset <= 3; offset += 1) {
    const d = new Date(target.getTime() + offset * 86400000);
    result.push({
      day: d.getDate(),
      label: DAYS_SHORT_ID[d.getDay()],
      isTarget: offset === 0,
    });
  }
  return result;
}

function buildMonthCalendar(target: Date): Array<number | null> {
  const year = target.getFullYear();
  const month = target.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function buildGoogleCalendarUrl(title: string, date: Date, venue: string, details: string): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const next = new Date(date.getTime() + 86400000);
  const ny = next.getFullYear();
  const nm = String(next.getMonth() + 1).padStart(2, '0');
  const nd = String(next.getDate()).padStart(2, '0');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${y}${m}${d}/${ny}${nm}${nd}`,
    location: venue,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Smooth scroll-reveal observer & progress tracker compatible with preview iframe and public window */
function useLuminaScroll(
  rootRef: React.RefObject<HTMLDivElement | null>,
  onProgress: (pct: number) => void,
  onActiveSec: (id: string) => void
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const queryAnimEls = () => Array.from(root.querySelectorAll<HTMLElement>('.lm-reveal'));

    const getScrollHost = (): HTMLElement | Window => {
      const doc = root.ownerDocument || document;
      const win = doc.defaultView || window;
      let cur: HTMLElement | null = root.parentElement;
      while (cur && cur !== doc.body && cur !== doc.documentElement) {
        const style = win.getComputedStyle(cur);
        if (
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          cur.scrollHeight > cur.clientHeight + 20
        ) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return win;
    };

    const host = getScrollHost();
    const hostEl = (host as Node)?.nodeType === 1 ? (host as HTMLElement) : null;
    const ownerDoc = root.ownerDocument || document;
    const ownerWin = ownerDoc.defaultView || window;
    const batchScope: object = hostEl || root;
    const reduceMotion =
      typeof ownerWin !== 'undefined' &&
      ownerWin.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      queryAnimEls().forEach((el) => el.classList.add('lm-in'));
    }

    const io = new (ownerWin.IntersectionObserver || IntersectionObserver)(
      (entries) => {
        const hit = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => ({
            el: entry.target as HTMLElement,
            top: entry.boundingClientRect.top,
            left: entry.boundingClientRect.left,
          }))
          .sort((a, b) => (Math.abs(a.top - b.top) > 12 ? a.top - b.top : a.left - b.left));

        hit.forEach(({ el }) => {
          revealElementWithBatch(el, 'lm-in', batchScope, 240, 4);
          io.unobserve(el);
        });
      },
      {
        root: hostEl,
        threshold: 0.1,
        rootMargin: '0px 0px -16% 0px',
      }
    );

    const observeAll = () => {
      const els = queryAnimEls();
      els.forEach((el) => {
        if (reduceMotion) {
          el.classList.add('lm-in');
        } else if (!el.classList.contains('lm-in')) {
          io.observe(el);
        }
      });
    };
    observeAll();

    const revealVisible = () => {
      const els = queryAnimEls();
      if (reduceMotion) {
        els.forEach((el) => el.classList.add('lm-in'));
        return;
      }
      const triggerLine = hostEl
        ? hostEl.getBoundingClientRect().top + hostEl.clientHeight * 0.78
        : (ownerWin.innerHeight || 800) * 0.78;
      const nearBottom = hostEl
        ? hostEl.scrollTop + hostEl.clientHeight >= hostEl.scrollHeight - 40
        : ownerWin.scrollY + (ownerWin.innerHeight || 800) >=
          ownerDoc.documentElement.scrollHeight - 40;

      const pending: Array<{ el: HTMLElement; top: number; left: number }> = [];
      els.forEach((el) => {
        if (el.classList.contains('lm-in')) return;
        const rect = el.getBoundingClientRect();
        if (rect.height === 0 && rect.width === 0) return;
        if (rect.top <= triggerLine || nearBottom) {
          pending.push({ el, top: rect.top, left: rect.left });
        }
      });

      pending.sort((a, b) => (Math.abs(a.top - b.top) > 12 ? a.top - b.top : a.left - b.left));
      pending.forEach(({ el }) => {
        revealElementWithBatch(el, 'lm-in', batchScope, 240, 4);
      });
    };

    const t1 = window.setTimeout(revealVisible, 100);
    const t2 = window.setTimeout(revealVisible, 420);
    const t3 = window.setTimeout(revealVisible, 920);

    const mo = new MutationObserver(() => {
      observeAll();
      window.requestAnimationFrame(revealVisible);
    });
    mo.observe(root, { childList: true, subtree: true });

    const secIds = ['home', 'couple', 'events', 'gallery', 'rsvp', 'wishes'];

    const onScroll = () => {
      revealVisible();
      const rootRect = root.getBoundingClientRect();
      const vh = hostEl ? hostEl.clientHeight : ownerWin.innerHeight;
      const total = Math.max(1, root.scrollHeight - vh);
      const scrolled = hostEl ? Math.max(0, hostEl.scrollTop) : Math.max(0, -rootRect.top);
      onProgress(Math.min(100, Math.max(0, (scrolled / total) * 100)));

      const anchorY = hostEl
        ? hostEl.getBoundingClientRect().top + hostEl.clientHeight * 0.36
        : ownerWin.innerHeight * 0.36;
      let current = 'home';
      for (const id of secIds) {
        const secEl = root.querySelector(`[data-lm-sec="${id}"]`) as HTMLElement | null;
        if (secEl && secEl.getBoundingClientRect().top <= anchorY) {
          current = id;
        }
      }
      onActiveSec(current);
    };

    onScroll();
    host.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      host.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [rootRef, onProgress, onActiveSec]);
}

export const FullBleedModernSplash: React.FC<
  Pick<
    FullBleedModernProps,
    | 'invitation'
    | 'template'
    | 'guestName'
    | 'mode'
    | 'audioPlaying'
    | 'onToggleAudio'
    | 'onOpenInvitation'
  >
> = ({
  invitation,
  template,
  guestName,
  mode = 'preview',
  audioPlaying,
  onToggleAudio,
  onOpenInvitation,
}) => {
  const ov = invitation.styleOverrides || {};
  const c = invitation.content;
  const bg = ov.backgroundColor || template.theme.background || '#0F1013';
  const accent = ov.primaryColor || template.theme.primary || '#E6C6A0';
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Cormorant Garamond", Georgia, serif';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';
  const hidePhotos = Boolean(c.hidePhotos);
  const coverPhoto = hidePhotos
    ? ''
    : c.coverPhoto ||
      ov.backgroundImage ||
      template.background.imageUrl ||
      GENERATED_ASSETS.luminaCoverFullbleed;
  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );
  const showMusic = Boolean(invitation.music?.enabled);
  const viewportClass = mode === 'public' ? 'min-h-[100dvh]' : 'min-h-full';

  return (
    <div
      className={`relative w-full ${viewportClass} overflow-hidden flex flex-col justify-between text-[#F7F5F0]`}
      style={{ backgroundColor: bg, fontFamily: bodyFont }}
    >
      {/* Full-bleed edge-to-edge editorial photograph or architectural dark monogram */}
      {coverPhoto ? (
        <SafeImage
          src={coverPhoto}
          alt={`${c.groomName} & ${c.brideName}`}
          eager
          className="absolute inset-0 w-full h-full object-cover object-center lm-ken-burns-in"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{
            background: `radial-gradient(circle at 50% 40%, ${accent}22 0%, rgba(15,16,19,0.98) 65%)`,
          }}
        >
          <div
            className="w-40 h-40 rounded-full border flex flex-col items-center justify-center backdrop-blur-md"
            style={{ borderColor: `${accent}55`, backgroundColor: 'rgba(255,255,255,0.03)' }}
          >
            <span className="text-[9px] tracking-[0.26em] uppercase" style={{ color: `${accent}BB` }}>
              Wedding
            </span>
            <p className="text-4xl font-medium tracking-wider mt-1 text-white" style={{ fontFamily: displayFont }}>
              {(c.groomName || 'R').charAt(0)} <span className="italic" style={{ color: accent }}>&amp;</span>{' '}
              {(c.brideName || 'S').charAt(0)}
            </p>
          </div>
        </div>
      )}
      {/* Layered cinematic gradients keeping photo radiant while ensuring crisp text contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: coverPhoto
            ? 'linear-gradient(180deg, rgba(12,13,16,0.48) 0%, rgba(12,13,16,0.08) 38%, rgba(12,13,16,0.62) 72%, rgba(12,13,16,0.92) 100%)'
            : 'linear-gradient(180deg, rgba(12,13,16,0.22) 0%, rgba(12,13,16,0.08) 45%, rgba(12,13,16,0.75) 100%)',
        }}
      />

      {/* Top minimal masthead */}
      <div className="relative z-10 px-6 pt-7 flex items-center justify-between gap-3 lm-splash-1">
        <div className="text-[11px] tracking-[0.2em] text-white/85">
          <span>The Wedding</span>
          <span className="mx-2 opacity-50" aria-hidden="true">
            ·
          </span>
          <span className="tabular-nums" style={{ color: accent }}>
            {formatDotDate(weddingDate)}
          </span>
        </div>
        {showMusic && (
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
            className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border border-white/25 bg-white/10 text-white transition-transform duration-300 hover:scale-105 cursor-pointer"
          >
            {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Bottom full-width glass editorial lockup */}
      <div className="relative z-10 px-6 pb-8 pt-10 space-y-6">
        <div className="space-y-2 lm-splash-2">
          <p className="text-xs tracking-[0.14em] text-white/75">
            {c.coverTagline || 'Together with our families'}
          </p>
          <h1
            className="text-5xl sm:text-[54px] font-medium leading-[0.98] tracking-tight text-white"
            style={{ fontFamily: displayFont, textWrap: 'balance' }}
          >
            {c.groomName}
            <span className="italic font-normal mx-2.5 text-4xl" style={{ color: accent }}>
              &amp;
            </span>
            <br />
            {c.brideName}
          </h1>
          <p className="text-xs text-white/80 pt-1">
            {formatLongDateId(c.ceremonyDate)}
            {c.ceremonyVenue ? ` · ${c.ceremonyVenue}` : ''}
          </p>
        </div>

        <div className="pt-4 border-t border-white/20 flex flex-col gap-4 lm-splash-3">
          <div>
            <p className="text-[11px] text-white/65">Kepada Yth.</p>
            <p className="text-sm font-medium text-white mt-0.5 truncate">
              {guestName || 'Tamu Undangan Tercinta'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenInvitation}
            className="w-full min-h-[46px] px-6 py-3 rounded-full backdrop-blur-md border text-xs font-semibold tracking-[0.08em] transition-all duration-300 hover:scale-[1.015] active:scale-[0.98] cursor-pointer lm-splash-4"
            style={{
              backgroundColor: 'rgba(255,255,255,0.14)',
              borderColor: `${accent}AA`,
              color: '#FFFFFF',
            }}
          >
            Buka Undangan
          </button>
        </div>
      </div>
    </div>
  );
};

export const FullBleedModernExperience: React.FC<FullBleedModernProps> = ({
  invitation,
  template,
  guestName,
  mode = 'preview',
  wishes,
  audioPlaying,
  onToggleAudio,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const ov = invitation.styleOverrides || {};
  const c = invitation.content;

  const bg = ov.backgroundColor || template.theme.background || '#0F1013';
  const surface = ov.surfaceColor || template.theme.surface || '#17191E';
  const accent = ov.primaryColor || template.theme.primary || '#E6C6A0';
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Cormorant Garamond", Georgia, serif';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';

  const enabledSections = useMemo(
    () => [...(invitation.sections || [])].filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    [invitation.sections]
  );
  const hasSection = (id: SectionType) => enabledSections.some((s) => s.id === id);
  const showMusic = Boolean(invitation.music?.enabled && hasSection('music'));

  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );
  const sevenDayStrip = useMemo(() => buildSevenDayStrip(weddingDate), [weddingDate]);
  const monthCells = useMemo(() => buildMonthCalendar(weddingDate), [weddingDate]);
  const weddingDay = weddingDate.getDate();
  const [showFullMonth, setShowFullMonth] = useState(false);

  // Live ticking countdown
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, weddingDate.getTime() - now);
  const countdown = {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };

  // Interactive event tab switcher
  const [eventTab, setEventTab] = useState<'ceremony' | 'reception'>('ceremony');
  const hidePhotos = Boolean(c.hidePhotos);

  // Gallery horizontal snap carousel & lightbox
  const galleryItems = useMemo(() => {
    if (hidePhotos) return [];
    return (c.galleryPhotos || []).filter((u) => Boolean(u && u.trim())).slice(0, 8);
  }, [hidePhotos, c.galleryPhotos]);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [stripIdx, setStripIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const handleStripScroll = () => {
    const el = stripRef.current;
    if (!el || el.clientWidth === 0) return;
    const cardW = el.clientWidth * 0.82 + 12;
    const idx = Math.round(el.scrollLeft / cardW);
    setStripIdx(Math.min(galleryItems.length - 1, Math.max(0, idx)));
  };

  const scrollStripTo = (idx: number) => {
    const el = stripRef.current;
    if (!el) return;
    const clamped = Math.min(galleryItems.length - 1, Math.max(0, idx));
    const cardW = el.clientWidth * 0.82 + 12;
    el.scrollTo({ left: clamped * cardW, behavior: 'smooth' });
    setStripIdx(clamped);
  };

  // Gift accordion + copy feedback
  const [giftExpanded, setGiftExpanded] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyText = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  // RSVP state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'not_attending'>('attending');
  const [rsvpCount, setRsvpCount] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(null);

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    setRsvpBusy(true);
    setRsvpFeedback(null);
    try {
      await onSubmitRsvp?.({
        guestName: rsvpName.trim(),
        phone: rsvpPhone.trim(),
        status: rsvpStatus,
        attendeesCount: rsvpStatus === 'not_attending' ? 0 : rsvpCount,
        session: eventTab === 'ceremony' ? 'Akad Nikah' : 'Resepsi',
        message: rsvpMessage.trim(),
      });
      setRsvpFeedback('Terima kasih, konfirmasi kehadiran Anda berhasil tersimpan.');
      setRsvpMessage('');
    } catch (err) {
      setRsvpFeedback(err instanceof Error ? err.message : 'Gagal mengirim RSVP.');
    } finally {
      setRsvpBusy(false);
    }
  };

  // Wishes state
  const [wishName, setWishName] = useState(guestName || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishText, setWishText] = useState('');
  const [wishBusy, setWishBusy] = useState(false);
  const [localWishes, setLocalWishes] = useState<WishDoc[]>(wishes);
  useEffect(() => setLocalWishes(wishes), [wishes]);

  const handleWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim() || !wishText.trim()) return;
    setWishBusy(true);
    try {
      if (onSubmitWish) {
        await onSubmitWish({
          authorName: wishName.trim(),
          relation: wishRelation.trim() || 'Tamu',
          message: wishText.trim(),
          attendanceBadge: rsvpStatus,
        });
      } else {
        setLocalWishes((prev) => [
          {
            id: `lm-${Date.now()}`,
            invitationId: invitation.id,
            ownerId: invitation.ownerId,
            isPublic: true,
            authorName: wishName.trim(),
            relation: wishRelation.trim() || 'Tamu',
            message: wishText.trim(),
            attendanceBadge: rsvpStatus,
          },
          ...prev,
        ]);
      }
      setWishText('');
    } finally {
      setWishBusy(false);
    }
  };

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [scrollPct, setScrollPct] = useState(0);
  const [activeSec, setActiveSec] = useState('home');
  useLuminaScroll(rootRef, setScrollPct, setActiveSec);

  const scrollTo = (id: string) => {
    setActiveSec(id);
    const el = rootRef.current?.querySelector(`[data-lm-sec="${id}"]`) as HTMLElement | null;
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const heroPhoto = hidePhotos
    ? ''
    : c.coverPhoto || ov.backgroundImage || GENERATED_ASSETS.luminaCoverFullbleed;
  const quotePhoto = hidePhotos ? '' : GENERATED_ASSETS.luminaQuoteBackdrop;
  const venuePhoto = hidePhotos ? '' : ov.backgroundImage || GENERATED_ASSETS.luminaVenueFullbleed;
  const closingPhoto = hidePhotos ? '' : GENERATED_ASSETS.luminaClosingFullbleed;

  const portraits = resolveCouplePortraits(c, {
    heroVariant: 'fullbleed-modern',
    isDark: template.theme.isDark,
  });
  const groomParentText = formatParentLine('Putra', c.groomFather, c.groomMother);
  const brideParentText = formatParentLine('Putri', c.brideFather, c.brideMother);
  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());
  const activeEventTab: 'ceremony' | 'reception' =
    hasReception && (!hasSection('ceremony') || eventTab === 'reception') ? 'reception' : 'ceremony';

  const groomIg = parseInstagram(c.groomInstagram);
  const brideIg = parseInstagram(c.brideInstagram);

  const storyItems = c.loveStory || [];

  const pad = (n: number) => String(n).padStart(2, '0');
  const gcalUrl = buildGoogleCalendarUrl(
    `Pernikahan ${c.groomName} & ${c.brideName}`,
    weddingDate,
    c.ceremonyVenue || '',
    `${c.ceremonyTime || ''} - ${c.ceremonyAddress || ''}`
  );
  const { waShareUrl, qrDataUrl, copiedLink, copyInviteLink } = useInvitationShare(
    invitation.slug,
    `${c.groomName} & ${c.brideName}`,
    guestName
  );
  const mapsLink =
    c.mapsUrl?.trim() ||
    (c.mapsQuery || c.ceremonyVenue || c.receptionVenue
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          c.mapsQuery || c.ceremonyVenue || c.receptionVenue
        )}`
      : '');
  const heroViewport = mode === 'public' ? 'min-h-[92dvh]' : 'min-h-[540px]';

  return (
    <div
      ref={rootRef}
      className="relative w-full min-h-full overflow-x-clip text-[#F7F5F0]"
      style={{ backgroundColor: bg, fontFamily: bodyFont }}
    >
      {/* Top hairline reading progress indicator */}
      <div
        aria-hidden="true"
        className={`${mode === 'public' ? 'fixed' : 'sticky'} top-0 left-0 right-0 h-[2px] z-40 pointer-events-none bg-white/10`}
      >
        <div
          className="h-full transition-[width] duration-150 ease-out"
          style={{ width: `${scrollPct}%`, backgroundColor: accent }}
        />
      </div>

      {/* Seamless full-bleed column container */}
      <div className="relative w-full max-w-[560px] mx-auto pb-28">
        {/* 1. FULL-BLEED CINEMA HERO POSTER */}
        <section
          data-lm-sec="home"
          className={`relative w-full ${heroViewport} overflow-hidden flex flex-col justify-between`}
        >
          {heroPhoto ? (
            <SafeImage
              src={heroPhoto}
              alt={`${c.groomName} & ${c.brideName}`}
              eager
              className="absolute inset-0 w-full h-full object-cover object-center lm-ken-burns-in"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none flex items-center justify-center"
              style={{
                background: `radial-gradient(circle at 50% 42%, ${accent}24 0%, ${bg} 68%)`,
              }}
            >
              <div
                className="w-44 h-44 rounded-full border flex flex-col items-center justify-center"
                style={{ borderColor: `${accent}55`, backgroundColor: 'rgba(255,255,255,0.03)' }}
              >
                <p className="text-4xl font-medium tracking-wider text-white" style={{ fontFamily: displayFont }}>
                  {(c.groomName || 'R').charAt(0)} <span className="italic" style={{ color: accent }}>&amp;</span>{' '}
                  {(c.brideName || 'S').charAt(0)}
                </p>
              </div>
            </div>
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: heroPhoto
                ? 'linear-gradient(180deg, rgba(12,13,16,0.45) 0%, rgba(12,13,16,0.06) 40%, rgba(12,13,16,0.55) 74%, rgba(15,16,19,0.96) 100%)'
                : 'linear-gradient(180deg, rgba(12,13,16,0.16) 0%, rgba(15,16,19,0.72) 100%)',
            }}
          />

          <div className="relative z-10 px-6 pt-8 flex items-center justify-between text-[11px] tracking-[0.2em] text-white/85 lm-splash-1">
            <span>{c.coverTagline || 'The Wedding'}</span>
            <span className="tabular-nums" style={{ color: accent }}>
              {formatDotDate(weddingDate)}
            </span>
          </div>

          <div className="relative z-10 px-6 pb-10 space-y-5">
            <div className="space-y-2 lm-splash-2">
              <h1
                className="text-5xl sm:text-[56px] font-medium leading-[0.98] tracking-tight text-white"
                style={{ fontFamily: displayFont, textWrap: 'balance' }}
              >
                {c.groomName}
                <span className="italic font-normal mx-2.5 text-4xl" style={{ color: accent }}>
                  &amp;
                </span>
                {c.brideName}
              </h1>
              <p className="text-xs text-white/80 tracking-[0.04em]">
                {formatLongDateId(c.ceremonyDate)}
                {c.ceremonyVenue ? ` · ${c.ceremonyVenue}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2 lm-splash-3">
              <span
                aria-hidden="true"
                className="w-px h-9 lm-scroll-cue"
                style={{ backgroundColor: accent }}
              />
              <span className="text-[11px] tracking-[0.14em] text-white/70">
                Gulir untuk membuka kisah
              </span>
            </div>
          </div>
        </section>

        {/* Subtle kinetic editorial marquee ribbon */}
        <div
          aria-hidden="true"
          className="overflow-hidden py-3.5 border-y border-white/10"
          style={{ backgroundColor: bg }}
        >
          <div className="lm-marquee-track text-[11px] tracking-[0.24em] text-white/60">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-8 pr-8 whitespace-nowrap">
                <span>
                  {c.groomName} &amp; {c.brideName}
                </span>
                <span style={{ color: accent }}>✦</span>
                <span className="tabular-nums">{formatDotDate(weddingDate)}</span>
                <span style={{ color: accent }}>✦</span>
                <span>{c.ceremonyVenue || 'A Celebration of Love'}</span>
                <span style={{ color: accent }}>✦</span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. FULL-BLEED ATMOSPHERIC QUOTE VEIL */}
        {hasSection('couple_intro') && Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim()) && (
          <section className="relative overflow-hidden py-24 px-7 text-center">
            {quotePhoto && (
              <SafeImage
                src={quotePhoto}
                alt=""
                className="absolute inset-0 w-full h-full object-cover object-center opacity-55 lm-ken-burns-out"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: quotePhoto
                  ? 'linear-gradient(180deg, rgba(15,16,19,0.92) 0%, rgba(15,16,19,0.52) 50%, rgba(15,16,19,0.94) 100%)'
                  : `radial-gradient(circle at 50% 50%, ${accent}14 0%, ${bg} 72%)`,
              }}
            />
            <div className="relative z-10 max-w-sm mx-auto space-y-5">
              <div className="w-10 h-px mx-auto lm-reveal lm-reveal-draw-x" style={{ backgroundColor: accent }} />
              {c.openingQuote?.trim() && (
                <blockquote
                  className="text-2xl sm:text-[26px] italic leading-[1.45] text-white lm-reveal lm-reveal-scale lm-delay-1"
                  style={{ fontFamily: displayFont }}
                >
                  “{c.openingQuote}”
                </blockquote>
              )}
              {c.openingQuote?.trim() && c.openingQuoteSource && (
                <p className="text-xs tracking-[0.1em] lm-reveal lm-reveal-down lm-delay-2" style={{ color: accent }}>
                  {c.openingQuoteSource}
                </p>
              )}
              {c.invitationHeadline?.trim() && (
                <p className="text-xs leading-[1.85] text-white/75 pt-2 lm-reveal lm-reveal-up lm-delay-3">{c.invitationHeadline}</p>
              )}
            </div>
          </section>
        )}

        {/* 3. FULL-BLEED COUPLE PORTRAIT POSTERS */}
        {hasSection('profiles') && (
          <section data-lm-sec="couple" className="px-4 py-14 space-y-5">
            <div className="px-2 text-left space-y-1 mb-6 lm-reveal lm-reveal-left">
              <p className="text-[11px] tracking-[0.2em]" style={{ color: accent }}>
                Mempelai
              </p>
              <h2
                className="text-3xl sm:text-4xl font-medium text-white"
                style={{ fontFamily: displayFont }}
              >
                Dua Jiwa, Satu Langkah
              </h2>
            </div>

            {/* Groom Poster or Sleek Typographic Card */}
            {portraits.groomPhoto?.trim() ? (
              <article className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] lm-reveal lm-reveal-clip group">
                <SafeImage
                  src={portraits.groomPhoto}
                  alt={c.groomFullName || c.groomName}
                  className="w-full h-full object-cover object-top transition-transform duration-1000 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(12,13,16,0.06) 35%, rgba(12,13,16,0.88) 100%)',
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                  <div className="space-y-1 text-left">
                    <p className="text-[11px] tracking-[0.16em]" style={{ color: accent }}>
                      Mempelai Pria
                    </p>
                    <h3
                      className="text-3xl font-medium text-white leading-tight"
                      style={{ fontFamily: displayFont }}
                    >
                      {c.groomFullName || c.groomName}
                    </h3>
                    {c.groomBio && (
                      <p className="text-[11px] italic text-white/85 leading-relaxed">
                        {c.groomBio}
                      </p>
                    )}
                    {hasSection('parents') && groomParentText && (
                      <p className="text-xs text-white/75 leading-relaxed">
                        {groomParentText}
                      </p>
                    )}
                  </div>
                  {groomIg && (
                    <a
                      href={groomIg.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Instagram ${groomIg.handle}`}
                      className="shrink-0 w-10 h-10 rounded-full backdrop-blur-md border border-white/25 bg-white/10 text-white flex items-center justify-center transition-transform hover:scale-105"
                    >
                      <Instagram className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </article>
            ) : (
              <article
                className="relative w-full rounded-[14px] border border-white/15 p-6 flex items-center justify-between gap-4 lm-reveal lm-reveal-left"
                style={{ backgroundColor: surface }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="w-16 h-16 rounded-full border shrink-0 flex items-center justify-center text-2xl font-medium"
                    style={{ borderColor: `${accent}88`, color: accent, fontFamily: displayFont }}
                  >
                    {(c.groomName || 'P').charAt(0).toUpperCase()}
                  </div>
                  <div className="space-y-1 text-left min-w-0">
                    <p className="text-[11px] tracking-[0.16em]" style={{ color: accent }}>
                      Mempelai Pria
                    </p>
                    <h3
                      className="text-2xl sm:text-3xl font-medium text-white leading-tight"
                      style={{ fontFamily: displayFont }}
                    >
                      {c.groomFullName || c.groomName}
                    </h3>
                    {c.groomBio && (
                      <p className="text-[11px] italic text-white/85 leading-relaxed">{c.groomBio}</p>
                    )}
                    {hasSection('parents') && groomParentText && (
                      <p className="text-xs text-white/75 leading-relaxed">{groomParentText}</p>
                    )}
                  </div>
                </div>
                {groomIg && (
                  <a
                    href={groomIg.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Instagram ${groomIg.handle}`}
                    className="shrink-0 w-10 h-10 rounded-full border border-white/25 bg-white/10 text-white flex items-center justify-center transition-transform hover:scale-105"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                )}
              </article>
            )}

            {/* Bride Poster or Sleek Typographic Card */}
            {portraits.bridePhoto?.trim() ? (
              <article className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] lm-reveal lm-reveal-clip group">
                <SafeImage
                  src={portraits.bridePhoto}
                  alt={c.brideFullName || c.brideName}
                  className="w-full h-full object-cover object-top transition-transform duration-1000 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(12,13,16,0.06) 35%, rgba(12,13,16,0.88) 100%)',
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                  <div className="space-y-1 text-left">
                    <p className="text-[11px] tracking-[0.16em]" style={{ color: accent }}>
                      Mempelai Wanita
                    </p>
                    <h3
                      className="text-3xl font-medium text-white leading-tight"
                      style={{ fontFamily: displayFont }}
                    >
                      {c.brideFullName || c.brideName}
                    </h3>
                    {c.brideBio && (
                      <p className="text-[11px] italic text-white/85 leading-relaxed">
                        {c.brideBio}
                      </p>
                    )}
                    {hasSection('parents') && brideParentText && (
                      <p className="text-xs text-white/75 leading-relaxed">
                        {brideParentText}
                      </p>
                    )}
                  </div>
                  {brideIg && (
                    <a
                      href={brideIg.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Instagram ${brideIg.handle}`}
                      className="shrink-0 w-10 h-10 rounded-full backdrop-blur-md border border-white/25 bg-white/10 text-white flex items-center justify-center transition-transform hover:scale-105"
                    >
                      <Instagram className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </article>
            ) : (
              <article
                className="relative w-full rounded-[14px] border border-white/15 p-6 flex items-center justify-between gap-4 lm-reveal lm-reveal-right"
                style={{ backgroundColor: surface }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="w-16 h-16 rounded-full border shrink-0 flex items-center justify-center text-2xl font-medium"
                    style={{ borderColor: `${accent}88`, color: accent, fontFamily: displayFont }}
                  >
                    {(c.brideName || 'W').charAt(0).toUpperCase()}
                  </div>
                  <div className="space-y-1 text-left min-w-0">
                    <p className="text-[11px] tracking-[0.16em]" style={{ color: accent }}>
                      Mempelai Wanita
                    </p>
                    <h3
                      className="text-2xl sm:text-3xl font-medium text-white leading-tight"
                      style={{ fontFamily: displayFont }}
                    >
                      {c.brideFullName || c.brideName}
                    </h3>
                    {c.brideBio && (
                      <p className="text-[11px] italic text-white/85 leading-relaxed">{c.brideBio}</p>
                    )}
                    {hasSection('parents') && brideParentText && (
                      <p className="text-xs text-white/75 leading-relaxed">{brideParentText}</p>
                    )}
                  </div>
                </div>
                {brideIg && (
                  <a
                    href={brideIg.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Instagram ${brideIg.handle}`}
                    className="shrink-0 w-10 h-10 rounded-full border border-white/25 bg-white/10 text-white flex items-center justify-center transition-transform hover:scale-105"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                )}
              </article>
            )}
          </section>
        )}

        {/* 4. FROSTED SAVE THE DATE & 7-DAY STRIP + LIVE COUNTDOWN */}
        {(hasSection('wedding_date') || hasSection('countdown')) && (
          <section className="relative px-5 py-16 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-3xl lm-aura-glow"
              style={{ backgroundColor: `${accent}22` }}
            />

            <div className="relative z-10 space-y-8 text-center">
              <div className="space-y-1">
                <p className="text-[11px] tracking-[0.2em] lm-reveal lm-reveal-down" style={{ color: accent }}>
                  Simpan Tanggal
                </p>
                <h2
                  className="text-3xl sm:text-4xl font-medium text-white tabular-nums lm-reveal lm-reveal-up lm-delay-1"
                  style={{ fontFamily: displayFont }}
                >
                  {MONTHS_ID[weddingDate.getMonth()]} {weddingDate.getFullYear()}
                </h2>
              </div>

              {/* 7-day contemporary horizontal highlight strip */}
              <div className="grid grid-cols-7 gap-1.5 py-4 border-y border-white/15 lm-reveal lm-reveal-scale lm-delay-1">
                {sevenDayStrip.map((item, idx) => (
                  <div
                    key={`${item.label}-${item.day}`}
                    className={`flex flex-col items-center gap-1.5 py-2 rounded-xl transition-colors lm-reveal lm-reveal-up lm-delay-${Math.min((idx % 5) + 1, 5)}`}
                    style={
                      item.isTarget
                        ? { backgroundColor: `${accent}24`, color: '#FFFFFF' }
                        : { color: 'rgba(247,245,240,0.68)' }
                    }
                  >
                    <span className="text-[10px] tracking-[0.06em]">{item.label}</span>
                    <span
                      className={`text-sm tabular-nums ${item.isTarget ? 'font-semibold' : ''}`}
                      style={item.isTarget ? { color: accent } : undefined}
                    >
                      {item.day}
                    </span>
                  </div>
                ))}
              </div>

              {/* Toggleable full month view */}
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setShowFullMonth((v) => !v)}
                  className="text-xs underline underline-offset-4 text-white/75 hover:text-white cursor-pointer"
                >
                  {showFullMonth ? 'Ringkas kalender' : 'Lihat kalender satu bulan penuh'}
                </button>
                <div
                  className="grid transition-[grid-template-rows,opacity] duration-500 ease-out"
                  style={{
                    gridTemplateRows: showFullMonth ? '1fr' : '0fr',
                    opacity: showFullMonth ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <div className="grid grid-cols-7 gap-y-2 pt-3 text-xs">
                      {DAYS_SHORT_ID.map((d) => (
                        <div key={d} className="text-[10px] text-white/50 pb-1">
                          {d}
                        </div>
                      ))}
                      {monthCells.map((day, idx) => (
                        <div key={`lm-cal-${idx}`} className="flex items-center justify-center h-8">
                          {day !== null && (
                            <span
                              className="w-7 h-7 rounded-full flex items-center justify-center tabular-nums text-xs"
                              style={
                                day === weddingDay
                                  ? { backgroundColor: accent, color: '#0F1013', fontWeight: 600 }
                                  : { color: 'rgba(247,245,240,0.82)' }
                              }
                            >
                              {day}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Minimal oversized tabular countdown */}
              <div className="grid grid-cols-4 gap-2 pt-2">
                {[
                  { label: 'Hari', val: countdown.days, tick: false },
                  { label: 'Jam', val: countdown.hours, tick: false },
                  { label: 'Menit', val: countdown.minutes, tick: false },
                  { label: 'Detik', val: countdown.seconds, tick: true },
                ].map((u, idx) => (
                  <div
                    key={u.label}
                    className={`py-4 rounded-xl backdrop-blur-md border border-white/12 bg-white/[0.04] lm-reveal lm-reveal-tilt lm-delay-${Math.min(idx + 1, 5)}`}
                  >
                    <div
                      key={u.tick ? `lm-s-${u.val}` : u.label}
                      className={`text-3xl font-medium tabular-nums text-white ${u.tick ? 'lm-digit-tick' : ''}`}
                      style={{ fontFamily: displayFont }}
                    >
                      {pad(u.val)}
                    </div>
                    <div className="text-[10px] tracking-[0.08em] text-white/60 mt-1">{u.label}</div>
                  </div>
                ))}
              </div>

              <a
                href={gcalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[42px] px-6 py-2.5 rounded-full border text-xs font-medium transition-transform hover:scale-[1.03] lm-reveal lm-reveal-scale lm-delay-3"
                style={{ borderColor: `${accent}88`, color: accent }}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Simpan ke Google Calendar</span>
              </a>
            </div>
          </section>
        )}

        {/* 5. FULL-BLEED GLASS VENUE & INTERACTIVE SCHEDULE SWITCHER */}
        {(hasSection('ceremony') || hasReception) && (
          <section data-lm-sec="events" className="relative overflow-hidden py-16 px-5">
            {venuePhoto && (
              <SafeImage
                src={venuePhoto}
                alt={c.ceremonyVenue || 'Lokasi Pernikahan'}
                className="absolute inset-0 w-full h-full object-cover object-center lm-ken-burns-in"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: venuePhoto
                  ? 'linear-gradient(180deg, rgba(15,16,19,0.88) 0%, rgba(15,16,19,0.56) 45%, rgba(15,16,19,0.92) 100%)'
                  : `linear-gradient(180deg, ${bg} 0%, ${surface} 50%, ${bg} 100%)`,
              }}
            />

            <div className="relative z-10 space-y-6">
              <div className="text-center space-y-1 lm-reveal lm-reveal-down">
                <p className="text-[11px] tracking-[0.2em]" style={{ color: accent }}>
                  Rangkaian Acara
                </p>
                <h2
                  className="text-3xl sm:text-4xl font-medium text-white"
                  style={{ fontFamily: displayFont }}
                >
                  Waktu &amp; Lokasi
                </h2>
              </div>

              {/* Clean segmented tab control (only if both ceremony and reception are active) */}
              {hasSection('ceremony') && hasReception && (
                <div className="flex items-center p-1 rounded-full backdrop-blur-md bg-white/10 border border-white/15 max-w-[280px] mx-auto lm-reveal lm-reveal-scale lm-delay-1">
                  <button
                    type="button"
                    onClick={() => setEventTab('ceremony')}
                    className="flex-1 min-h-[38px] rounded-full text-xs font-medium transition-all duration-300 cursor-pointer"
                    style={
                      activeEventTab === 'ceremony'
                        ? { backgroundColor: accent, color: '#0F1013' }
                        : { color: '#FFFFFF' }
                    }
                  >
                    {c.ceremonyTitle || 'Akad Nikah'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEventTab('reception')}
                    className="flex-1 min-h-[38px] rounded-full text-xs font-medium transition-all duration-300 cursor-pointer"
                    style={
                      activeEventTab === 'reception'
                        ? { backgroundColor: accent, color: '#0F1013' }
                        : { color: '#FFFFFF' }
                    }
                  >
                    {c.receptionTitle || 'Resepsi'}
                  </button>
                </div>
              )}

              {/* Frosted glass venue detail panel */}
              <div className="lm-reveal lm-reveal-tilt lm-delay-2">
                <div
                  key={activeEventTab}
                  className="p-7 rounded-2xl backdrop-blur-lg border border-white/18 text-center space-y-3 lm-fade-panel"
                  style={{ backgroundColor: 'rgba(15,16,19,0.58)' }}
                >
                  {(activeEventTab === 'ceremony' ? c.ceremonyTime : c.receptionTime)?.trim() && (
                    <p className="text-xs tracking-[0.14em] tabular-nums" style={{ color: accent }}>
                      {activeEventTab === 'ceremony' ? c.ceremonyTime : c.receptionTime}
                    </p>
                  )}
                  <h3
                    className="text-2xl font-medium text-white"
                    style={{ fontFamily: displayFont }}
                  >
                    {activeEventTab === 'ceremony'
                      ? c.ceremonyTitle || 'Akad Nikah'
                      : c.receptionTitle || 'Resepsi Pernikahan'}
                  </h3>
                  <p className="text-xs text-white/90">
                    {formatLongDateId(
                      activeEventTab === 'ceremony'
                        ? c.ceremonyDate
                        : c.receptionDate || c.ceremonyDate
                    )}
                  </p>
                  <div className="w-10 h-px mx-auto bg-white/20" />
                  {(activeEventTab === 'ceremony'
                    ? c.ceremonyVenue
                    : c.receptionVenue || c.ceremonyVenue) && (
                    <p className="text-sm font-medium text-white">
                      {activeEventTab === 'ceremony'
                        ? c.ceremonyVenue
                        : c.receptionVenue || c.ceremonyVenue}
                    </p>
                  )}
                  {(activeEventTab === 'ceremony'
                    ? c.ceremonyAddress
                    : c.receptionAddress || c.ceremonyAddress) && (
                    <p className="text-xs leading-relaxed text-white/75 max-w-xs mx-auto">
                      {activeEventTab === 'ceremony'
                        ? c.ceremonyAddress
                        : c.receptionAddress || c.ceremonyAddress}
                    </p>
                  )}

                  {(hasSection('maps') || hasSection('location')) && mapsLink && (
                    <div className="pt-3">
                      <a
                        href={mapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 min-h-[42px] px-6 py-2.5 rounded-full text-xs font-semibold transition-transform hover:scale-[1.03]"
                        style={{ backgroundColor: accent, color: '#0F1013' }}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Buka Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 6. EDITORIAL CHAPTER LOVE STORY */}
        {hasSection('love_story') && storyItems.length > 0 && (
          <section className="px-6 py-16 space-y-10">
            <div className="text-left space-y-1 lm-reveal lm-reveal-left">
              <p className="text-[11px] tracking-[0.2em]" style={{ color: accent }}>
                Kisah Kami
              </p>
              <h2
                className="text-3xl sm:text-4xl font-medium text-white"
                style={{ fontFamily: displayFont }}
              >
                Babak Perjalanan
              </h2>
            </div>

            <div className="divide-y divide-white/12 border-y border-white/12">
              {storyItems.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className={`py-7 grid grid-cols-12 gap-4 items-start lm-reveal ${
                    idx % 2 === 0 ? 'lm-reveal-left' : 'lm-reveal-right'
                  } lm-delay-${Math.min((idx % 5) + 1, 5)}`}
                >
                  <div className="col-span-3">
                    <span
                      className="text-3xl font-medium tabular-nums leading-none"
                      style={{ fontFamily: displayFont, color: accent }}
                    >
                      {pad(idx + 1)}
                    </span>
                    <p className="text-[11px] text-white/55 tabular-nums mt-1.5">{item.year}</p>
                  </div>
                  <div className="col-span-9 space-y-1.5">
                    <h3
                      className="text-xl font-medium text-white leading-snug"
                      style={{ fontFamily: displayFont }}
                    >
                      {item.title}
                    </h3>
                    <p className="text-xs leading-[1.8] text-white/75">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 7. MODERN HORIZONTAL SNAP LOOKBOOK GALLERY */}
        {hasSection('gallery') && galleryItems.length > 0 && (
          <section data-lm-sec="gallery" className="py-14 space-y-5">
            <div className="px-6 flex items-end justify-between gap-3 lm-reveal lm-reveal-down">
              <div>
                <p className="text-[11px] tracking-[0.2em]" style={{ color: accent }}>
                  Galeri Foto
                </p>
                <h2
                  className="text-3xl font-medium text-white"
                  style={{ fontFamily: displayFont }}
                >
                  Momen Pilihan
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs tabular-nums text-white/65">
                  {pad(stripIdx + 1)} / {pad(galleryItems.length)}
                </span>
                <button
                  type="button"
                  onClick={() => scrollStripTo(stripIdx - 1)}
                  aria-label="Geser kiri"
                  className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center text-white/85 hover:bg-white/10 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollStripTo(stripIdx + 1)}
                  aria-label="Geser kanan"
                  className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center text-white/85 hover:bg-white/10 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Horizontal swipe snap lookbook strip */}
            <div
              ref={stripRef}
              onScroll={handleStripScroll}
              className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lm-reveal lm-reveal-right lm-delay-1"
            >
              {galleryItems.map((url, idx) => (
                <button
                  key={`lm-gal-${idx}`}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="shrink-0 w-[82%] aspect-[4/5] rounded-[14px] overflow-hidden snap-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 group"
                  style={{ outlineColor: accent }}
                >
                  <SafeImage
                    src={url}
                    alt={`Galeri ${idx + 1}`}
                    className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>

            {/* Compact thumbnail jump row */}
            <div className="px-6 grid grid-cols-4 gap-2">
              {galleryItems.slice(0, 4).map((url, idx) => (
                <button
                  key={`lm-thumb-${idx}`}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className={`aspect-square rounded-lg overflow-hidden opacity-85 hover:opacity-100 transition-opacity cursor-pointer lm-reveal lm-reveal-scale lm-delay-${Math.min(idx + 1, 5)}`}
                  style={{
                    outline: idx === stripIdx ? `1.5px solid ${accent}` : 'none',
                    outlineOffset: '2px',
                  }}
                >
                  <SafeImage src={url} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 8. FROSTED GLASS RSVP FORM */}
        {hasSection('rsvp') && (
          <section data-lm-sec="rsvp" className="px-5 py-14">
            <div
              className="p-7 rounded-2xl border border-white/15 space-y-6 lm-reveal lm-reveal-tilt"
              style={{ backgroundColor: surface }}
            >
              <div className="text-left space-y-1 lm-reveal lm-reveal-down lm-delay-1">
                <p className="text-[11px] tracking-[0.2em]" style={{ color: accent }}>
                  Konfirmasi Kehadiran
                </p>
                <h2
                  className="text-3xl font-medium text-white"
                  style={{ fontFamily: displayFont }}
                >
                  RSVP
                </h2>
              </div>

              <form onSubmit={handleRsvp} className="space-y-5 text-xs">
                <div className="lm-reveal lm-reveal-left lm-delay-1">
                  <label className="block text-[11px] text-white/60 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Tuliskan nama Anda"
                    className="w-full py-2.5 bg-transparent border-0 border-b border-white/20 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                  />
                </div>
                <div className="lm-reveal lm-reveal-right lm-delay-2">
                  <label className="block text-[11px] text-white/60 mb-1">
                    Nomor WhatsApp (Opsional)
                  </label>
                  <input
                    type="tel"
                    value={rsvpPhone}
                    onChange={(e) => setRsvpPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full py-2.5 bg-transparent border-0 border-b border-white/20 text-sm text-white tabular-nums placeholder:text-white/35 focus:outline-none focus:border-white"
                  />
                </div>

                <div className="lm-reveal lm-reveal-left lm-delay-3">
                  <span className="block text-[11px] text-white/60 mb-2">Kehadiran</span>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-white/[0.06] border border-white/12">
                    <button
                      type="button"
                      onClick={() => setRsvpStatus('attending')}
                      className="min-h-[38px] rounded-full text-xs font-medium transition-all duration-300 cursor-pointer"
                      style={
                        rsvpStatus === 'attending'
                          ? { backgroundColor: accent, color: '#0F1013' }
                          : { color: '#FFFFFF' }
                      }
                    >
                      Hadir
                    </button>
                    <button
                      type="button"
                      onClick={() => setRsvpStatus('not_attending')}
                      className="min-h-[38px] rounded-full text-xs font-medium transition-all duration-300 cursor-pointer"
                      style={
                        rsvpStatus === 'not_attending'
                          ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }
                          : { color: 'rgba(255,255,255,0.75)' }
                      }
                    >
                      Berhalangan
                    </button>
                  </div>
                </div>

                {rsvpStatus === 'attending' && (
                  <div className="flex items-center justify-between py-2 border-b border-white/15 lm-reveal lm-reveal-up lm-delay-3">
                    <span className="text-white/75">Jumlah Tamu</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setRsvpCount((v) => Math.max(1, v - 1))}
                        aria-label="Kurangi tamu"
                        className="w-8 h-8 rounded-full border border-white/25 text-white flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-semibold tabular-nums text-sm">
                        {rsvpCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRsvpCount((v) => Math.min(10, v + 1))}
                        aria-label="Tambah tamu"
                        className="w-8 h-8 rounded-full border border-white/25 text-white flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                <div className="lm-reveal lm-reveal-right lm-delay-4">
                  <label className="block text-[11px] text-white/60 mb-1">
                    Pesan Singkat (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Sampaikan doa atau pesan untuk kami..."
                    className="w-full py-2 bg-transparent border-0 border-b border-white/20 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={rsvpBusy}
                  className="w-full min-h-[44px] py-2.5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-2 transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60 cursor-pointer lm-reveal lm-reveal-scale lm-delay-5"
                  style={{ backgroundColor: accent, color: '#0F1013' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{rsvpBusy ? 'Mengirim...' : 'Kirim Konfirmasi'}</span>
                </button>

                {rsvpFeedback && (
                  <p className="text-center text-xs pt-1 lm-fade-panel" style={{ color: accent }}>
                    {rsvpFeedback}
                  </p>
                )}
              </form>
            </div>
          </section>
        )}

        {/* 9. CLEAN HAIRLINE WISHES STREAM */}
        {hasSection('guestbook') && (
          <section data-lm-sec="wishes" className="px-6 py-14 space-y-7">
            <div className="space-y-1 lm-reveal lm-reveal-down">
              <p className="text-[11px] tracking-[0.2em]" style={{ color: accent }}>
                Doa &amp; Ucapan
              </p>
              <h2
                className="text-3xl font-medium text-white"
                style={{ fontFamily: displayFont }}
              >
                Pesan Hangat
              </h2>
            </div>

            <form
              onSubmit={handleWish}
              className="space-y-4 text-xs pb-6 border-b border-white/12 lm-reveal lm-reveal-left lm-delay-1"
            >
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={wishName}
                  onChange={(e) => setWishName(e.target.value)}
                  placeholder="Nama Anda"
                  className="w-full py-2 bg-transparent border-0 border-b border-white/20 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                />
                <input
                  type="text"
                  value={wishRelation}
                  onChange={(e) => setWishRelation(e.target.value)}
                  placeholder="Sahabat / Keluarga"
                  className="w-full py-2 bg-transparent border-0 border-b border-white/20 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white"
                />
              </div>
              <textarea
                rows={2}
                required
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                placeholder="Tuliskan ucapan & doa restu..."
                className="w-full py-2 bg-transparent border-0 border-b border-white/20 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white resize-none"
              />
              <button
                type="submit"
                disabled={wishBusy}
                className="min-h-[40px] px-6 py-2 rounded-full border text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 hover:bg-white/10"
                style={{ borderColor: `${accent}88`, color: accent }}
              >
                {wishBusy ? 'Mengirim...' : 'Kirim Ucapan'}
              </button>
            </form>

            <div className="divide-y divide-white/10">
              {localWishes.length === 0 ? (
                <p className="text-center text-xs py-6 text-white/55">
                  Jadilah yang pertama menuliskan doa restu.
                </p>
              ) : (
                localWishes.slice(0, 12).map((w, idx) => (
                  <div
                    key={w.id || idx}
                    className={`py-4 space-y-1.5 lm-reveal ${
                      idx % 2 === 0 ? 'lm-reveal-up' : 'lm-reveal-right'
                    } lm-delay-${Math.min((idx % 4) + 1, 4)}`}
                  >
                    <p className="text-xs leading-relaxed text-white/90">{w.message}</p>
                    <p className="text-[11px] text-white/55">
                      <span className="font-medium text-white/85">{w.authorName}</span>
                      {w.relation ? ` · ${w.relation}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* 10. EXPANDABLE DIGITAL GIFT WALLET */}
        {hasSection('gift') && Boolean(c.giftAccounts?.length || c.giftNote) && (
          <section className="px-6 py-12 space-y-5">
            <div className="space-y-2 text-center">
              <p className="text-[11px] tracking-[0.2em] lm-reveal lm-reveal-down" style={{ color: accent }}>
                Tanda Kasih
              </p>
              <h2
                className="text-3xl font-medium text-white lm-reveal lm-reveal-up lm-delay-1"
                style={{ fontFamily: displayFont }}
              >
                Amplop Digital
              </h2>
              <p className="text-xs max-w-xs mx-auto leading-relaxed text-white/70 lm-reveal lm-reveal-up lm-delay-2">
                {c.giftNote ||
                  'Doa restu Anda adalah karunia terbaik bagi kami. Bila berkenan memberi tanda kasih, dapat melalui rekening berikut:'}
              </p>
              {c.giftAccounts?.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGiftExpanded((v) => !v)}
                  className="mt-2 inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full border border-white/20 text-xs font-medium text-white hover:bg-white/10 cursor-pointer lm-reveal lm-reveal-scale lm-delay-3"
                >
                  <Gift className="w-3.5 h-3.5" style={{ color: accent }} />
                  <span>{giftExpanded ? 'Sembunyikan Rekening' : 'Lihat Rekening'}</span>
                </button>
              )}
            </div>

            {c.giftAccounts?.length > 0 && (
              <div
                className="grid transition-[grid-template-rows,opacity] duration-500 ease-out"
                style={{
                  gridTemplateRows: giftExpanded ? '1fr' : '0fr',
                  opacity: giftExpanded ? 1 : 0,
                }}
              >
                <div className="overflow-hidden">
                  <div className="divide-y divide-white/12 border-y border-white/12">
                    {c.giftAccounts.map((acc, idx) => {
                      const key = `${acc.bankName}-${acc.accountNumber}`;
                      const copied = copiedKey === key;
                      return (
                        <div
                          key={key}
                          className={`py-4 flex items-center justify-between gap-3 lm-reveal ${
                            idx % 2 === 0 ? 'lm-reveal-left' : 'lm-reveal-right'
                          } lm-delay-${Math.min((idx % 5) + 1, 5)}`}
                        >
                          <div className="text-left min-w-0">
                            <p className="text-[11px]" style={{ color: accent }}>
                              {acc.bankName}
                            </p>
                            <p className="text-base font-semibold tabular-nums text-white">
                              {acc.accountNumber}
                            </p>
                            <p className="text-xs truncate text-white/65">
                              a.n. {acc.accountHolder}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyText(key, acc.accountNumber)}
                            className="shrink-0 min-h-[38px] px-4 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
                            style={{ borderColor: `${accent}88`, color: accent }}
                          >
                            {copied ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copied ? 'Disalin' : 'Salin'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* 10B. QR CHECK-IN PASS & SHARE */}
        {(hasSection('qrcode') || hasSection('whatsapp_share')) && (
          <section className="px-5 py-10">
            <div
              className="p-7 rounded-2xl border border-white/15 space-y-5 text-center lm-reveal lm-reveal-tilt"
              style={{ backgroundColor: surface }}
            >
              <div className="space-y-1">
                <p className="text-[11px] tracking-[0.2em]" style={{ color: accent }}>
                  Akses Tamu &amp; Bagikan
                </p>
                <h2 className="text-2xl font-medium text-white" style={{ fontFamily: displayFont }}>
                  Tiket Check-In Digital
                </h2>
              </div>

              {hasSection('qrcode') && qrDataUrl && (
                <div className="flex flex-col items-center space-y-2">
                  <div className="p-2.5 rounded-xl bg-white">
                    <img src={qrDataUrl} alt="QR Check-In Tamu" className="w-32 h-32 object-contain" />
                  </div>
                  <p className="text-[11px] flex items-center gap-1.5" style={{ color: accent }}>
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{guestName || 'Tamu Undangan'}</span>
                  </p>
                </div>
              )}

              {hasSection('whatsapp_share') && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <a
                    href={waShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-transform hover:scale-[1.02]"
                    style={{ backgroundColor: accent, color: '#0F1013' }}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Bagikan WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={copyInviteLink}
                    className="min-h-[40px] px-5 py-2 rounded-full border border-white/20 text-xs font-medium text-white inline-flex items-center gap-2 hover:bg-white/10 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Tautan Disalin' : 'Salin Tautan'}</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 11. FULL-BLEED BLUE-HOUR CLOSING SILHOUETTE */}
        {hasSection('closing') && (
          <section className="relative overflow-hidden py-24 px-7 text-center">
            {closingPhoto && (
              <SafeImage
                src={closingPhoto}
                alt={`${c.groomName} & ${c.brideName}`}
                className="absolute inset-0 w-full h-full object-cover object-center lm-ken-burns-out"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: closingPhoto
                  ? 'linear-gradient(180deg, rgba(15,16,19,0.92) 0%, rgba(15,16,19,0.45) 45%, rgba(15,16,19,0.92) 100%)'
                  : `radial-gradient(circle at 50% 45%, ${accent}16 0%, ${bg} 72%)`,
              }}
            />
            <div className="relative z-10 max-w-xs mx-auto space-y-4">
              {c.closingMessage?.trim() && (
                <p className="text-xs leading-[1.85] text-white/85 lm-reveal lm-reveal-up">{c.closingMessage}</p>
              )}
              <div className="w-10 h-px mx-auto lm-reveal lm-reveal-draw-x lm-delay-1" style={{ backgroundColor: accent }} />
              <p className="text-[11px] tracking-[0.2em] lm-reveal lm-reveal-down lm-delay-2" style={{ color: accent }}>
                {c.closingSignature || 'Sampai Jumpa'}
              </p>
              <h2
                className="text-4xl font-medium text-white lm-reveal lm-reveal-scale lm-delay-3"
                style={{ fontFamily: displayFont }}
              >
                {c.groomName} &amp; {c.brideName}
              </h2>
            </div>
          </section>
        )}
      </div>

      {/* Floating translucent bottom navigation dock */}
      <nav
        aria-label="Navigasi Undangan"
        className={`${
          mode === 'public' ? 'fixed' : 'sticky'
        } bottom-3 left-0 right-0 z-30 flex justify-center px-3 pointer-events-none`}
      >
        <div
          className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-white/18 backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
          style={{ backgroundColor: 'rgba(18,20,24,0.82)' }}
        >
          {[
            { id: 'home', icon: Home, label: 'Beranda', show: true },
            { id: 'couple', icon: Heart, label: 'Mempelai', show: hasSection('profiles') },
            { id: 'events', icon: Calendar, label: 'Acara', show: hasSection('ceremony') || hasReception },
            { id: 'gallery', icon: ImageIcon, label: 'Galeri', show: hasSection('gallery') && galleryItems.length > 0 },
            { id: 'wishes', icon: MessageCircle, label: 'Ucapan', show: hasSection('guestbook') || hasSection('rsvp') },
          ]
            .filter((item) => item.show)
            .map(({ id, icon: Icon, label }) => {
            const isActive = activeSec === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                aria-label={label}
                className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer"
                style={{
                  backgroundColor: isActive ? accent : 'transparent',
                  color: isActive ? '#0F1013' : 'rgba(255,255,255,0.85)',
                }}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
          {showMusic && (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer"
              style={{ backgroundColor: `${accent}24`, color: accent }}
            >
              {audioPlaying ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
        </div>
      </nav>

      {/* Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Tutup galeri"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {galleryItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + galleryItems.length) % galleryItems.length);
                }}
                aria-label="Foto sebelumnya"
                className="absolute left-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % galleryItems.length);
                }}
                aria-label="Foto berikutnya"
                className="absolute right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <img
            src={galleryItems[lightboxIdx]}
            alt={`Galeri ${lightboxIdx + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[92vw] object-contain rounded-xl kr-modal-in"
          />
        </div>
      )}
    </div>
  );
};
