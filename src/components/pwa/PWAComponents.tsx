import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Download,
  Heart,
  MessageSquareHeart,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AppNotificationItem,
  NotificationPrefs,
  getNotificationPermission,
  isIosDevice,
  isNotificationSupported,
  isStandaloneMode,
  requestNotificationPermission,
  showAppNotification,
} from '../../lib/pwa';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[#3E352B] bg-[#1E1B18] px-3.5 py-2 text-xs font-medium text-[#FAF7F2] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#DFBA74] shrink-0" />
      <span>Mode offline aktif — perubahan akan tersimpan saat terhubung kembali.</span>
    </div>
  );
};

interface InstallGuideModalProps {
  open: boolean;
  isIos: boolean;
  onClose: () => void;
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({ open, isIos, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/50 px-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Panduan Pasang Aplikasi e-Moment"
        className="w-full max-w-sm rounded-2xl border border-[#EAE1D3] bg-[#FFFDF9] p-6 text-[#24201C] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png"
              alt="e-Moment"
              className="w-10 h-10 rounded-xl border border-[#E4D9C7]"
            />
            <div>
              <h3 className="font-serif text-lg font-semibold leading-tight">Pasang e-Moment</h3>
              <p className="text-[11px] text-[#756B61]">Akses lebih cepat dari layar utama</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="rounded-lg p-1 text-[#8C8073] hover:bg-[#F4EFE6] hover:text-[#24201C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#4C443C]">
          {isIos ? (
            <>
              <p>Di iPhone / iPad (Safari), ikuti langkah berikut untuk memasang aplikasi:</p>
              <ol className="space-y-2 rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] p-3.5">
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#A67C3D]">1.</span>
                  <span>
                    Ketuk ikon <Share className="inline w-3.5 h-3.5 mx-0.5 text-[#24201C]" />{' '}
                    <strong>Bagikan</strong> di bilah bawah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#A67C3D]">2.</span>
                  <span>
                    Pilih menu <strong>Tambah ke Layar Utama</strong> (<em>Add to Home Screen</em>).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#A67C3D]">3.</span>
                  <span>
                    Ketuk <strong>Tambah</strong>, lalu buka e-Moment dari ikon di layar utama agar notifikasi iOS aktif.
                  </span>
                </li>
              </ol>
            </>
          ) : (
            <>
              <p>Pasang e-Moment sebagai aplikasi layar penuh (tanpa bilah alamat URL):</p>
              <ol className="space-y-2 rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] p-3.5">
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#A67C3D]">1.</span>
                  <span>
                    Ketuk ikon menu <strong>⋮</strong> (Android Chrome) atau ikon instal di bilah alamat desktop.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#A67C3D]">2.</span>
                  <span>
                    Pilih <strong>Instal aplikasi</strong> (bukan <em>Buat pintasan</em>) agar terbuka sebagai aplikasi mandiri tanpa bilah URL.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#A67C3D]">3.</span>
                  <span>
                    Jika ikon sebelumnya masih menampilkan bilah alamat, hapus ikon lama di layar utama lalu pasang ulang lewat tombol ini.
                  </span>
                </li>
              </ol>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-[#1E1B18] py-2.5 text-xs font-semibold text-[#FFFDF9] hover:bg-[#322D28]"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  variant?: 'compact' | 'sidebar' | 'card';
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  onInstalled,
}) => {
  const { canPromptInstall, isInstalled, isIos, isInstalling, promptInstall } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  const handleClick = async () => {
    if (canPromptInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') onInstalled?.();
      return;
    }
    setGuideOpen(true);
  };

  if (variant === 'card') {
    return (
      <>
        <div className="rounded-2xl border border-[#EAE1D3] bg-[#FFFDF9] p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] text-[#A67C3D]">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#24201C]">
                  Aplikasi e-Moment (PWA)
                </h2>
                <p className="text-xs text-[#756B61] mt-0.5 leading-relaxed max-w-md">
                  Pasang e-Moment di layar utama HP atau komputer untuk membuka dasbor lebih cepat, hemat kuota, dan tetap bisa dilihat saat sinyal melemah.
                </p>
              </div>
            </div>
            {isInstalled ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                <Check className="w-3.5 h-3.5" />
                Sudah Terpasang
              </span>
            ) : (
              <button
                type="button"
                disabled={isInstalling}
                onClick={handleClick}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E1B18] px-4 py-2.5 text-xs font-semibold text-[#FFFDF9] transition-colors hover:bg-[#322D28] disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-[#DFBA74]" />
                {isInstalling ? 'Memasang...' : 'Pasang Aplikasi'}
              </button>
            )}
          </div>
          {!isInstalled && isIos && (
            <p className="rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] px-3.5 py-2.5 text-[11px] text-[#5E554B]">
              Pengguna iPhone/iPad: buka lewat Safari, ketuk <strong>Bagikan</strong> lalu pilih <strong>Tambah ke Layar Utama</strong>.
            </p>
          )}
        </div>
        <InstallGuideModal open={guideOpen} isIos={isIos} onClose={() => setGuideOpen(false)} />
      </>
    );
  }

  // Hide compact/sidebar trigger once app is already installed in standalone mode
  if (isInstalled) return null;

  if (variant === 'sidebar') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          disabled={isInstalling}
          className="w-full py-2 px-3 rounded-xl border border-[#3E352B] bg-[#27231F] hover:bg-[#322D28] text-[#EAE2D6] text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          <Download className="w-3.5 h-3.5 text-[#DFBA74]" />
          <span>{isInstalling ? 'Memasang...' : 'Pasang Aplikasi'}</span>
        </button>
        <InstallGuideModal open={guideOpen} isIos={isIos} onClose={() => setGuideOpen(false)} />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={isInstalling}
        title="Pasang e-Moment di perangkat Anda"
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4D9C7] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#24201C] hover:border-[#B8894A] transition-colors disabled:opacity-60"
      >
        <Download className="w-3.5 h-3.5 text-[#A67C3D]" />
        <span className="hidden sm:inline">{isInstalling ? 'Memasang...' : 'Pasang'}</span>
      </button>
      <InstallGuideModal open={guideOpen} isIos={isIos} onClose={() => setGuideOpen(false)} />
    </>
  );
};

interface NotificationSettingsCardProps {
  prefs: NotificationPrefs;
  onChangePrefs: (next: NotificationPrefs) => void;
  onTestSent?: (message: string) => void;
}

export const NotificationSettingsCard: React.FC<NotificationSettingsCardProps> = ({
  prefs,
  onChangePrefs,
  onTestSent,
}) => {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission()
  );
  const [requesting, setRequesting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'info' | 'warn'; text: string } | null>(
    null
  );
  const isIosNotStandalone = isIosDevice() && !isStandaloneMode();

  useEffect(() => {
    setPermission(getNotificationPermission());
  }, []);

  const handleEnable = async () => {
    setFeedback(null);
    if (!isNotificationSupported()) {
      setFeedback({
        type: 'warn',
        text: isIosNotStandalone
          ? 'Di iPhone/iPad, pasang dulu e-Moment ke Layar Utama (Safari → Bagikan → Tambah ke Layar Utama) agar notifikasi tersedia.'
          : 'Browser ini belum mendukung notifikasi sistem. Notifikasi tetap tampil di dalam aplikasi.',
      });
      return;
    }

    setRequesting(true);
    try {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result === 'granted') {
        const next = { ...prefs, enabled: true };
        onChangePrefs(next);
        await showAppNotification({
          title: 'Notifikasi e-Moment Aktif',
          body: 'Anda akan menerima pemberitahuan saat ada RSVP atau ucapan baru.',
          url: '/?nav=rsvp',
          tag: 'emoment-welcome',
          playSound: next.sound,
        });
        setFeedback({
          type: 'ok',
          text: 'Notifikasi berhasil diaktifkan. Kami sudah mengirim pemberitahuan percobaan.',
        });
      } else if (result === 'denied') {
        setFeedback({
          type: 'warn',
          text: 'Izin notifikasi diblokir oleh browser. Klik ikon gembok di bilah alamat untuk mengizinkan Notifikasi, lalu muat ulang halaman.',
        });
      } else {
        setFeedback({
          type: 'info',
          text: 'Permintaan izin ditutup. Anda bisa mengaktifkannya kapan saja dari tombol di atas.',
        });
      }
    } finally {
      setRequesting(false);
    }
  };

  const handleTest = async () => {
    setFeedback(null);
    if (permission !== 'granted') {
      await handleEnable();
      return;
    }
    const sent = await showAppNotification({
      title: 'Tes Notifikasi e-Moment',
      body: 'Contoh: Budi Santoso mengonfirmasi Hadir (2 tamu) pada undangan Anda.',
      url: '/?nav=rsvp',
      tag: `emoment-test-${Date.now()}`,
      playSound: prefs.sound,
    });
    if (sent) {
      const msg = 'Notifikasi tes berhasil dikirim.';
      setFeedback({ type: 'ok', text: msg });
      onTestSent?.(msg);
    } else {
      setFeedback({
        type: 'warn',
        text: 'Browser menolak menampilkan notifikasi. Pastikan mode Jangan Ganggu tidak aktif.',
      });
    }
  };

  const statusLabel =
    permission === 'granted'
      ? 'Aktif'
      : permission === 'denied'
        ? 'Diblokir'
        : permission === 'unsupported'
          ? 'Belum Didukung'
          : 'Belum Aktif';

  const statusClass =
    permission === 'granted'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : permission === 'denied'
        ? 'border-red-200 bg-red-50 text-red-800'
        : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#756B61]';

  return (
    <div className="rounded-2xl border border-[#EAE1D3] bg-[#FFFDF9] p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] text-[#A67C3D]">
            {permission === 'granted' && prefs.enabled ? (
              <Bell className="w-5 h-5" />
            ) : (
              <BellOff className="w-5 h-5 text-[#8C8073]" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-lg font-semibold text-[#24201C]">
                Notifikasi Undangan
              </h2>
              <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium ${statusClass}`}>
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-[#756B61] mt-0.5 leading-relaxed max-w-md">
              Terima pemberitahuan langsung saat tamu mengirim RSVP baru atau ucapan &amp; doa ketika aplikasi dibuka atau berjalan di latar belakang.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permission === 'granted' ? (
            <button
              type="button"
              onClick={handleTest}
              className="rounded-xl border border-[#D8CBB7] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#24201C] hover:border-[#B8894A] transition-colors"
            >
              Kirim Notifikasi Tes
            </button>
          ) : (
            <button
              type="button"
              disabled={requesting}
              onClick={handleEnable}
              className="rounded-xl bg-[#B8894A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9E7339] transition-colors disabled:opacity-60"
            >
              {requesting ? 'Meminta Izin...' : 'Aktifkan Notifikasi'}
            </button>
          )}
        </div>
      </div>

      {isIosNotStandalone && permission !== 'granted' && (
        <div className="rounded-xl border border-[#DFC9A4] bg-[#FAF3E6] px-3.5 py-2.5 text-[11px] text-[#5E4A2C] leading-relaxed">
          Di iPhone/iPad, notifikasi web hanya aktif setelah e-Moment dipasang ke Layar Utama lewat Safari (<strong>Bagikan → Tambah ke Layar Utama</strong>).
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : feedback.type === 'warn'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-[#E6DDD0] bg-[#FAF7F2] text-[#4C443C]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="divide-y divide-[#F0E8DC] border-t border-[#F0E8DC] text-xs">
        {[
          {
            key: 'enabled' as const,
            label: 'Aktifkan pemberitahuan otomatis',
            desc: 'Tampilkan notifikasi pop-up dan notifikasi browser saat ada aktivitas baru.',
          },
          {
            key: 'rsvp' as const,
            label: 'RSVP & konfirmasi kehadiran baru',
            desc: 'Beri tahu setiap kali tamu mengisi status hadir atau berhalangan.',
          },
          {
            key: 'wishes' as const,
            label: 'Ucapan & doa baru',
            desc: 'Beri tahu saat tamu meninggalkan pesan ucapan di undangan.',
          },
          {
            key: 'sound' as const,
            label: 'Nada lembut notifikasi',
            desc: 'Putar suara halus saat notifikasi masuk ketika tab sedang aktif.',
          },
        ].map((item) => {
          const disabled = item.key !== 'enabled' && !prefs.enabled;
          const checked = prefs[item.key];
          return (
            <label
              key={item.key}
              className={`flex items-center justify-between gap-4 py-3 ${
                disabled ? 'opacity-50' : 'cursor-pointer'
              }`}
            >
              <div>
                <p className="font-medium text-[#24201C]">{item.label}</p>
                <p className="text-[11px] text-[#756B61] mt-0.5">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={(e) => onChangePrefs({ ...prefs, [item.key]: e.target.checked })}
                className="h-4 w-4 shrink-0 rounded accent-[#B8894A]"
              />
            </label>
          );
        })}
      </div>

      <p className="text-[11px] text-[#8C8073] leading-relaxed">
        Catatan: notifikasi ini berjalan langsung tanpa layanan pihak ketiga saat dasbor atau aplikasi e-Moment terbuka maupun berada di latar belakang. Notifikasi saat aplikasi ditutup total memerlukan konfigurasi server push (FCM/VAPID).
      </p>
    </div>
  );
};

interface NotificationBellButtonProps {
  items: AppNotificationItem[];
  onMarkAllRead: () => void;
  onOpenItem: (item: AppNotificationItem) => void;
  onOpenSettings: () => void;
}

export const NotificationBellButton: React.FC<NotificationBellButtonProps> = ({
  items,
  onMarkAllRead,
  onOpenItem,
  onOpenSettings,
}) => {
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission()
  );
  const ref = useRef<HTMLDivElement | null>(null);

  const unreadCount = items.filter((i) => !i.read).length;

  useEffect(() => {
    if (!open) return;
    setPermission(getNotificationPermission());
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const handleQuickEnable = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      await showAppNotification({
        title: 'Notifikasi e-Moment Aktif',
        body: 'Siap memberi tahu saat ada RSVP atau ucapan baru.',
        url: '/?nav=rsvp',
        tag: 'emoment-quick-enable',
      });
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifikasi"
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E4D9C7] bg-[#FAF7F2] text-[#4C443C] hover:border-[#B8894A] transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B8894A] px-1 text-[10px] font-semibold text-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : permission === 'default' ? (
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#B8894A]" />
        ) : null}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#EAE1D3] bg-[#FFFDF9] shadow-xl z-40 overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-[#EFE7DA] px-4 py-3">
            <span className="text-xs font-semibold text-[#24201C]">Notifikasi</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A67C3D] hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Tandai dibaca
              </button>
            )}
          </div>

          {permission !== 'granted' && (
            <div className="border-b border-[#EFE7DA] bg-[#FAF3E6] px-4 py-3 space-y-2">
              <p className="text-[11px] leading-relaxed text-[#5E4A2C]">
                {permission === 'denied'
                  ? 'Izin notifikasi browser sedang diblokir. Aktifkan dari pengaturan browser.'
                  : 'Aktifkan notifikasi agar tidak ketinggalan RSVP & ucapan baru.'}
              </p>
              {permission === 'default' && (
                <button
                  type="button"
                  onClick={handleQuickEnable}
                  className="rounded-lg bg-[#1E1B18] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#322D28]"
                >
                  Aktifkan Sekarang
                </button>
              )}
            </div>
          )}

          <div className="max-h-72 overflow-y-auto divide-y divide-[#F0E8DC]">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#8C8073]">
                Belum ada pemberitahuan baru pada sesi ini.
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onOpenItem(item);
                    setOpen(false);
                  }}
                  className={`w-full px-4 py-3 text-left flex items-start gap-2.5 transition-colors hover:bg-[#FAF7F2] ${
                    item.read ? 'opacity-75' : 'bg-[#FFF9F0]'
                  }`}
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E6DDD0] bg-white text-[#A67C3D]">
                    {item.kind === 'rsvp' ? (
                      <Heart className="w-3.5 h-3.5" />
                    ) : item.kind === 'wish' ? (
                      <MessageSquareHeart className="w-3.5 h-3.5" />
                    ) : (
                      <Bell className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#24201C] truncate">{item.title}</p>
                    <p className="text-[11px] text-[#756B61] mt-0.5 line-clamp-2">{item.body}</p>
                    <p className="text-[10px] text-[#9E9386] mt-1">
                      {new Date(item.createdAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  {!item.read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#B8894A]" />
                  )}
                </button>
              ))
            )}
          </div>

          <div className="border-t border-[#EFE7DA] px-4 py-2.5 text-center">
            <button
              type="button"
              onClick={() => {
                onOpenSettings();
                setOpen(false);
              }}
              className="text-[11px] font-medium text-[#756B61] hover:text-[#24201C]"
            >
              Atur preferensi notifikasi &amp; aplikasi
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
