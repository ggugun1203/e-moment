import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Sparkles } from 'lucide-react';
import { GENERATED_ASSETS } from '../../lib/assets';
import { signInWithGoogle } from '../../lib/firebase';
import { SafeImage } from '../invitation/TemplateOrnaments';
import { BrandLogo } from '../ui/BrandLogo';

interface AuthScreenProps {
  onOpenSamplePublic: () => void;
  onBackToLanding?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onOpenSamplePublic,
  onBackToLanding,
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
    <div className="min-h-screen bg-[#FAF7F2] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Visual Showcase */}
      <div className="lg:col-span-7 relative overflow-hidden bg-[#1E1B18] text-[#FAF7F2] flex flex-col justify-between p-8 sm:p-12 min-h-[360px]">
        <div className="absolute inset-0">
          <SafeImage
            src={GENERATED_ASSETS.weddingCoupleHero}
            alt="Perayaan pernikahan elegan"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#181512] via-[#181512]/55 to-[#181512]/30" />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <BrandLogo size="lg" variant="light" subtitle="Undangan Digital AI" />
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>
          )}
        </div>

        <div className="relative z-10 max-w-xl space-y-4 mt-12">
          <p className="text-xs tracking-[0.22em] text-[#DFBA74] font-medium">
            PLATFORM UNDANGAN PERNIKAHAN DIGITAL AI
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight text-white">
            Undangan digital penuh keanggunan dengan sentuhan AI.
          </h1>
          <p className="text-sm sm:text-base text-[#DDD4C7] leading-relaxed">
            Pilih dari 14+ tema pernikahan modular, sesuaikan setiap bagian secara langsung, kelola tamu &amp; RSVP, serta publikasikan situs undangan personal dalam hitungan menit.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenSamplePublic}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs font-medium backdrop-blur-xs transition-colors"
            >
              <span>Lihat Pratinjau Undangan Publik (/i/rizky-sinta)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-8 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#756B61] hover:text-[#1C1917] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Halaman Utama</span>
            </button>
          )}
          <div>
            <p className="text-xs font-medium text-[#A67C3D] flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4" /> Selamat Datang di Studio e-Moment
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#24201C]">
              Masuk ke ruang kerja undangan Anda
            </h2>
            <p className="text-sm text-[#756B61] mt-2">
              Buat undangan, pantau RSVP langsung, sesuaikan template, dan kelola buku tamu digital Anda secara aman dengan Autentikasi Google.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleSignIn}
            className="w-full py-3.5 px-5 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-sm font-semibold flex items-center justify-center gap-3 transition-colors shadow-sm disabled:opacity-60"
          >
            <span>{loading ? 'Menghubungkan ke Google...' : 'Lanjutkan dengan Google'}</span>
            <ArrowRight className="w-4 h-4 text-[#DFBA74]" />
          </button>

          <div className="pt-4 border-t border-[#EAE1D3] grid grid-cols-3 gap-3 text-center text-xs">
            <div>
              <p className="font-serif text-lg font-semibold text-[#24201C]">10+</p>
              <p className="text-[#756B61]">Tema Modular</p>
            </div>
            <div>
              <p className="font-serif text-lg font-semibold text-[#24201C]">20</p>
              <p className="text-[#756B61]">Bagian Kustom</p>
            </div>
            <div>
              <p className="font-serif text-lg font-semibold text-[#24201C]">Langsung</p>
              <p className="text-[#756B61]">RSVP &amp; Ucapan</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
