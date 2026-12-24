import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Sparkles } from 'lucide-react';
import { GENERATED_ASSETS } from '../../lib/assets';
import { signInWithGoogle } from '../../lib/firebase';
import { SafeImage } from '../invitation/TemplateOrnaments';
import { BrandLogo } from '../ui/BrandLogo';
import { LegalSlug } from '../../data/legalDocs';

interface AuthScreenProps {
  onOpenSamplePublic: () => void;
  onBackToLanding?: () => void;
  onOpenLegal?: (slug: LegalSlug) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onOpenSamplePublic,
  onBackToLanding,
  onOpenLegal,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk menggunakan akun Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#FAF7F2] grid grid-cols-1 lg:grid-cols-12">
      {/* Compact Sign-in Panel — always visible above the fold on mobile & desktop */}
      <div className="order-1 lg:order-2 lg:col-span-5 flex flex-col justify-center px-6 py-8 sm:p-10 lg:p-12">
        <div className="w-full max-w-sm mx-auto space-y-5">
          <div className="flex items-center justify-between gap-3">
            <BrandLogo size="md" subtitle="Undangan Digital AI" />
            {onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6DCCB] bg-white hover:bg-[#F5EFE6] text-xs font-medium text-[#5E5449] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </button>
            )}
          </div>

          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-6 shadow-xs space-y-5">
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#A67C3D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Studio e-Moment
              </p>
              <h1 className="font-serif text-2xl sm:text-[26px] font-semibold text-[#24201C] leading-snug">
                Masuk ke ruang kerja Anda
              </h1>
              <p className="text-xs sm:text-sm text-[#756B61]">
                Kelola tema, tamu, dan RSVP dalam satu tempat.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleSignIn}
              className="w-full py-3.5 px-5 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-sm font-semibold flex items-center justify-center gap-3 transition-colors shadow-sm disabled:opacity-60"
            >
              <span>{loading ? 'Menghubungkan...' : 'Lanjutkan dengan Google'}</span>
              <ArrowRight className="w-4 h-4 text-[#DFBA74]" />
            </button>

            <button
              type="button"
              onClick={onOpenSamplePublic}
              className="w-full py-2.5 px-4 rounded-xl border border-[#E6DCCB] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#4E453B] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Lihat Contoh Undangan Publik</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#A67C3D]" />
            </button>

            <p className="text-[11px] leading-relaxed text-[#8C8073] text-center pt-1">
              Dengan masuk, Anda menyetujui{' '}
              <a
                href="/ketentuan-layanan"
                onClick={(e) => {
                  if (onOpenLegal) {
                    e.preventDefault();
                    onOpenLegal('ketentuan-layanan');
                  }
                }}
                className="underline hover:text-[#1E1B18]"
              >
                Ketentuan Layanan
              </a>{' '}
              dan{' '}
              <a
                href="/kebijakan-privasi"
                onClick={(e) => {
                  if (onOpenLegal) {
                    e.preventDefault();
                    onOpenLegal('kebijakan-privasi');
                  }
                }}
                className="underline hover:text-[#1E1B18]"
              >
                Kebijakan Privasi
              </a>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Clean Visual Showcase */}
      <div className="order-2 lg:order-1 lg:col-span-7 relative overflow-hidden bg-[#1E1B18] text-[#FAF7F2] flex flex-col justify-end p-8 sm:p-12 min-h-[220px] lg:min-h-[100dvh]">
        <div className="absolute inset-0">
          <SafeImage
            src={GENERATED_ASSETS.weddingCoupleHero}
            alt="Perayaan pernikahan elegan"
            className="w-full h-full object-cover opacity-65"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#181512]/90 via-[#181512]/35 to-transparent" />
        </div>

        <div className="relative z-10 max-w-lg space-y-2.5">
          <p className="text-[11px] tracking-[0.2em] text-[#DFBA74] font-medium uppercase">
            Undangan Pernikahan Digital
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold leading-tight text-white">
            Elegan, personal, dan siap dibagikan.
          </h2>
          <p className="text-xs sm:text-sm text-[#E2D9CC]">
            30+ tema eksklusif · RSVP langsung · Buku tamu digital
          </p>
        </div>
      </div>
    </div>
  );
};
