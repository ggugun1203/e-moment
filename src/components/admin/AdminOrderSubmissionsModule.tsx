import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  OrderSubmissionDoc,
  OrderSubmissionStatus,
  PlatformSettingDoc,
  UserProfile,
} from '../../types';
import {
  adminCreateInvitationFromOrder,
  adminDeleteOrderSubmission,
  adminFetchOrderSubmissions,
  adminUpdateOrderSubmissionStatus,
} from '../../services/firestoreService';

interface AdminOrderSubmissionsModuleProps {
  actor: UserProfile;
  platformSettings: PlatformSettingDoc;
  onOpenPublicSlug: (slug: string) => void;
  onRefreshParent: () => Promise<void>;
}

const STATUS_META: Record<
  OrderSubmissionStatus,
  { label: string; badgeClass: string }
> = {
  new: { label: 'Baru Masuk', badgeClass: 'bg-amber-50 border-amber-200 text-amber-800' },
  processing: { label: 'Diproses', badgeClass: 'bg-blue-50 border-blue-200 text-blue-800' },
  preview_sent: { label: 'Preview Terkirim', badgeClass: 'bg-violet-50 border-violet-200 text-violet-800' },
  completed: { label: 'Selesai', badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
  cancelled: { label: 'Dibatalkan', badgeClass: 'bg-stone-100 border-stone-300 text-stone-600' },
};

const CHANNEL_LABELS: Record<OrderSubmissionDoc['channel'], string> = {
  shopee: 'Shopee',
  tokopedia: 'Tokopedia',
  whatsapp: 'WhatsApp',
  other: 'Lainnya',
};

export const AdminOrderSubmissionsModule: React.FC<AdminOrderSubmissionsModuleProps> = ({
  actor,
  platformSettings,
  onOpenPublicSlug,
  onRefreshParent,
}) => {
  const siteDomain = (platformSettings.baseDomain || 'e-moment.web.id')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const formUrl = `https://${siteDomain}/form-order`;

  const [orders, setOrders] = useState<OrderSubmissionDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderSubmissionStatus>('all');
  const [search, setSearch] = useState('');
  const [adminNoteDraft, setAdminNoteDraft] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminFetchOrderSubmissions();
      setOrders(list);
      setSelectedId((prev) => prev || list[0]?.id || null);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memuat daftar pesanan form order.'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.groomName.toLowerCase().includes(q) ||
        o.brideName.toLowerCase().includes(q) ||
        o.buyerWhatsapp.toLowerCase().includes(q) ||
        o.templateName.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedId) || filteredOrders[0] || null,
    [orders, selectedId, filteredOrders]
  );

  useEffect(() => {
    setAdminNoteDraft(selectedOrder?.adminNote || '');
  }, [selectedOrder?.id, selectedOrder?.adminNote]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      showToast('error', 'Gagal menyalin ke clipboard.');
    }
  };

  const handleStatusChange = async (order: OrderSubmissionDoc, nextStatus: OrderSubmissionStatus) => {
    setBusyId(order.id);
    try {
      await adminUpdateOrderSubmissionStatus(order.id, {
        status: nextStatus,
        adminNote: adminNoteDraft,
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, status: nextStatus, adminNote: adminNoteDraft } : o
        )
      );
      showToast('success', `Status pesanan diperbarui ke "${STATUS_META[nextStatus].label}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal memperbarui status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateInvitation = async (order: OrderSubmissionDoc) => {
    setBusyId(order.id);
    try {
      const inv = await adminCreateInvitationFromOrder(order, actor.uid);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status: 'processing', linkedInvitationId: inv.id, linkedSlug: inv.slug }
            : o
        )
      );
      await onRefreshParent();
      showToast(
        'success',
        `Proyek undangan "${inv.title}" berhasil dibuat (/i/${inv.slug})!`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal membuat proyek undangan dari pesanan.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOrder = async (order: OrderSubmissionDoc) => {
    setBusyId(order.id);
    try {
      await adminDeleteOrderSubmission(order.id);
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      if (selectedId === order.id) setSelectedId(null);
      showToast('success', `Pesanan ${order.orderNumber} telah dihapus.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menghapus pesanan.');
    } finally {
      setBusyId(null);
    }
  };

  const shopeeAutoReplyTemplate = [
    'Halo Kak, terima kasih sudah order undangan digital di toko kami.',
    'Silakan kirimkan alamat email aktif Kakak, atau langsung isi data mempelai, jadwal acara, dan foto melalui formulir resmi berikut:',
    formUrl,
    '',
    'Jangan lupa cantumkan Nomor Pesanan Shopee Kakak di dalam form ya. Setelah data masuk, tim kami segera kirimkan link preview untuk dicek dan revisi gratis. Terima kasih.',
  ].join('\n');

  const newCount = orders.filter((o) => o.status === 'new').length;

  return (
    <div className="space-y-5">
      {/* Header & Quick Share Bar */}
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#E6DCCB] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9E7339] flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Pesanan Marketplace · Form Order Pembeli</span>
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[#1E1B18] mt-1">
              Inbox Form Order Shopee &amp; Tokopedia
              {newCount > 0 && (
                <span className="ml-2 text-xs font-sans font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 align-middle">
                  {newCount} Baru
                </span>
              )}
            </h2>
            <p className="text-xs text-[#665C52] mt-0.5">
              Kelola data pembeli yang mengisi <strong>/form-order</strong> dan buat proyek undangan jadi dalam 1 klik.
            </p>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-[#DFD3C1] bg-white hover:bg-[#F3ECE1] text-xs font-semibold text-[#1E1B18] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl bg-[#FAF4E8] border border-[#E6D6BC] p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#8E652B]">
                Link Form Order Pembeli
              </p>
              <p className="text-xs font-mono text-[#1E1B18] truncate mt-0.5">{formUrl}</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('form_url', formUrl)}
              className="px-3 py-1.5 rounded-lg bg-[#1E1B18] text-[#DFBA74] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
            >
              {copiedKey === 'form_url' ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Tersalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Salin Link
                </>
              )}
            </button>
          </div>

          <div className="rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#595047]">
                Template Balasan Chat Shopee / Tokopedia
              </p>
              <p className="text-xs text-[#665C52] truncate mt-0.5">
                Siap tempel ke Auto-Reply Chat setelah pembeli checkout
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('chat_tpl', shopeeAutoReplyTemplate)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#DFD3C1] text-[#1E1B18] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
            >
              {copiedKey === 'chat_tpl' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" /> Tersalin
                </>
              ) : (
                <>
                  <MessageSquare className="w-3.5 h-3.5 text-[#9E7339]" /> Salin Chat
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-medium border ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Filter & Main Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <aside className="xl:col-span-5 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'new', 'processing', 'preview_sent', 'completed', 'cancelled'] as const).map(
              (st) => {
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#1E1B18] border-[#1E1B18] text-[#DFBA74]'
                        : 'bg-white border-[#E4D9C7] text-[#595047] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    {st === 'all' ? `Semua (${orders.length})` : STATUS_META[st].label}
                  </button>
                );
              }
            )}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8C8073] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. pesanan, nama mempelai, WA..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E4D9C7] bg-white text-xs"
            />
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-[#756B61]">Memuat pesanan...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#756B61] space-y-1">
              <p className="font-semibold text-[#4A4138]">Belum ada pesanan masuk.</p>
              <p>Bagikan link /form-order ke pembeli setelah checkout.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {filteredOrders.map((ord) => {
                const active = selectedOrder?.id === ord.id;
                const stMeta = STATUS_META[ord.status] || STATUS_META.new;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => setSelectedId(ord.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all space-y-1.5 ${
                      active
                        ? 'bg-[#1E1B18] border-[#1E1B18] text-white'
                        : 'bg-white border-[#EAE1D3] text-[#24201C] hover:border-[#C69C5D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-sm font-semibold truncate">
                        {ord.groomName} &amp; {ord.brideName}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                          active ? 'bg-[#DFBA74]/20 border-[#DFBA74]/40 text-[#DFBA74]' : stMeta.badgeClass
                        }`}
                      >
                        {stMeta.label}
                      </span>
                    </div>
                    <div
                      className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] ${
                        active ? 'text-[#C8BEB2]' : 'text-[#756B61]'
                      }`}
                    >
                      <span className="font-semibold">{CHANNEL_LABELS[ord.channel]}</span>
                      <span>·</span>
                      <span className="font-mono">{ord.orderNumber}</span>
                    </div>
                    <p
                      className={`text-[10.5px] truncate ${
                        active ? 'text-[#A89E92]' : 'text-[#8C8073]'
                      }`}
                    >
                      {ord.templateName} · {ord.packageName}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Detail Panel */}
        <section className="xl:col-span-7 bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-5 space-y-5">
          {!selectedOrder ? (
            <div className="py-16 text-center text-xs text-[#756B61]">
              Pilih salah satu pesanan di sebelah kiri untuk melihat detail lengkap.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFE7DA] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9E7339]">
                    {CHANNEL_LABELS[selectedOrder.channel]} · {selectedOrder.orderNumber} · {selectedOrder.packageName}
                  </p>
                  <h3 className="font-serif text-2xl font-semibold text-[#1E1B18] mt-0.5">
                    {selectedOrder.groomName} &amp; {selectedOrder.brideName}
                  </h3>
                  <p className="text-xs text-[#665C52] mt-0.5">
                    Tema: <strong>{selectedOrder.templateName}</strong> · WA:{' '}
                    <span className="font-mono">{selectedOrder.buyerWhatsapp}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedOrder.linkedSlug ? (
                    <button
                      type="button"
                      onClick={() => onOpenPublicSlug(selectedOrder.linkedSlug!)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Buka /i/{selectedOrder.linkedSlug}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === selectedOrder.id}
                      onClick={() => handleCreateInvitation(selectedOrder)}
                      className="px-4 py-2 rounded-xl bg-[#1E1B18] hover:bg-[#322C27] text-[#DFBA74] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      {busyId === selectedOrder.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <PlusCircle className="w-3.5 h-3.5" />
                      )}
                      <span>Buat Proyek Undangan</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === selectedOrder.id}
                    onClick={() => handleDeleteOrder(selectedOrder)}
                    className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700"
                    title="Hapus pesanan"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Status & Admin Note */}
              <div className="rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#4A4138] mr-1">Ubah Status:</span>
                  {(Object.keys(STATUS_META) as OrderSubmissionStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={busyId === selectedOrder.id}
                      onClick={() => handleStatusChange(selectedOrder, st)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        selectedOrder.status === st
                          ? 'bg-[#1E1B18] border-[#1E1B18] text-[#DFBA74]'
                          : 'bg-white border-[#DFD3C1] text-[#595047]'
                      }`}
                    >
                      {STATUS_META[st].label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={adminNoteDraft}
                    onChange={(e) => setAdminNoteDraft(e.target.value)}
                    placeholder="Catatan internal admin (mis. menunggu revisi foto)..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#DFD3C1] bg-white"
                  />
                  <button
                    type="button"
                    disabled={busyId === selectedOrder.id}
                    onClick={() => handleStatusChange(selectedOrder, selectedOrder.status)}
                    className="px-3 py-1.5 rounded-lg bg-[#B8894A] text-white font-semibold shrink-0"
                  >
                    Simpan Catatan
                  </button>
                </div>
              </div>

              {/* Couple & Event Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-[#EAE1D3] p-3.5 space-y-1">
                  <p className="font-bold text-[#8E652B] flex items-center gap-1">
                    <Heart className="w-3 h-3" /> Mempelai Pria
                  </p>
                  <p className="font-semibold text-[#1E1B18]">{selectedOrder.groomFullName}</p>
                  <p className="text-[#665C52]">
                    Putra dari {selectedOrder.groomFather || '-'} &amp; {selectedOrder.groomMother || '-'}
                  </p>
                  {selectedOrder.groomInstagram && <p className="text-[#756B61]">IG: {selectedOrder.groomInstagram}</p>}
                </div>

                <div className="rounded-xl border border-[#EAE1D3] p-3.5 space-y-1">
                  <p className="font-bold text-[#8E652B] flex items-center gap-1">
                    <Heart className="w-3 h-3" /> Mempelai Wanita
                  </p>
                  <p className="font-semibold text-[#1E1B18]">{selectedOrder.brideFullName}</p>
                  <p className="text-[#665C52]">
                    Putri dari {selectedOrder.brideFather || '-'} &amp; {selectedOrder.brideMother || '-'}
                  </p>
                  {selectedOrder.brideInstagram && <p className="text-[#756B61]">IG: {selectedOrder.brideInstagram}</p>}
                </div>

                <div className="rounded-xl border border-[#EAE1D3] p-3.5 space-y-1 sm:col-span-2">
                  <p className="font-bold text-[#8E652B]">Jadwal &amp; Lokasi</p>
                  <p className="text-[#1E1B18]">
                    <strong>Akad:</strong> {selectedOrder.ceremonyDate} · {selectedOrder.ceremonyTime} —{' '}
                    {selectedOrder.ceremonyVenue}
                  </p>
                  <p className="text-[#665C52]">{selectedOrder.ceremonyAddress}</p>
                  {selectedOrder.receptionVenue && (
                    <p className="text-[#1E1B18] pt-1">
                      <strong>Resepsi:</strong> {selectedOrder.receptionDate || selectedOrder.ceremonyDate} ·{' '}
                      {selectedOrder.receptionTime || selectedOrder.ceremonyTime} — {selectedOrder.receptionVenue}
                    </p>
                  )}
                  {selectedOrder.mapsUrl && (
                    <a
                      href={selectedOrder.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#9E7339] font-semibold underline pt-1"
                    >
                      Buka Titik Google Maps <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Extras */}
              <div className="space-y-3 text-xs">
                {(selectedOrder.musicRequest || selectedOrder.openingQuote || selectedOrder.notes) && (
                  <div className="rounded-xl border border-[#EAE1D3] p-3.5 space-y-1.5">
                    {selectedOrder.musicRequest && (
                      <p>
                        <strong>Request Lagu:</strong> {selectedOrder.musicRequest}
                      </p>
                    )}
                    {selectedOrder.openingQuote && (
                      <p>
                        <strong>Kutipan/Ayat:</strong> {selectedOrder.openingQuote}
                      </p>
                    )}
                    {selectedOrder.notes && (
                      <p>
                        <strong>Catatan Pembeli:</strong> {selectedOrder.notes}
                      </p>
                    )}
                  </div>
                )}

                {selectedOrder.giftAccounts?.length > 0 && (
                  <div className="rounded-xl border border-[#EAE1D3] p-3.5 space-y-1">
                    <p className="font-bold text-[#8E652B]">Amplop Digital</p>
                    {selectedOrder.giftAccounts.map((g, i) => (
                      <p key={i} className="font-mono text-[#1E1B18]">
                        {g.bankName} — {g.accountNumber} ({g.accountHolder})
                      </p>
                    ))}
                  </div>
                )}

                {/* Uploaded Photos */}
                <div className="rounded-xl border border-[#EAE1D3] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-[#8E652B] flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" /> Foto Undangan
                    </p>
                    {selectedOrder.hidePhotos && (
                      <span className="px-2 py-0.5 rounded-md bg-stone-100 border border-stone-300 text-stone-700 text-[10px] font-bold">
                        Mode Tanpa Foto (Monogram)
                      </span>
                    )}
                  </div>
                  {selectedOrder.hidePhotos ? (
                    <p className="text-[11px] text-[#665C52]">
                      Pembeli memilih opsi <strong>Undangan Tanpa Foto</strong>. Proyek undangan yang dibuat otomatis mengaktifkan mode tipografi &amp; menonaktifkan galeri.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2.5">
                        {[
                          { label: 'Sampul', url: selectedOrder.coverPhoto },
                          { label: 'Pria', url: selectedOrder.groomPhoto },
                          { label: 'Wanita', url: selectedOrder.bridePhoto },
                          ...(selectedOrder.galleryPhotos || []).map((u, idx) => ({
                            label: `Galeri ${idx + 1}`,
                            url: u,
                          })),
                        ]
                          .filter((p) => Boolean(p.url))
                          .map((p, i) => (
                            <a
                              key={`${p.url}-${i}`}
                              href={p.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group relative block"
                              title={`Buka ${p.label}`}
                            >
                              <img
                                src={p.url}
                                alt={p.label}
                                className="w-20 h-24 rounded-lg object-cover border border-[#DFD3C1]"
                              />
                              <span className="absolute bottom-1 left-1 right-1 bg-black/65 text-white text-[9px] text-center rounded py-0.5">
                                {p.label}
                              </span>
                            </a>
                          ))}
                      </div>
                      {!selectedOrder.coverPhoto &&
                        !selectedOrder.groomPhoto &&
                        !selectedOrder.bridePhoto &&
                        (!selectedOrder.galleryPhotos || selectedOrder.galleryPhotos.length === 0) && (
                          <p className="text-[11px] text-[#756B61]">
                            {selectedOrder.photoDriveLink
                              ? 'Foto dilampirkan lewat Google Drive. Proyek dibuat dalam Mode Tanpa Foto sementara sampai Anda mengunggahnya di Editor.'
                              : 'Pembeli belum mengunggah foto. Proyek otomatis memakai Mode Tanpa Foto (tanpa foto stok orang lain).'}
                          </p>
                        )}
                      {selectedOrder.photoDriveLink && (
                        <a
                          href={selectedOrder.photoDriveLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#9E7339] font-semibold underline"
                        >
                          Buka Folder Foto Google Drive <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
