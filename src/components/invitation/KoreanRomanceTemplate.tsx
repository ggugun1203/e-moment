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
import { FallingPetalsOverlay, SafeImage } from './TemplateOrnaments';
import { useInvitationShare } from './useInvitationShare';

interface KoreanRomanceProps {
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

const MONTH_NAMES_ID = [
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

const WEEKDAYS_KO = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function parseDateSafe(raw?: string): Date {
  if (!raw) return new Date(Date.now() + 30 * 86400000);
  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) return d;
  return new Date(Date.now() + 30 * 86400000);
}

function formatDotDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y} . ${m} . ${day}`;
}

function formatLongDateId(raw?: string): string {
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

function buildMonthCalendar(targetDate: Date): Array<number | null> {
  const year = targetDate.getFullYear();
  const month = targetDate.getMonth();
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

/** Delicate single-line pressed cosmos botanical stem SVG unique to Korean Romance */
const CosmosStemAccent: React.FC<{ color: string; leafColor: string; className?: string }> = ({
  color,
  leafColor,
  className = 'w-12 h-14',
}) => (
  <svg viewBox="0 0 64 76" fill="none" aria-hidden="true" className={className}>
    <path
      d="M32 72 C32 52 29 36 33 20"
      stroke={leafColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M31 52 C22 48 18 42 15 38"
      stroke={leafColor}
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <path
      d="M31 46 C40 43 45 38 49 34"
      stroke={leafColor}
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <ellipse cx="33" cy="11" rx="4" ry="8" fill={color} fillOpacity="0.26" />
    <ellipse cx="33" cy="29" rx="4" ry="8" fill={color} fillOpacity="0.22" />
    <ellipse cx="24" cy="20" rx="8" ry="4" fill={color} fillOpacity="0.26" />
    <ellipse cx="42" cy="20" rx="8" ry="4" fill={color} fillOpacity="0.22" />
    <ellipse
      cx="26.5"
      cy="13.5"
      rx="3.6"
      ry="7.5"
      fill={color}
      fillOpacity="0.2"
      transform="rotate(-45 26.5 13.5)"
    />
    <ellipse
      cx="39.5"
      cy="13.5"
      rx="3.6"
      ry="7.5"
      fill={color}
      fillOpacity="0.2"
      transform="rotate(45 39.5 13.5)"
    />
    <circle cx="33" cy="20" r="3.4" fill="#E3C79A" />
  </svg>
);

/** Korean wax-seal horizontal hairline divider */
const HanjiHairline: React.FC<{ borderColor: string; accentColor: string }> = ({
  borderColor,
  accentColor,
}) => (
  <div className="flex items-center justify-center gap-3 my-8" aria-hidden="true">
    <span className="h-px w-16 kr-line-draw" style={{ backgroundColor: borderColor }} />
    <span
      className="w-1.5 h-1.5 rotate-45 inline-block transition-transform duration-700"
      style={{ backgroundColor: accentColor, opacity: 0.78 }}
    />
    <span className="h-px w-16 kr-line-draw" style={{ backgroundColor: borderColor }} />
  </div>
);

/** Observes .kr-reveal / .kr-line-draw / .kr-thread-draw elements inside rootRef and adds .kr-in when visible. */
function useKoreanScrollChoreography(
  rootRef: React.RefObject<HTMLDivElement | null>,
  onProgress?: (pct: number) => void,
  onActiveSec?: (secId: string) => void
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const queryAnimEls = () =>
      Array.from(root.querySelectorAll<HTMLElement>('.kr-reveal, .kr-line-draw, .kr-thread-draw'));

    // Find nearest scrollable ancestor first so IntersectionObserver uses the right scroll root
    const ownerDoc = root.ownerDocument || document;
    const ownerWin = ownerDoc.defaultView || window;
    const getScrollHost = (): HTMLElement | Window => {
      let cur: HTMLElement | null = root.parentElement;
      while (cur && cur !== ownerDoc.body && cur !== ownerDoc.documentElement) {
        const style = ownerWin.getComputedStyle(cur);
        if (
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          cur.scrollHeight > cur.clientHeight + 20
        ) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return ownerWin;
    };

    const host = getScrollHost();
    const hostEl = (host as Node)?.nodeType === 1 ? (host as HTMLElement) : null;
    const batchScope: object = hostEl || root;
    const reduceMotion =
      typeof ownerWin !== 'undefined' &&
      ownerWin.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      queryAnimEls().forEach((el) => el.classList.add('kr-in'));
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
          revealElementWithBatch(el, 'kr-in', batchScope, 210, 4);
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
          el.classList.add('kr-in');
        } else if (!el.classList.contains('kr-in')) {
          io.observe(el);
        }
      });
    };
    observeAll();

    // Reveal items already in initial viewport or when scrolled near bottom
    const revealVisible = () => {
      const els = queryAnimEls();
      if (reduceMotion) {
        els.forEach((el) => el.classList.add('kr-in'));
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
        if (el.classList.contains('kr-in')) return;
        const rect = el.getBoundingClientRect();
        if (rect.height === 0 && rect.width === 0) return;
        if (rect.top <= triggerLine || nearBottom) {
          pending.push({ el, top: rect.top, left: rect.left });
        }
      });

      pending.sort((a, b) => (Math.abs(a.top - b.top) > 12 ? a.top - b.top : a.left - b.left));
      pending.forEach(({ el }) => {
        revealElementWithBatch(el, 'kr-in', batchScope, 210, 4);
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

    const handleScroll = () => {
      revealVisible();
      if (onProgress) {
        const rootRect = root.getBoundingClientRect();
        const vh = hostEl ? hostEl.clientHeight : ownerWin.innerHeight;
        const total = Math.max(1, root.scrollHeight - vh);
        const scrolled = hostEl ? Math.max(0, hostEl.scrollTop) : Math.max(0, -rootRect.top);
        onProgress(Math.min(100, Math.max(0, (scrolled / total) * 100)));
      }
      if (onActiveSec) {
        const anchorY = hostEl
          ? hostEl.getBoundingClientRect().top + hostEl.clientHeight * 0.38
          : ownerWin.innerHeight * 0.38;
        let current = 'home';
        for (const id of secIds) {
          const secEl = root.querySelector(`[data-kr-sec="${id}"]`) as HTMLElement | null;
          if (secEl && secEl.getBoundingClientRect().top <= anchorY) {
            current = id;
          }
        }
        onActiveSec(current);
      }
    };

    handleScroll();
    host.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      host.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [rootRef, onProgress, onActiveSec]);
}

export const KoreanRomanceSplash: React.FC<
  Pick<
    KoreanRomanceProps,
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
  const bg = ov.backgroundColor || template.theme.background || '#F9F6F1';
  const surface = ov.surfaceColor || template.theme.surface || '#FFFEFB';
  const primary = ov.primaryColor || template.theme.primary || '#9E7678';
  const secondary = ov.secondaryColor || template.theme.secondary || '#7C8471';
  const text = ov.textColor || template.theme.text || '#2E2826';
  const muted = template.theme.mutedText || '#736863';
  const border = template.theme.border || '#E6DDD4';
  const displayFont =
    ov.displayFont || template.typography.displayFont || '"Cormorant Garamond", Georgia, serif';
  const bodyFont = ov.bodyFont || template.typography.bodyFont || '"Plus Jakarta Sans", sans-serif';

  const hidePhotos = Boolean(c.hidePhotos);
  const weddingDate = useMemo(
    () => parseDateSafe(c.weddingDateIso || c.ceremonyDate),
    [c.weddingDateIso, c.ceremonyDate]
  );
  const coverBackdrop = hidePhotos
    ? ''
    : ov.backgroundImage || template.background.imageUrl || GENERATED_ASSETS.koreanRomanceBg;
  const coverPortrait = hidePhotos ? '' : c.coverPhoto || GENERATED_ASSETS.koreanRomanceCover;
  const showMusic = Boolean(invitation.music?.enabled);
  const viewportClass = mode === 'public' ? 'min-h-[100dvh]' : 'min-h-full';

  return (
    <div
      className={`relative w-full ${viewportClass} overflow-hidden flex flex-col justify-between px-6 py-8`}
      style={{ backgroundColor: bg, color: text, fontFamily: bodyFont }}
    >
      {/* Hanji sunlit paper & sweet-pea backdrop with soft drift */}
      {coverBackdrop && (
        <SafeImage
          src={coverBackdrop}
          alt=""
          eager
          className="absolute inset-0 w-full h-full object-cover object-center opacity-90 pointer-events-none select-none kr-ken-burns"
        />
      )}
      {/* Drifting afternoon window-curtain sunlight veil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-24 -top-12 h-[65%] kr-light-veil"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,250,240,0.65) 0%, rgba(255,250,240,0) 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(249,246,241,0.54) 0%, rgba(249,246,241,0.28) 42%, rgba(249,246,241,0.88) 100%)',
        }}
      />

      {/* Soft drifting sheer petals */}
      <FallingPetalsOverlay
        color={primary}
        secondaryColor={secondary}
        mode={mode === 'public' ? 'fixed' : 'absolute'}
        count={12}
      />

      {/* Top Korean stationery rail */}
      <div className="relative z-20 flex items-center justify-between gap-2 kr-splash-1">
        <div className="text-[11px] tracking-[0.2em]" style={{ color: muted }}>
          <span className="font-medium" style={{ color: primary }}>
            청첩장
          </span>
          <span className="mx-2 opacity-40" aria-hidden="true">
            ·
          </span>
          <span>{c.coverTagline || 'Undangan Pernikahan'}</span>
        </div>
        {showMusic && (
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioPlaying ? 'Jeda musik' : 'Putar musik'}
            className="w-9 h-9 rounded-full flex items-center justify-center border transition-transform duration-300 hover:scale-105 cursor-pointer"
            style={{
              borderColor: border,
              backgroundColor: 'rgba(255,254,251,0.82)',
              color: primary,
            }}
          >
            {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Asymmetric framed Hannam-dong portrait window + vertical date rail */}
      <div className="relative z-20 my-auto py-5 flex flex-col items-center">
        <div className="relative flex items-center justify-center gap-3">
          {/* Vertical editorial date rail */}
          <div
            className="select-none text-[11px] tracking-[0.28em] font-medium tabular-nums kr-splash-2"
            style={{
              color: primary,
              writingMode: 'vertical-rl',
              textOrientation: 'mixed',
            }}
          >
            {formatDotDate(weddingDate)}
          </div>

          {/* Double-hairline Korean atelier portrait frame */}
          <div
            className="relative p-1.5 border kr-splash-arch"
            style={{
              borderColor: `${primary}66`,
              backgroundColor: 'rgba(255,254,251,0.72)',
              borderRadius: '180px 180px 6px 6px',
            }}
          >
            <div
              className="w-48 sm:w-56 aspect-[3/4] overflow-hidden flex flex-col items-center justify-center"
              style={{
                borderRadius: '172px 172px 4px 4px',
                backgroundColor: coverPortrait ? undefined : surface,
              }}
            >
              {coverPortrait ? (
                <SafeImage
                  src={coverPortrait}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover object-top kr-ken-burns"
                />
              ) : (
                <div className="px-4 text-center space-y-2.5">
                  <CosmosStemAccent color={primary} leafColor={secondary} className="w-11 h-12 mx-auto" />
                  <p
                    className="text-4xl font-medium tracking-wider"
                    style={{ fontFamily: displayFont, color: text }}
                  >
                    {(c.groomName || 'R').charAt(0)}
                    <span className="italic font-normal mx-1.5 text-2xl" style={{ color: primary }}>
                      &amp;
                    </span>
                    {(c.brideName || 'S').charAt(0)}
                  </p>
                  <p className="text-[10px] tracking-[0.22em] uppercase" style={{ color: muted }}>
                    {formatDotDate(weddingDate)}
                  </p>
                </div>
              )}
            </div>
            {/* Delicate bottom-right cosmos accent */}
            <div className="absolute -bottom-5 -right-5 pointer-events-none kr-cosmos-sway">
              <CosmosStemAccent color={primary} leafColor={secondary} className="w-12 h-14" />
            </div>
          </div>
        </div>

        {/* Stacked calligraphic Korean editorial names */}
        <div className="mt-7 text-center space-y-1 kr-splash-3">
          <h1
            className="text-4xl sm:text-[46px] font-medium leading-[1.06] tracking-tight"
            style={{ fontFamily: displayFont, color: text, textWrap: 'balance' }}
          >
            {c.groomName}
            <span className="italic font-normal mx-2.5 text-3xl" style={{ color: primary }}>
              &amp;
            </span>
            {c.brideName}
          </h1>
          <p className="text-xs tracking-[0.12em] pt-1" style={{ color: muted }}>
            {c.ceremonyVenue || 'Seoul Garden Pavilion'}
          </p>
        </div>
      </div>

      {/* Bottom guest envelope line & wax-seal CTA button */}
      <div className="relative z-20 flex flex-col items-center gap-4 text-center pt-2">
        <div
          className="w-full max-w-[276px] pt-3 border-t kr-splash-4"
          style={{ borderColor: border }}
        >
          <p className="text-[11px]" style={{ color: muted }}>
            Kepada Yth.
          </p>
          <p className="text-sm font-semibold mt-0.5 truncate" style={{ color: text }}>
            {guestName || 'Tamu Undangan Tercinta'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenInvitation}
          className="min-h-[44px] px-8 py-2.5 rounded-full text-xs font-medium tracking-[0.1em] transition-transform duration-300 hover:scale-[1.03] active:scale-[0.97] cursor-pointer shadow-sm kr-splash-5 kr-btn-sheen"
          style={{
            backgroundColor: primary,
            color: surface,
          }}
        >
          Buka Undangan
        </button>
      </div>
    </div>
  );
};

export const KoreanRomanceExperience: React.FC<KoreanRomanceProps> = ({
  invitation,
  template,
  guestName,
  mode = 'preview',
  wishes,
  onToggleAudio,
  audioPlaying,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const ov = invitation.styleOverrides || {};
  const c = invitation.content;

  const bg = ov.backgroundColor || template.theme.background || '#F9F6F1';
  const surface = ov.surfaceColor || template.theme.surface || '#FFFEFB';
  const primary = ov.primaryColor || template.theme.primary || '#9E7678';
  const secondary = ov.secondaryColor || template.theme.secondary || '#7C8471';
  const text = ov.textColor || template.theme.text || '#2E2826';
  const muted = template.theme.mutedText || '#736863';
  const border = template.theme.border || '#E6DDD4';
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
  const calendarCells = useMemo(() => buildMonthCalendar(weddingDate), [weddingDate]);
  const weddingDay = weddingDate.getDate();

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

  // Gallery & Lightbox
  const hidePhotos = Boolean(c.hidePhotos);
  const galleryItems = useMemo(() => {
    if (hidePhotos) return [];
    return (c.galleryPhotos || []).filter((u) => Boolean(u && u.trim())).slice(0, 8);
  }, [hidePhotos, c.galleryPhotos]);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [giftExpanded, setGiftExpanded] = useState(true);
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

  // Wishes state
  const [wishName, setWishName] = useState(guestName || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishText, setWishText] = useState('');
  const [wishBusy, setWishBusy] = useState(false);
  const [localWishes, setLocalWishes] = useState<WishDoc[]>(wishes);
  useEffect(() => setLocalWishes(wishes), [wishes]);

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
        session: 'Akad & Resepsi',
        message: rsvpMessage.trim(),
      });
      setRsvpFeedback('Terima kasih, konfirmasi kehadiran Anda telah kami catat.');
      setRsvpMessage('');
    } catch (err) {
      setRsvpFeedback(err instanceof Error ? err.message : 'Gagal mengirim RSVP.');
    } finally {
      setRsvpBusy(false);
    }
  };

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
            id: `kr-${Date.now()}`,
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
  useKoreanScrollChoreography(rootRef, setScrollPct, setActiveSec);

  const scrollTo = (secId: string) => {
    setActiveSec(secId);
    const el = rootRef.current?.querySelector(`[data-kr-sec="${secId}"]`) as HTMLElement | null;
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const portraits = resolveCouplePortraits(c, {
    heroVariant: 'korean-romance',
    isDark: template.theme.isDark,
  });
  const groomParentText = formatParentLine('Putra', c.groomFather, c.groomMother);
  const brideParentText = formatParentLine('Putri', c.brideFather, c.brideMother);
  const hasReception =
    hasSection('reception') &&
    Boolean(c.receptionVenue?.trim() || c.receptionTime?.trim() || c.receptionDate?.trim());
  const groomIg = parseInstagram(c.groomInstagram);
  const brideIg = parseInstagram(c.brideInstagram);
  const storyItems = c.loveStory || [];

  const heroCoverPhoto = hidePhotos ? '' : c.coverPhoto || ov.backgroundImage || '';
  const venuePhoto = hidePhotos ? '' : ov.backgroundImage || GENERATED_ASSETS.koreanRomanceVenue;
  const heroBg = hidePhotos ? '' : ov.backgroundImage || GENERATED_ASSETS.koreanRomanceBg;
  const stillLifePhoto = hidePhotos ? '' : GENERATED_ASSETS.koreanRomanceStillLife;
  const pad = (n: number) => String(n).padStart(2, '0');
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
  const gcalUrl = buildGoogleCalendarUrl(
    `Pernikahan ${c.groomName} & ${c.brideName}`,
    weddingDate,
    c.receptionVenue || c.ceremonyVenue || '',
    `Undangan pernikahan ${c.groomFullName || c.groomName} & ${c.brideFullName || c.brideName}`
  );

  return (
    <div
      ref={rootRef}
      className="relative w-full min-h-full overflow-x-clip"
      style={{ backgroundColor: bg, color: text, fontFamily: bodyFont }}
    >
      {/* Delicate hairline reading progress ribbon */}
      <div
        aria-hidden="true"
        className={`${mode === 'public' ? 'fixed' : 'sticky'} top-0 left-0 right-0 h-[2px] z-40 pointer-events-none`}
        style={{ backgroundColor: `${border}66` }}
      >
        <div
          className="h-full transition-[width] duration-150 ease-out"
          style={{ width: `${scrollPct}%`, backgroundColor: primary }}
        />
      </div>

      {/* Subtle drifting Korean cosmos petals */}
      <FallingPetalsOverlay
        color={primary}
        secondaryColor={secondary}
        mode={mode === 'public' ? 'fixed' : 'absolute'}
        count={11}
      />

      {/* Centered Hanji Sheet Container */}
      <div
        className="relative z-10 w-full max-w-[520px] mx-auto pb-28 shadow-[0_0_50px_rgba(46,40,38,0.05)] overflow-hidden"
        style={{ backgroundColor: bg }}
      >
        {/* 1. MAGAZINE LETTERHEAD HERO */}
        <section data-kr-sec="home" className="relative px-6 pt-12 pb-10 text-center overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -left-16 right-0 h-64 kr-light-veil"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255,250,240,0.52) 0%, rgba(255,250,240,0) 70%)',
            }}
          />
          <p className="relative text-[11px] tracking-[0.26em] kr-reveal kr-reveal-down" style={{ color: primary }}>
            우리의 시작
          </p>
          <p className="relative text-xs mt-1 tracking-[0.14em] kr-reveal kr-reveal-up kr-delay-1" style={{ color: muted }}>
            {c.coverTagline || 'The Wedding Invitation'}
          </p>

          <div className="mt-7 relative kr-reveal kr-reveal-scale kr-delay-2">
            {heroCoverPhoto ? (
              <div
                className="aspect-[4/3] w-full overflow-hidden shadow-sm"
                style={{ borderRadius: '6px' }}
              >
                <SafeImage
                  src={heroCoverPhoto}
                  alt={`${c.groomName} & ${c.brideName}`}
                  eager
                  className="w-full h-full object-cover object-top kr-ken-burns"
                />
              </div>
            ) : (
              <div
                className="py-10 px-6 w-full border flex flex-col items-center justify-center gap-2 shadow-sm"
                style={{ borderRadius: '6px', borderColor: border, backgroundColor: surface }}
              >
                <CosmosStemAccent color={primary} leafColor={secondary} className="w-11 h-12" />
                <p
                  className="text-4xl font-medium tracking-widest"
                  style={{ fontFamily: displayFont, color: primary }}
                >
                  {(c.groomName || 'R').charAt(0)} &amp; {(c.brideName || 'S').charAt(0)}
                </p>
              </div>
            )}
            {/* Overlapped bottom-right Korean date stamp */}
            <div
              className="absolute -bottom-3 right-3 px-4 py-1.5 border text-[11px] tracking-[0.18em] tabular-nums shadow-sm kr-reveal kr-reveal-right kr-delay-3"
              style={{
                backgroundColor: surface,
                borderColor: border,
                color: primary,
              }}
            >
              {formatDotDate(weddingDate)}
            </div>
          </div>

          <h1
            className="mt-10 text-4xl sm:text-[44px] font-medium leading-[1.08] kr-reveal kr-reveal-up kr-delay-3"
            style={{ fontFamily: displayFont, color: text, textWrap: 'balance' }}
          >
            {c.groomName}
            <span className="italic font-normal mx-2.5 text-3xl" style={{ color: primary }}>
              &amp;
            </span>
            {c.brideName}
          </h1>
          <p className="text-xs mt-2.5 leading-relaxed max-w-xs mx-auto kr-reveal kr-reveal-up kr-delay-4" style={{ color: muted }}>
            {formatLongDateId(c.ceremonyDate)}
            {c.ceremonyVenue ? ` · ${c.ceremonyVenue}` : ''}
          </p>
        </section>

        {/* 2. FOLDED HANJI LETTER QUOTE */}
        {hasSection('couple_intro') && Boolean(c.openingQuote?.trim() || c.invitationHeadline?.trim()) && (
          <section className="px-6 py-10">
            <div
              className="relative px-7 py-10 border text-center kr-reveal kr-reveal-tilt shadow-[0_12px_36px_rgba(46,40,38,0.04)]"
              style={{ backgroundColor: surface, borderColor: border, borderRadius: '4px' }}
            >
              <div className="absolute -top-6 left-6 pointer-events-none kr-cosmos-sway">
                <CosmosStemAccent color={primary} leafColor={secondary} className="w-11 h-12" />
              </div>
              <p className="text-[11px] tracking-[0.2em] kr-reveal kr-reveal-down kr-delay-1" style={{ color: primary }}>
                초대의 글
              </p>
              {c.openingQuote?.trim() && (
                <blockquote
                  className="mt-5 text-[19px] italic leading-[1.7] kr-reveal kr-reveal-scale kr-delay-1"
                  style={{ fontFamily: displayFont, color: text }}
                >
                  “{c.openingQuote}”
                </blockquote>
              )}
              {c.openingQuote?.trim() && c.openingQuoteSource && (
                <p className="mt-3 text-xs kr-reveal kr-reveal-up kr-delay-2" style={{ color: primary }}>
                  {c.openingQuoteSource}
                </p>
              )}
              {c.openingQuote?.trim() && c.invitationHeadline?.trim() && (
                <HanjiHairline borderColor={border} accentColor={primary} />
              )}
              {c.invitationHeadline?.trim() && (
                <p className="text-xs leading-[1.85] kr-reveal kr-reveal-up kr-delay-3" style={{ color: muted }}>
                  {c.invitationHeadline}
                </p>
              )}
              <p
                className="mt-5 text-sm tracking-[0.3em] kr-reveal kr-reveal-down kr-delay-4"
                style={{ fontFamily: displayFont, color: primary }}
              >
                {(c.groomName || 'R')[0]} · {(c.brideName || 'S')[0]}
              </p>
            </div>
          </section>
        )}

        {/* 3. ALTERNATING INVERTED-ARCH DIPTYCH COUPLE PROFILES */}
        {hasSection('profiles') && (
          <section data-kr-sec="couple" className="px-6 py-12 space-y-12">
            <div className="text-center space-y-1 kr-reveal kr-reveal-down">
              <p className="text-[11px] tracking-[0.24em]" style={{ color: primary }}>
                신랑 · 신부
              </p>
              <h2
                className="text-3xl font-medium"
                style={{ fontFamily: displayFont, color: text }}
              >
                Mempelai Berbahagia
              </h2>
            </div>

            {/* Groom — Arch left, prose right */}
            <div className="grid grid-cols-12 gap-5 items-center">
              <div className="col-span-5 kr-reveal kr-reveal-left">
                <div
                  className="aspect-[3/4] overflow-hidden border p-1 group flex items-center justify-center"
                  style={{
                    borderColor: `${primary}55`,
                    borderRadius: '999px 999px 4px 4px',
                    backgroundColor: surface,
                  }}
                >
                  {portraits.groomPhoto?.trim() ? (
                    <SafeImage
                      src={portraits.groomPhoto}
                      alt={c.groomFullName || c.groomName}
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                      style={{ borderRadius: '999px 999px 2px 2px' }}
                    />
                  ) : (
                    <div className="text-center">
                      <span
                        className="text-4xl font-medium"
                        style={{ fontFamily: displayFont, color: primary }}
                      >
                        {(c.groomName || 'P').charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="col-span-7 text-left space-y-2 kr-reveal kr-reveal-right kr-delay-1">
                <p className="text-[11px] tracking-[0.18em]" style={{ color: secondary }}>
                  Mempelai Pria
                </p>
                <h3
                  className="text-2xl font-semibold leading-tight"
                  style={{ fontFamily: displayFont, color: text }}
                >
                  {c.groomFullName || c.groomName}
                </h3>
                <div className="h-px w-10 kr-line-draw origin-left" style={{ backgroundColor: `${primary}66` }} />
                {c.groomBio && (
                  <p className="text-xs italic leading-relaxed" style={{ color: text }}>
                    {c.groomBio}
                  </p>
                )}
                {hasSection('parents') && groomParentText && (
                  <p className="text-xs leading-relaxed" style={{ color: muted }}>
                    {groomParentText}
                  </p>
                )}
                {groomIg && (
                  <a
                    href={groomIg.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs pt-1 hover:underline transition-opacity hover:opacity-75"
                    style={{ color: primary }}
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{groomIg.handle}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Delicate connector stem */}
            <div className="flex justify-center kr-reveal kr-reveal-scale" aria-hidden="true">
              <span
                className="text-2xl italic"
                style={{ fontFamily: displayFont, color: `${primary}99` }}
              >
                &amp;
              </span>
            </div>

            {/* Bride — Prose left, inverted bottom-arch right */}
            <div className="grid grid-cols-12 gap-5 items-center">
              <div className="col-span-7 text-right space-y-2 kr-reveal kr-reveal-left kr-delay-1">
                <p className="text-[11px] tracking-[0.18em]" style={{ color: secondary }}>
                  Mempelai Wanita
                </p>
                <h3
                  className="text-2xl font-semibold leading-tight"
                  style={{ fontFamily: displayFont, color: text }}
                >
                  {c.brideFullName || c.brideName}
                </h3>
                <div className="h-px w-10 ml-auto kr-line-draw origin-right" style={{ backgroundColor: `${primary}66` }} />
                {c.brideBio && (
                  <p className="text-xs italic leading-relaxed" style={{ color: text }}>
                    {c.brideBio}
                  </p>
                )}
                {hasSection('parents') && brideParentText && (
                  <p className="text-xs leading-relaxed" style={{ color: muted }}>
                    {brideParentText}
                  </p>
                )}
                {brideIg && (
                  <a
                    href={brideIg.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs pt-1 hover:underline transition-opacity hover:opacity-75"
                    style={{ color: primary }}
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>{brideIg.handle}</span>
                  </a>
                )}
              </div>
              <div className="col-span-5 kr-reveal kr-reveal-right">
                <div
                  className="aspect-[3/4] overflow-hidden border p-1 group flex items-center justify-center"
                  style={{
                    borderColor: `${primary}55`,
                    borderRadius: '4px 4px 999px 999px',
                    backgroundColor: surface,
                  }}
                >
                  {portraits.bridePhoto?.trim() ? (
                    <SafeImage
                      src={portraits.bridePhoto}
                      alt={c.brideFullName || c.brideName}
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                      style={{ borderRadius: '2px 2px 999px 999px' }}
                    />
                  ) : (
                    <div className="text-center">
                      <span
                        className="text-4xl font-medium"
                        style={{ fontFamily: displayFont, color: primary }}
                      >
                        {(c.brideName || 'W').charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 4. AUTHENTIC KOREAN PAPER WALL CALENDAR + HAIRLINE COUNTDOWN */}
        {(hasSection('wedding_date') || hasSection('countdown')) && (
          <section className="px-6 py-12">
            <div
              className="px-6 py-9 border-y text-center kr-reveal kr-reveal-tilt"
              style={{ borderColor: border, backgroundColor: surface }}
            >
              <p className="text-[11px] tracking-[0.24em] kr-reveal kr-reveal-down kr-delay-1" style={{ color: primary }}>
                {weddingDate.getFullYear()} · {MONTH_NAMES_ID[weddingDate.getMonth()]}
              </p>
              <p
                className="text-3xl font-medium mt-1 tabular-nums kr-reveal kr-reveal-scale kr-delay-2"
                style={{ fontFamily: displayFont, color: text }}
              >
                {pad(weddingDate.getMonth() + 1)} / {pad(weddingDay)}
              </p>

              {/* Minimal Korean month calendar grid */}
              <div className="grid grid-cols-7 gap-y-2.5 mt-7 text-[11px] kr-reveal kr-reveal-up kr-delay-2">
                {WEEKDAYS_KO.map((w, i) => (
                  <div
                    key={w}
                    className="font-medium pb-1"
                    style={{ color: i === 0 ? primary : muted }}
                  >
                    {w}
                  </div>
                ))}
                {calendarCells.map((day, idx) => {
                  const isTarget = day === weddingDay;
                  return (
                    <div key={`cal-${idx}`} className="flex items-center justify-center h-8">
                      {day !== null && (
                        <span
                          className={`relative w-8 h-8 rounded-full flex items-center justify-center tabular-nums text-xs transition-transform duration-300 ${
                            isTarget ? 'font-semibold kr-heart-ring' : ''
                          }`}
                          style={
                            isTarget
                              ? {
                                  backgroundColor: primary,
                                  color: surface,
                                  boxShadow: `0 0 0 4px ${primary}22`,
                                }
                              : { color: idx % 7 === 0 ? primary : text }
                          }
                        >
                          {day}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Clean unboxed hairline countdown ticker */}
              <div
                className="mt-8 pt-6 border-t grid grid-cols-4 gap-2 text-center"
                style={{ borderColor: border }}
              >
                {[
                  { label: 'Hari', val: countdown.days, tick: false },
                  { label: 'Jam', val: countdown.hours, tick: false },
                  { label: 'Menit', val: countdown.minutes, tick: false },
                  { label: 'Detik', val: countdown.seconds, tick: true },
                ].map((unit, idx) => (
                  <div key={unit.label} className={`kr-reveal kr-reveal-up kr-delay-${Math.min(idx + 1, 5)}`}>
                    <div
                      key={unit.tick ? `sec-${unit.val}` : unit.label}
                      className={`text-2xl sm:text-3xl font-medium tabular-nums ${unit.tick ? 'lm-digit-tick' : ''}`}
                      style={{ fontFamily: displayFont, color: text }}
                    >
                      {pad(unit.val)}
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: muted }}>
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 kr-reveal kr-reveal-scale kr-delay-3">
                <a
                  href={gcalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[40px] px-5 py-2 rounded-full border text-xs font-medium transition-opacity hover:opacity-85"
                  style={{ borderColor: border, color: primary, backgroundColor: bg }}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Simpan ke Google Calendar</span>
                </a>
              </div>
            </div>
          </section>
        )}

        {/* 5. OPEN-AIR TIMELINE ITINERARY SCHEDULE */}
        {(hasSection('ceremony') || hasSection('reception')) && (
          <section data-kr-sec="events" className="px-6 py-12 space-y-8">
            <div className="text-center space-y-1 kr-reveal kr-reveal-down">
              <p className="text-[11px] tracking-[0.24em]" style={{ color: primary }}>
                예식 안내
              </p>
              <h2
                className="text-3xl font-medium"
                style={{ fontFamily: displayFont, color: text }}
              >
                Rangkaian Acara
              </h2>
            </div>

            {/* Venue glasshouse photo banner */}
            {venuePhoto && (
              <div className="aspect-[4/3] overflow-hidden kr-reveal kr-reveal-scale kr-delay-1" style={{ borderRadius: '6px' }}>
                <SafeImage
                  src={venuePhoto}
                  alt={c.ceremonyVenue || 'Lokasi Acara'}
                  className="w-full h-full object-cover object-center kr-ken-burns"
                />
              </div>
            )}

            {/* Two-step editorial timeline directly on hanji paper */}
            <div className="space-y-8 pt-2">
              {hasSection('ceremony') && (
                <div className="grid grid-cols-12 gap-4 items-start pb-6 border-b kr-reveal kr-reveal-left kr-delay-1" style={{ borderColor: border }}>
                  <div className="col-span-3 text-left">
                    <span
                      className="text-xs tracking-[0.14em] tabular-nums"
                      style={{ color: primary }}
                    >
                      01.
                    </span>
                    {c.ceremonyTime?.trim() && (
                      <p className="text-xs mt-1 tabular-nums" style={{ color: muted }}>
                        {c.ceremonyTime}
                      </p>
                    )}
                  </div>
                  <div className="col-span-9 text-left space-y-1.5">
                    <h3
                      className="text-2xl font-medium"
                      style={{ fontFamily: displayFont, color: text }}
                    >
                      {c.ceremonyTitle || 'Akad Nikah'}
                    </h3>
                    <p className="text-xs font-medium" style={{ color: text }}>
                      {formatLongDateId(c.ceremonyDate)}
                    </p>
                    {c.ceremonyVenue?.trim() && (
                      <p className="text-xs font-medium" style={{ color: primary }}>
                        {c.ceremonyVenue}
                      </p>
                    )}
                    {c.ceremonyAddress?.trim() && (
                      <p className="text-xs leading-relaxed" style={{ color: muted }}>
                        {c.ceremonyAddress}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {hasReception && (
                <div className="grid grid-cols-12 gap-4 items-start pb-6 border-b kr-reveal kr-reveal-right kr-delay-2" style={{ borderColor: border }}>
                  <div className="col-span-3 text-left">
                    <span
                      className="text-xs tracking-[0.14em] tabular-nums"
                      style={{ color: primary }}
                    >
                      02.
                    </span>
                    {c.receptionTime?.trim() && (
                      <p className="text-xs mt-1 tabular-nums" style={{ color: muted }}>
                        {c.receptionTime}
                      </p>
                    )}
                  </div>
                  <div className="col-span-9 text-left space-y-1.5">
                    <h3
                      className="text-2xl font-medium"
                      style={{ fontFamily: displayFont, color: text }}
                    >
                      {c.receptionTitle || 'Resepsi Pernikahan'}
                    </h3>
                    <p className="text-xs font-medium" style={{ color: text }}>
                      {formatLongDateId(c.receptionDate || c.ceremonyDate)}
                    </p>
                    {(c.receptionVenue || c.ceremonyVenue) && (
                      <p className="text-xs font-medium" style={{ color: primary }}>
                        {c.receptionVenue || c.ceremonyVenue}
                      </p>
                    )}
                    {(c.receptionAddress || c.ceremonyAddress) && (
                      <p className="text-xs leading-relaxed" style={{ color: muted }}>
                        {c.receptionAddress || c.ceremonyAddress}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {(hasSection('maps') || hasSection('location')) && mapsLink && (
              <div className="text-center kr-reveal kr-reveal-scale kr-delay-3">
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[42px] px-7 py-2.5 rounded-full border text-xs font-medium transition-all duration-300 hover:scale-[1.03] hover:opacity-90"
                  style={{ borderColor: primary, color: primary, backgroundColor: surface }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Lihat Lokasi di Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </section>
        )}

        {/* 6. ALTERNATING SILK-THREAD LOVE STORY CHAPTERS */}
        {hasSection('love_story') && storyItems.length > 0 && (
          <section className="px-6 py-12">
            <div className="text-center space-y-1 mb-10 kr-reveal kr-reveal-up">
              <p className="text-[11px] tracking-[0.24em]" style={{ color: primary }}>
                우리의 이야기
              </p>
              <h2
                className="text-3xl font-medium"
                style={{ fontFamily: displayFont, color: text }}
              >
                Kisah Kami
              </h2>
            </div>

            <div className="relative space-y-9">
              {/* Central animated drawing silk thread */}
              <div
                aria-hidden="true"
                className="absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-px border-l border-dashed kr-thread-draw"
                style={{ borderColor: `${primary}66` }}
              />
              {storyItems.map((item, idx) => {
                const isLeft = idx % 2 === 0;
                return (
                  <div
                    key={item.id || idx}
                    className={`relative grid grid-cols-2 gap-6 items-start kr-reveal ${
                      isLeft ? 'kr-reveal-left' : 'kr-reveal-right'
                    }`}
                  >
                    {/* Delicate diamond silk knot on central line */}
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rotate-45 absolute left-1/2 top-1.5 -translate-x-1/2 border"
                      style={{ backgroundColor: surface, borderColor: primary }}
                    />
                    <div className={isLeft ? 'text-right pr-3' : 'order-2 text-left pl-3'}>
                      <p
                        className="text-xs tracking-[0.16em] tabular-nums"
                        style={{ color: primary }}
                      >
                        {item.year}
                      </p>
                      <h3
                        className="text-xl font-medium mt-0.5 leading-snug"
                        style={{ fontFamily: displayFont, color: text }}
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed mt-1.5" style={{ color: muted }}>
                        {item.description}
                      </p>
                    </div>
                    <div className={isLeft ? '' : 'order-1'} />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 7. ASYMMETRIC SEOUL LOOKBOOK MOSAIC GALLERY */}
        {hasSection('gallery') && galleryItems.length > 0 && (
          <section data-kr-sec="gallery" className="px-6 py-12 space-y-6">
            <div className="text-center space-y-1 kr-reveal kr-reveal-up">
              <p className="text-[11px] tracking-[0.24em]" style={{ color: primary }}>
                사진첩
              </p>
              <h2
                className="text-3xl font-medium"
                style={{ fontFamily: displayFont, color: text }}
              >
                Galeri Kenangan
              </h2>
            </div>

            <div className="space-y-3">
              {/* Lead full-width frame */}
              {galleryItems[0] && (
                <button
                  type="button"
                  onClick={() => setLightboxIdx(0)}
                  className="block w-full aspect-[4/3] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 kr-reveal kr-reveal-scale"
                  style={{ borderRadius: '6px', outlineColor: primary }}
                >
                  <SafeImage
                    src={galleryItems[0]}
                    alt="Galeri 1"
                    className="w-full h-full object-cover object-top transition-transform duration-700 hover:scale-[1.05]"
                  />
                </button>
              )}

              {/* Staggered diptych portraits */}
              <div className="grid grid-cols-2 gap-3 items-start">
                {galleryItems.slice(1).map((url, offset) => {
                  const idx = offset + 1;
                  return (
                    <button
                      key={`kr-gal-${idx}`}
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      className={`block w-full overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 kr-reveal ${
                        offset % 2 === 0 ? 'kr-reveal-left' : 'kr-reveal-right mt-5'
                      } ${offset % 2 === 1 ? 'aspect-[3/4]' : 'aspect-[4/5]'}`}
                      style={{ borderRadius: '6px', outlineColor: primary }}
                    >
                      <SafeImage
                        src={url}
                        alt={`Galeri ${idx + 1}`}
                        className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.05]"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 8. WAX-SEAL UNDERLINE RSVP STATIONERY */}
        {hasSection('rsvp') && (
          <section data-kr-sec="rsvp" className="px-6 py-12">
            <div
              className="px-6 py-9 border kr-reveal kr-reveal-tilt"
              style={{ backgroundColor: surface, borderColor: border, borderRadius: '4px' }}
            >
              <div className="text-center space-y-1 mb-7 kr-reveal kr-reveal-down kr-delay-1">
                <p className="text-[11px] tracking-[0.24em]" style={{ color: primary }}>
                  참석 여부
                </p>
                <h2
                  className="text-3xl font-medium"
                  style={{ fontFamily: displayFont, color: text }}
                >
                  Konfirmasi Kehadiran
                </h2>
              </div>

              <form onSubmit={handleRsvp} className="space-y-5 text-xs kr-reveal kr-reveal-up kr-delay-2">
                <div>
                  <label className="block text-[11px] mb-1" style={{ color: muted }}>
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Tuliskan nama Anda"
                    className="w-full py-2.5 bg-transparent border-0 border-b text-sm focus:outline-none"
                    style={{ borderColor: border, color: text }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] mb-1" style={{ color: muted }}>
                    Nomor WhatsApp (Opsional)
                  </label>
                  <input
                    type="tel"
                    value={rsvpPhone}
                    onChange={(e) => setRsvpPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full py-2.5 bg-transparent border-0 border-b text-sm focus:outline-none tabular-nums"
                    style={{ borderColor: border, color: text }}
                  />
                </div>

                {/* Clean interactive segmented control */}
                <div>
                  <span className="block text-[11px] mb-2" style={{ color: muted }}>
                    Status Kehadiran
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRsvpStatus('attending')}
                      className="min-h-[40px] px-4 py-2 rounded-full border text-xs font-medium transition-colors cursor-pointer"
                      style={
                        rsvpStatus === 'attending'
                          ? { backgroundColor: primary, borderColor: primary, color: surface }
                          : { backgroundColor: 'transparent', borderColor: border, color: text }
                      }
                    >
                      InsyaAllah Hadir
                    </button>
                    <button
                      type="button"
                      onClick={() => setRsvpStatus('not_attending')}
                      className="min-h-[40px] px-4 py-2 rounded-full border text-xs font-medium transition-colors cursor-pointer"
                      style={
                        rsvpStatus === 'not_attending'
                          ? { backgroundColor: secondary, borderColor: secondary, color: surface }
                          : { backgroundColor: 'transparent', borderColor: border, color: text }
                      }
                    >
                      Berhalangan
                    </button>
                  </div>
                </div>

                {rsvpStatus === 'attending' && (
                  <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: border }}>
                    <span style={{ color: muted }}>Jumlah Tamu</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setRsvpCount((v) => Math.max(1, v - 1))}
                        className="w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer"
                        style={{ borderColor: border, color: text }}
                        aria-label="Kurangi jumlah tamu"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-semibold tabular-nums text-sm">
                        {rsvpCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRsvpCount((v) => Math.min(10, v + 1))}
                        className="w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer"
                        style={{ borderColor: border, color: text }}
                        aria-label="Tambah jumlah tamu"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] mb-1" style={{ color: muted }}>
                    Pesan Singkat (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Sampaikan pesan hangat untuk kedua mempelai..."
                    className="w-full py-2 bg-transparent border-0 border-b text-sm focus:outline-none resize-none"
                    style={{ borderColor: border, color: text }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={rsvpBusy}
                  className="w-full min-h-[44px] py-2.5 rounded-full text-xs font-medium tracking-[0.08em] inline-flex items-center justify-center gap-2 transition-opacity disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: primary, color: surface }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{rsvpBusy ? 'Mengirim...' : 'Kirim Konfirmasi'}</span>
                </button>

                {rsvpFeedback && (
                  <p className="text-center text-xs pt-1" style={{ color: secondary }}>
                    {rsvpFeedback}
                  </p>
                )}
              </form>
            </div>
          </section>
        )}

        {/* 9. TAPED HANJI NOTES GUESTBOOK */}
        {hasSection('guestbook') && (
          <section data-kr-sec="wishes" className="px-6 py-12 space-y-8">
            <div className="text-center space-y-1 kr-reveal kr-reveal-down">
              <p className="text-[11px] tracking-[0.24em]" style={{ color: primary }}>
                축하 메시지
              </p>
              <h2
                className="text-3xl font-medium"
                style={{ fontFamily: displayFont, color: text }}
              >
                Doa &amp; Ucapan
              </h2>
            </div>

            <form
              onSubmit={handleWish}
              className="space-y-4 text-xs pb-6 border-b kr-reveal kr-reveal-up kr-delay-1"
              style={{ borderColor: border }}
            >
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={wishName}
                  onChange={(e) => setWishName(e.target.value)}
                  placeholder="Nama Anda"
                  className="w-full py-2 bg-transparent border-0 border-b text-sm focus:outline-none"
                  style={{ borderColor: border, color: text }}
                />
                <input
                  type="text"
                  value={wishRelation}
                  onChange={(e) => setWishRelation(e.target.value)}
                  placeholder="Sahabat / Keluarga"
                  className="w-full py-2 bg-transparent border-0 border-b text-sm focus:outline-none"
                  style={{ borderColor: border, color: text }}
                />
              </div>
              <textarea
                rows={2}
                required
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                placeholder="Tuliskan doa restu untuk kedua mempelai..."
                className="w-full py-2 bg-transparent border-0 border-b text-sm focus:outline-none resize-none"
                style={{ borderColor: border, color: text }}
              />
              <button
                type="submit"
                disabled={wishBusy}
                className="min-h-[40px] px-6 py-2 rounded-full border text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
                style={{ borderColor: primary, color: primary, backgroundColor: surface }}
              >
                {wishBusy ? 'Mengirim...' : 'Kirim Ucapan'}
              </button>
            </form>

            {/* Taped Hanji wish notes */}
            <div className="space-y-5">
              {localWishes.length === 0 ? (
                <p className="text-center text-xs py-6" style={{ color: muted }}>
                  Jadilah yang pertama menuliskan doa restu.
                </p>
              ) : (
                localWishes.slice(0, 12).map((w, idx) => (
                  <div
                    key={w.id || idx}
                    className={`kr-reveal ${
                      idx % 2 === 0 ? 'kr-reveal-left' : 'kr-reveal-right'
                    } kr-delay-${Math.min((idx % 5) + 1, 5)}`}
                  >
                    <div
                      className={`relative px-5 py-4 border transition-all duration-300 hover:rotate-0 hover:-translate-y-0.5 ${
                        idx % 2 === 0 ? '-rotate-[0.7deg]' : 'rotate-[0.7deg]'
                      }`}
                      style={{ backgroundColor: surface, borderColor: border }}
                    >
                      {/* Delicate translucent washi tape strip */}
                      <span
                        aria-hidden="true"
                        className="absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3.5"
                        style={{ backgroundColor: `${primary}28` }}
                      />
                      <p className="text-xs leading-relaxed" style={{ color: text }}>
                        {w.message}
                      </p>
                      <p className="mt-2.5 text-[11px]" style={{ color: muted }}>
                        <strong className="font-semibold" style={{ color: text }}>
                          {w.authorName}
                        </strong>
                        {w.relation ? ` · ${w.relation}` : ''}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* 10. FOLDED SILK ENVELOPE GIFT SECTION */}
        {hasSection('gift') && Boolean(c.giftAccounts?.length || c.giftNote) && (
          <section className="px-6 py-12">
            <div className="text-center space-y-2 mb-6">
              <p className="text-[11px] tracking-[0.24em] kr-reveal kr-reveal-down" style={{ color: primary }}>
                마음 전하실 곳
              </p>
              <h2
                className="text-3xl font-medium kr-reveal kr-reveal-up kr-delay-1"
                style={{ fontFamily: displayFont, color: text }}
              >
                Tanda Kasih
              </h2>
              <p className="text-xs max-w-xs mx-auto leading-relaxed kr-reveal kr-reveal-up kr-delay-2" style={{ color: muted }}>
                {c.giftNote ||
                  'Doa restu Anda merupakan karunia terindah bagi kami. Apabila berkenan memberikan tanda kasih, dapat disampaikan melalui:'}
              </p>
              {c.giftAccounts?.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGiftExpanded((v) => !v)}
                  className="mt-2 inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full border text-xs font-medium cursor-pointer kr-reveal kr-reveal-scale kr-delay-3"
                  style={{ borderColor: border, backgroundColor: surface, color: text }}
                >
                  <Gift className="w-3.5 h-3.5" style={{ color: primary }} />
                  <span>{giftExpanded ? 'Tutup Amplop Digital' : 'Buka Amplop Digital'}</span>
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
                  <div className="divide-y border-y" style={{ borderColor: border }}>
                    {c.giftAccounts.map((acc, idx) => {
                      const key = `${acc.bankName}-${acc.accountNumber}`;
                      const copied = copiedKey === key;
                      return (
                        <div
                          key={key}
                          className={`py-4 flex items-center justify-between gap-3 kr-reveal ${
                            idx % 2 === 0 ? 'kr-reveal-left' : 'kr-reveal-right'
                          } kr-delay-${Math.min((idx % 5) + 1, 5)}`}
                        >
                          <div className="text-left min-w-0">
                            <p className="text-[11px]" style={{ color: primary }}>
                              {acc.bankName}
                            </p>
                            <p className="text-base font-semibold tabular-nums" style={{ color: text }}>
                              {acc.accountNumber}
                            </p>
                            <p className="text-xs truncate" style={{ color: muted }}>
                              a.n. {acc.accountHolder}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyText(key, acc.accountNumber)}
                            className="shrink-0 min-h-[38px] px-4 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
                            style={{ borderColor: primary, color: primary, backgroundColor: surface }}
                          >
                            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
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
          <section className="px-6 py-10">
            <div
              className="px-6 py-8 border text-center space-y-5 kr-reveal kr-reveal-tilt"
              style={{ backgroundColor: surface, borderColor: border, borderRadius: '4px' }}
            >
              <div className="space-y-1">
                <p className="text-[11px] tracking-[0.22em]" style={{ color: primary }}>
                  체크인 · 공유하기
                </p>
                <h2 className="text-2xl font-medium" style={{ fontFamily: displayFont, color: text }}>
                  Tiket Check-In Digital
                </h2>
              </div>

              {hasSection('qrcode') && qrDataUrl && (
                <div className="flex flex-col items-center space-y-2">
                  <div className="p-2.5 bg-white border" style={{ borderColor: border }}>
                    <img src={qrDataUrl} alt="QR Check-In Tamu" className="w-32 h-32 object-contain" />
                  </div>
                  <p className="text-[11px] flex items-center gap-1.5" style={{ color: primary }}>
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
                    className="min-h-[40px] px-5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-2 transition-opacity hover:opacity-90"
                    style={{ backgroundColor: primary, color: surface }}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Bagikan WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={copyInviteLink}
                    className="min-h-[40px] px-5 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                    style={{ borderColor: border, color: text, backgroundColor: bg }}
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Tautan Disalin' : 'Salin Tautan'}</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 11. POETIC HANJI STILL-LIFE CLOSING */}
        {hasSection('closing') && (
          <section className="relative px-6 pt-12 pb-16 text-center overflow-hidden">
            {heroBg && (
              <SafeImage
                src={heroBg}
                alt=""
                className="absolute inset-0 w-full h-full object-cover object-bottom opacity-35 pointer-events-none select-none kr-ken-burns"
              />
            )}
            <div className="relative z-10 max-w-xs mx-auto space-y-4">
              <div className="kr-reveal kr-reveal-scale">
                {stillLifePhoto ? (
                  <div className="w-28 aspect-[3/4] mx-auto overflow-hidden border p-1 kr-letter-float" style={{ borderColor: border, backgroundColor: surface }}>
                    <SafeImage
                      src={stillLifePhoto}
                      alt="Cincin Pernikahan"
                      className="w-full h-full object-cover kr-ken-burns"
                    />
                  </div>
                ) : (
                  <div className="w-20 h-20 mx-auto rounded-full border flex items-center justify-center" style={{ borderColor: `${primary}66`, backgroundColor: surface }}>
                    <CosmosStemAccent color={primary} leafColor={secondary} className="w-10 h-11" />
                  </div>
                )}
              </div>
              {c.closingMessage?.trim() && (
                <p className="text-xs leading-[1.85] kr-reveal kr-reveal-up kr-delay-1" style={{ color: muted }}>
                  {c.closingMessage}
                </p>
              )}
              <HanjiHairline borderColor={border} accentColor={primary} />
              <p className="text-[11px] tracking-[0.2em] kr-reveal kr-reveal-down kr-delay-2" style={{ color: primary }}>
                {c.closingSignature || '감사합니다'}
              </p>
              <h2
                className="text-3xl font-medium kr-reveal kr-reveal-scale kr-delay-3"
                style={{ fontFamily: displayFont, color: text }}
              >
                {c.groomName} &amp; {c.brideName}
              </h2>
            </div>
          </section>
        )}
      </div>

      {/* Delicate Pearl Frosted Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Undangan"
        className={`${
          mode === 'public' ? 'fixed' : 'sticky'
        } bottom-3 left-0 right-0 z-30 flex justify-center px-3 pointer-events-none`}
      >
        <div
          className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border backdrop-blur-md shadow-[0_8px_28px_rgba(46,40,38,0.09)]"
          style={{
            backgroundColor: 'rgba(255,254,251,0.9)',
            borderColor: border,
          }}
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
                  color: isActive ? surface : text,
                  backgroundColor: isActive ? primary : 'transparent',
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
              style={{ backgroundColor: `${primary}18`, color: primary }}
            >
              {audioPlaying ? <Volume2 className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
        </div>
      </nav>

      {/* Gallery Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4"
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
            className="max-h-[85vh] max-w-[92vw] object-contain rounded-lg kr-modal-in"
          />
        </div>
      )}
    </div>
  );
};
