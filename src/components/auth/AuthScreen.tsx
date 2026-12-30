import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Sparkles,
  User,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../../lib/assets';
import {
  formatFirebaseAuthError,
  registerWithEmail,
  resetPasswordByEmail,
  signInWithEmail,
  signInWithGoogle,
} from '../../lib/firebase';
import { SafeImage } from '../invitation/TemplateOrnaments';
import { BrandLogo } from '../ui/BrandLogo';
import { LegalSlug } from '../../data/legalDocs';

interface AuthScreenProps {
  onOpenSamplePublic: () => void;
  onBackToLanding?: () => void;
  onOpenLegal?: (slug: LegalSlug) => void;
}

type AuthMode = 'login' | 'register' | 'reset';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onOpenSamplePublic,
  onBackToLanding,
  onOpenLegal,
}) => {
  const [mode, setMode] = useState<AuthMode>('register');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    setInfo(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Mohon masukkan alamat email yang valid.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await resetPasswordByEmail(trimmedEmail);
        setInfo(
          `Link atur ulang kata sandi telah dikirim ke ${trimmedEmail}. Silakan cek kotak masuk atau folder spam Anda.`
        );
      } catch (err) {
        setError(formatFirebaseAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'register') {
      const trimmedName = displayName.trim();
      if (trimmedName.length < 2) {
        setError('Mohon isi nama lengkap Anda (minimal 2 karakter).');
        return;
      }
      if (password.length < 6) {
        setError('Kata sandi minimal 6 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Konfirmasi kata sandi tidak sama.');
        return;
      }

      setLoading(true);
      try {
        await registerWithEmail({
          displayName: trimmedName,
          email: trimmedEmail,
          password,
        });
        setPassword('');
        setConfirmPassword('');
      } catch (err) {
        setError(formatFirebaseAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Login mode
    if (!password) {
      setError('Mohon masukkan kata sandi Anda.');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmail(trimmedEmail, password);
      setPassword('');
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const isBusy = loading || googleLoading;

  return (
    <div className="min-h-[100dvh] bg-[#FAF7F2] grid grid-cols-1 lg:grid-cols-12">
      {/* Sign-in / Register Panel */}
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

          <div className="bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-[#A67C3D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Studio e-Moment
              </p>
              <h1 className="font-serif text-2xl sm:text-[26px] font-semibold text-[#24201C] leading-snug">
                {mode === 'register'
                  ? 'Daftar akun baru'
                  : mode === 'reset'
                    ? 'Atur ulang kata sandi'
                    : 'Masuk ke ruang kerja'}
              </h1>
              <p className="text-xs sm:text-sm text-[#756B61]">
                {mode === 'register'
                  ? 'Buat akun dengan email atau Google untuk mulai mendesain.'
                  : mode === 'reset'
                    ? 'Kami akan mengirimkan tautan pemulihan ke email Anda.'
                    : 'Kelola tema, tamu, dan RSVP dalam satu tempat.'}
              </p>
            </div>

            {mode !== 'reset' && (
              <div
                className="grid grid-cols-2 p-1 rounded-xl bg-[#F3ECE1] border border-[#E6DCCB]"
                role="tablist"
                aria-label="Pilih masuk atau daftar"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                    mode === 'login'
                      ? 'bg-[#FFFDF9] text-[#1E1B18] shadow-xs'
                      : 'text-[#6D6256] hover:text-[#1E1B18]'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                    mode === 'register'
                      ? 'bg-[#FFFDF9] text-[#1E1B18] shadow-xs'
                      : 'text-[#6D6256] hover:text-[#1E1B18]'
                  }`}
                >
                  Daftar Akun
                </button>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
                {error}
              </div>
            )}

            {info && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 leading-relaxed flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{info}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-3" noValidate>
              {mode === 'register' && (
                <div className="space-y-1">
                  <label
                    htmlFor="auth-fullname"
                    className="block text-xs font-medium text-[#4E453B]"
                  >
                    Nama Lengkap
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#9B8E7E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-fullname"
                      type="text"
                      autoComplete="name"
                      maxLength={120}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Contoh: Rizky Pratama"
                      disabled={isBusy}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#E2D6C3] bg-white text-sm text-[#24201C] placeholder:text-[#A89E92] focus:outline-none focus:border-[#B8894A] focus:ring-2 focus:ring-[#B8894A]/15"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-[#4E453B]"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#9B8E7E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    maxLength={200}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    disabled={isBusy}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#E2D6C3] bg-white text-sm text-[#24201C] placeholder:text-[#A89E92] focus:outline-none focus:border-[#B8894A] focus:ring-2 focus:ring-[#B8894A]/15"
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-[#4E453B]"
                    >
                      Kata Sandi
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-[11px] font-medium text-[#9E7339] hover:underline"
                      >
                        Lupa kata sandi?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#9B8E7E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      minLength={6}
                      maxLength={128}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
                      disabled={isBusy}
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-[#E2D6C3] bg-white text-sm text-[#24201C] placeholder:text-[#A89E92] focus:outline-none focus:border-[#B8894A] focus:ring-2 focus:ring-[#B8894A]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C8073] hover:text-[#24201C]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div className="space-y-1">
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-xs font-medium text-[#4E453B]"
                  >
                    Konfirmasi Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#9B8E7E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={6}
                      maxLength={128}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi"
                      disabled={isBusy}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#E2D6C3] bg-white text-sm text-[#24201C] placeholder:text-[#A89E92] focus:outline-none focus:border-[#B8894A] focus:ring-2 focus:ring-[#B8894A]/15"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-3 px-5 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#DFBA74]" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'register'
                        ? 'Daftar Sekarang'
                        : mode === 'reset'
                          ? 'Kirim Link Reset'
                          : 'Masuk'}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#DFBA74]" />
                  </>
                )}
              </button>

              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full py-2 text-xs font-medium text-[#6D6256] hover:text-[#1E1B18]"
                >
                  ← Kembali ke halaman masuk
                </button>
              )}
            </form>

            {mode !== 'reset' && (
              <>
                <div className="relative flex items-center py-0.5">
                  <div className="flex-1 h-px bg-[#EAE1D3]" />
                  <span className="px-3 text-[11px] text-[#8C8073]">atau</span>
                  <div className="flex-1 h-px bg-[#EAE1D3]" />
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleGoogleSignIn}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#DFD3C1] bg-white hover:bg-[#F7F1E8] text-[#24201C] text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {googleLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#9E7339]" />
                  ) : (
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                  )}
                  <span>
                    {googleLoading ? 'Menghubungkan...' : 'Lanjutkan dengan Google'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onOpenSamplePublic}
              className="w-full py-2.5 px-4 rounded-xl border border-[#E6DCCB] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#4E453B] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Lihat Contoh Undangan Publik</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#A67C3D]" />
            </button>

            <p className="text-[11px] leading-relaxed text-[#8C8073] text-center pt-1">
              Dengan mendaftar atau masuk, Anda menyetujui{' '}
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

interface EmailVerificationScreenProps {
  email: string;
  onCheckVerified: () => Promise<boolean>;
  onResendEmail: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const EmailVerificationScreen: React.FC<EmailVerificationScreenProps> = ({
  email,
  onCheckVerified,
  onResendEmail,
  onSignOut,
}) => {
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const handleCheck = async () => {
    setChecking(true);
    setMessage(null);
    try {
      const ok = await onCheckVerified();
      if (!ok) {
        setMessage({
          type: 'error',
          text: 'Email Anda belum terverifikasi. Silakan klik tautan verifikasi di kotak masuk atau folder spam terlebih dahulu.',
        });
      }
    } catch (err) {
      setMessage({ type: 'error', text: formatFirebaseAuthError(err) });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    setMessage(null);
    try {
      await onResendEmail();
      setCooldown(60);
      setMessage({
        type: 'info',
        text: 'Tautan verifikasi baru telah dikirim. Periksa kotak masuk atau folder spam Anda.',
      });
    } catch (err) {
      setMessage({ type: 'error', text: formatFirebaseAuthError(err) });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#FAF7F2] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[#FFFDF9] border border-[#EAE1D3] rounded-2xl p-7 shadow-xs space-y-5 text-center">
        <div className="flex justify-center">
          <BrandLogo size="md" subtitle="Undangan Digital AI" />
        </div>

        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FAF4E8] border border-[#E6D6BC] flex items-center justify-center text-[#A67C3D]">
          <Mail className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl font-semibold text-[#24201C]">
            Verifikasi email Anda
          </h1>
          <p className="text-xs sm:text-sm text-[#756B61] leading-relaxed">
            Kami telah mengirimkan tautan aktivasi ke{' '}
            <strong className="text-[#24201C] break-all">{email}</strong>. Klik tautan
            tersebut untuk mengamankan dan membuka ruang kerja studio Anda.
          </p>
        </div>

        {message && (
          <div
            className={`p-3 rounded-xl text-xs leading-relaxed border text-left ${
              message.type === 'info'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={checking}
            onClick={handleCheck}
            className="w-full py-3 px-5 rounded-xl bg-[#1E1B18] hover:bg-[#322D28] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {checking ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#DFBA74]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#DFBA74]" />
            )}
            <span>{checking ? 'Memeriksa...' : 'Saya Sudah Verifikasi — Masuk'}</span>
          </button>

          <button
            type="button"
            disabled={resending || cooldown > 0}
            onClick={handleResend}
            className="w-full py-2.5 px-4 rounded-xl border border-[#DFD3C1] bg-white hover:bg-[#F7F1E8] text-[#24201C] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
            <span>
              {cooldown > 0
                ? `Kirim Ulang (${cooldown}d)`
                : 'Kirim Ulang Email Verifikasi'}
            </span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full py-2 px-4 text-xs font-medium text-[#756B61] hover:text-[#1E1B18] inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Gunakan Akun Lain</span>
          </button>
        </div>
      </div>
    </div>
  );
};
