export interface NotificationPrefs {
  enabled: boolean;
  rsvp: boolean;
  wishes: boolean;
  sound: boolean;
}

export interface AppNotificationItem {
  id: string;
  kind: 'rsvp' | 'wish' | 'system';
  title: string;
  body: string;
  url: string;
  createdAt: number;
  read: boolean;
}

const PREFS_STORAGE_KEY = 'emoment_notif_prefs_v1';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: true,
  rsvp: true,
  wishes: true,
  sound: true,
};

let cachedRegistration: ServiceWorkerRegistration | null = null;

export function isServiceWorkerSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator;
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const matchMediaStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const navigatorStandalone = (navigator as unknown as { standalone?: boolean }).standalone === true;
  return matchMediaStandalone || navigatorStandalone;
}

export function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua);
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export function loadNotificationPrefs(): NotificationPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_NOTIFICATION_PREFS };
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      rsvp: typeof parsed.rsvp === 'boolean' ? parsed.rsvp : true,
      wishes: typeof parsed.wishes === 'boolean' ? parsed.wishes : true,
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : true,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isServiceWorkerSupported()) return null;
  // Never register the caching SW on Vite dev servers (avoids stale /node_modules/.vite/deps React mismatches)
  const isDevHost =
    import.meta.env.DEV ||
    window.location.hostname.startsWith('ais-dev-') ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  if (isDevHost) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys.filter((key) => key.startsWith('emoment-')).map((key) => caches.delete(key))
        );
      }
    } catch {
      // Ignore cleanup errors
    }
    return null;
  }

  // Avoid registering on non-HTTPS origins in production
  if (window.location.protocol !== 'https:') return null;

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    cachedRegistration = registration;

    registration.addEventListener('updatefound', () => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          installing.postMessage({ type: 'SKIP_WAITING' });
        }
      });
    });

    return registration;
  } catch {
    return null;
  }
}

export async function getActiveSwRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!isServiceWorkerSupported()) return null;
  if (cachedRegistration) return cachedRegistration;
  try {
    const reg = await navigator.serviceWorker.ready;
    cachedRegistration = reg;
    return reg;
  } catch {
    return null;
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return getNotificationPermission();
  }
}

export function playSoftNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14); // A5
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
    osc.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // Ignore autoplay restriction errors before user gesture
  }
}

export async function showAppNotification(opts: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  playSound?: boolean;
}): Promise<boolean> {
  if (opts.playSound) {
    playSoftNotificationChime();
  }

  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  const safeUrl =
    opts.url && opts.url.startsWith('/') && !opts.url.startsWith('//') ? opts.url : '/';

  try {
    const reg = await getActiveSwRegistration();
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(opts.title, {
        body: opts.body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: opts.tag || `emoment-${Date.now()}`,
        data: { url: safeUrl },
      });
      return true;
    }
  } catch {
    // Fallback to window Notification below
  }

  try {
    const notification = new Notification(opts.title, {
      body: opts.body,
      icon: '/pwa-192x192.png',
      tag: opts.tag || `emoment-${Date.now()}`,
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
