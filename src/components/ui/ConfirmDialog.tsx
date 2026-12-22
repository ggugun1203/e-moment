import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger' | 'warning' | 'success';
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  tone = 'default',
  busy = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const iconWrapClass =
    tone === 'danger'
      ? 'bg-rose-50 text-rose-600 border-rose-200'
      : tone === 'warning'
        ? 'bg-amber-50 text-amber-600 border-amber-200'
        : tone === 'success'
          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
          : 'bg-[#FBF6EC] text-[#B8894A] border-[#E8D8BC]';

  const confirmBtnClass =
    tone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : tone === 'success'
        ? 'bg-[#2F7D57] hover:bg-[#266747] text-white'
        : 'bg-[#1E1B18] hover:bg-[#322D28] text-white';

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        className="w-full max-w-md bg-[#FFFDF9] border border-[#E6DCCB] rounded-2xl shadow-2xl overflow-hidden animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconWrapClass}`}
              >
                {tone === 'danger' || tone === 'warning' ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : tone === 'success' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <Info className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h3
                  id="confirm-dialog-title"
                  className="font-serif text-lg font-semibold text-[#24201C] leading-snug"
                >
                  {title}
                </h3>
                <p className="text-xs sm:text-sm text-[#6F655B] leading-relaxed mt-1.5">
                  {description}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              aria-label="Tutup dialog konfirmasi"
              className="p-1.5 rounded-lg text-[#8C8073] hover:text-[#24201C] hover:bg-[#F4EFE6] disabled:opacity-40 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3.5 sm:px-6 bg-[#FAF7F2] border-t border-[#ECE2D4] flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[#DFD4C2] bg-white text-xs font-medium text-[#4D443B] hover:border-[#B8894A] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors disabled:opacity-60 ${confirmBtnClass}`}
          >
            {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
