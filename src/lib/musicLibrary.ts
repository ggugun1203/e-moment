export interface WeddingMusicTrack {
  id: string;
  title: string;
  artist: string;
  category: 'Klasik' | 'Romantis' | 'Akustik' | 'Tradisional' | 'Sinematik';
  mood: string;
  tempoMs: number;
  waveform: OscillatorType;
  harmonyWave: OscillatorType;
  chords: number[][];
  melody: number[];
  volume: number;
}

export const WEDDING_MUSIC_LIBRARY: WeddingMusicTrack[] = [
  {
    id: 'clair-de-lune',
    title: 'Clair de Lune (Piano Romantis)',
    artist: 'e-Moment Piano Ensemble',
    category: 'Klasik',
    mood: 'Lembut & Elegan',
    tempoMs: 3200,
    waveform: 'sine',
    harmonyWave: 'triangle',
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ],
    melody: [523.25, 659.25, 587.33, 523.25, 440.0, 493.88, 523.25, 392.0],
    volume: 0.032,
  },
  {
    id: 'canon-in-d',
    title: 'Canon in D (Strings & Harp)',
    artist: 'Royal Chamber Strings',
    category: 'Klasik',
    mood: 'Sakral & Megah',
    tempoMs: 2800,
    waveform: 'triangle',
    harmonyWave: 'sine',
    chords: [
      [293.66, 369.99, 440.0, 587.33], // D
      [220.0, 277.18, 329.63, 440.0], // A
      [246.94, 293.66, 369.99, 493.88], // Bm
      [185.0, 220.0, 277.18, 369.99], // F#m
      [196.0, 246.94, 293.66, 392.0], // G
      [293.66, 369.99, 440.0, 587.33], // D
      [196.0, 246.94, 293.66, 392.0], // G
      [220.0, 277.18, 329.63, 440.0], // A
    ],
    melody: [739.99, 659.25, 587.33, 554.37, 493.88, 440.0, 493.88, 554.37],
    volume: 0.028,
  },
  {
    id: 'highland-mist',
    title: 'Misty Highland Harp',
    artist: 'Botanical Airs',
    category: 'Sinematik',
    mood: 'Sejuk & Menenangkan',
    tempoMs: 3400,
    waveform: 'sine',
    harmonyWave: 'sine',
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 329.63], // Em7
      [261.63, 293.66, 329.63, 392.0], // Cadd9
      [293.66, 369.99, 440.0, 523.25], // D7
    ],
    melody: [587.33, 659.25, 739.99, 587.33, 493.88, 523.25, 587.33, 440.0],
    volume: 0.03,
  },
  {
    id: 'acoustic-serenade',
    title: 'Senandung Gitar Akustik',
    artist: 'Lembayung Acoustic',
    category: 'Akustik',
    mood: 'Hangat & Intim',
    tempoMs: 2600,
    waveform: 'triangle',
    harmonyWave: 'sine',
    chords: [
      [220.0, 277.18, 329.63, 415.3], // Amaj7
      [185.0, 220.0, 277.18, 329.63], // F#m7
      [293.66, 369.99, 440.0, 554.37], // Dmaj7
      [164.81, 207.65, 246.94, 329.63], // E
    ],
    melody: [554.37, 659.25, 587.33, 554.37, 493.88, 440.0, 493.88, 554.37],
    volume: 0.028,
  },
  {
    id: 'javanese-serene',
    title: 'Gending Asmara (Pelog Lembut)',
    artist: 'Nusantara Heritage',
    category: 'Tradisional',
    mood: 'Adat & Syahdu',
    tempoMs: 3600,
    waveform: 'sine',
    harmonyWave: 'triangle',
    chords: [
      [261.63, 293.66, 392.0, 523.25], // Pelog-inspired C-D-G-C
      [293.66, 349.23, 440.0, 587.33], // D-F-A-D
      [261.63, 349.23, 392.0, 523.25], // C-F-G-C
      [220.0, 293.66, 392.0, 440.0], // A-D-G-A
    ],
    melody: [523.25, 587.33, 698.46, 587.33, 523.25, 440.0, 392.0, 523.25],
    volume: 0.032,
  },
  {
    id: 'river-flows',
    title: 'Aliran Cinta (Modern Piano)',
    artist: 'Ivory Keys Studio',
    category: 'Romantis',
    mood: 'Manis & Modern',
    tempoMs: 2500,
    waveform: 'sine',
    harmonyWave: 'triangle',
    chords: [
      [185.0, 220.0, 277.18, 369.99], // F#m
      [293.66, 369.99, 440.0, 587.33], // D
      [220.0, 277.18, 329.63, 440.0], // A
      [164.81, 207.65, 246.94, 329.63], // E
    ],
    melody: [659.25, 622.25, 659.25, 554.37, 440.0, 493.88, 554.37, 493.88],
    volume: 0.03,
  },
  {
    id: 'music-box-vow',
    title: 'Kotak Musik Janji Suci',
    artist: 'Atelier Lullaby',
    category: 'Romantis',
    mood: 'Nostalgia & Halus',
    tempoMs: 2700,
    waveform: 'sine',
    harmonyWave: 'sine',
    chords: [
      [349.23, 440.0, 523.25, 659.25], // Fmaj7
      [329.63, 392.0, 493.88, 587.33], // Em7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [261.63, 329.63, 392.0, 523.25], // C
    ],
    melody: [783.99, 698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 523.25],
    volume: 0.025,
  },
  {
    id: 'velvet-waltz',
    title: 'Velvet Evening Waltz',
    artist: 'Grand Ballroom Quartet',
    category: 'Sinematik',
    mood: 'Mewah & Hangat',
    tempoMs: 3000,
    waveform: 'triangle',
    harmonyWave: 'sine',
    chords: [
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [261.63, 311.13, 392.0, 466.16], // Cm7
      [174.61, 220.0, 261.63, 349.23], // F7
    ],
    melody: [587.33, 698.46, 622.25, 587.33, 523.25, 466.16, 523.25, 440.0],
    volume: 0.028,
  },
];

export function resolveMusicTrack(trackId?: string, trackTitle?: string): WeddingMusicTrack {
  if (trackId) {
    const byId = WEDDING_MUSIC_LIBRARY.find((t) => t.id === trackId);
    if (byId) return byId;
  }
  if (trackTitle) {
    const normalized = trackTitle.trim().toLowerCase();
    const byTitle = WEDDING_MUSIC_LIBRARY.find(
      (t) => t.title.toLowerCase() === normalized || normalized.includes(t.title.toLowerCase().split(' (')[0])
    );
    if (byTitle) return byTitle;
  }
  return WEDDING_MUSIC_LIBRARY[0];
}

export function normalizeAudioUrl(raw?: string): string {
  if (!raw) return '';
  let trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:audio/')) return trimmed;
  if (trimmed.startsWith('/')) return trimmed;

  // Auto-convert Dropbox share links to direct streaming URL
  if (/^https?:\/\/(www\.)?dropbox\.com\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed);
      u.searchParams.delete('dl');
      u.searchParams.set('raw', '1');
      trimmed = u.toString();
    } catch {
      // keep trimmed
    }
  }

  // Encode raw spaces in URL so HTMLAudioElement never fails on filenames with spaces
  return trimmed.replace(/ /g, '%20');
}

export function getAudioUrlHint(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:audio/')) return null;

  if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/')) {
    return 'Link harus diawali https:// (contoh: https://pub-xxxx.r2.dev/lagu.mp3).';
  }
  if (/dash\.cloudflare\.com/i.test(trimmed)) {
    return 'Itu link dashboard Cloudflare, bukan link file MP3. Aktifkan Public Development URL lalu salin link pub-xxxx.r2.dev/nama-file.mp3.';
  }
  if (/\.r2\.cloudflarestorage\.com/i.test(trimmed)) {
    return 'Itu link S3 API privat (tidak bisa diputar langsung). Gunakan Public Development URL yang berawalan https://pub-xxxx.r2.dev/...';
  }
  if (/youtu\.be|youtube\.com/i.test(trimmed)) {
    return 'Link YouTube tidak bisa diputar langsung sebagai musik latar. Gunakan tautan langsung file .mp3.';
  }
  if (/open\.spotify\.com|spotify\.com/i.test(trimmed)) {
    return 'Link Spotify dilindungi DRM dan tidak bisa diputar langsung. Gunakan tautan langsung file .mp3.';
  }
  if (/drive\.google\.com/i.test(trimmed)) {
    return 'Link Google Drive sering diblokir browser. Gunakan Cloudflare R2, Archive.org, atau Dropbox (?raw=1).';
  }
  return null;
}

export function isValidAudioUrl(url?: string): boolean {
  const normalized = normalizeAudioUrl(url);
  if (!normalized) return false;
  if (normalized.startsWith('data:audio/')) return true;
  if (normalized.startsWith('/')) return !normalized.startsWith('//');
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Reusable Wedding Audio Player supporting both:
 * 1) Custom uploaded MP3/M4A/OGG/WAV or remote audio URLs via HTMLAudioElement
 * 2) Rich multi-voice Web Audio API library arrangements with zero external broken links
 */
export class WeddingAudioController {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private playing = false;
  private playToken = 0;
  private onStateChange?: (playing: boolean) => void;
  private onError?: (message: string) => void;

  constructor(
    onStateChange?: (playing: boolean) => void,
    onError?: (message: string) => void
  ) {
    this.onStateChange = onStateChange;
    this.onError = onError;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public stop(): void {
    this.playToken += 1;
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    if (this.htmlAudio) {
      try {
        this.htmlAudio.oncanplay = null;
        this.htmlAudio.onerror = null;
        this.htmlAudio.pause();
        this.htmlAudio.currentTime = 0;
        this.htmlAudio.removeAttribute('src');
        this.htmlAudio.load();
      } catch {
        // ignore
      }
      this.htmlAudio = null;
    }
    if (this.playing) {
      this.playing = false;
      this.onStateChange?.(false);
    }
  }

  public start(options: {
    trackId?: string;
    trackTitle?: string;
    sourceType?: 'library' | 'upload' | 'url';
    audioUrl?: string;
  }): void {
    this.stop();
    const myToken = this.playToken;

    const normalizedUrl = normalizeAudioUrl(options.audioUrl);
    const wantsCustomAudio = options.sourceType === 'upload' || options.sourceType === 'url';
    const shouldPlayAudioUrl = wantsCustomAudio && isValidAudioUrl(normalizedUrl);

    if (wantsCustomAudio && !shouldPlayAudioUrl) {
      // Do NOT silently play library synth when user explicitly selected URL/Upload mode
      this.playing = false;
      this.onStateChange?.(false);
      this.onError?.(
        getAudioUrlHint(options.audioUrl) ||
          'Tautan audio belum valid atau kosong. Pastikan diawali https:// dan mengarah langsung ke file .mp3 / .m4a / .ogg.'
      );
      return;
    }

    if (shouldPlayAudioUrl && normalizedUrl) {
      try {
        const audioEl = new Audio();
        audioEl.preload = 'auto';
        audioEl.loop = true;
        audioEl.volume = 0.65;
        audioEl.src = normalizedUrl;
        this.htmlAudio = audioEl;
        this.playing = true;
        this.onStateChange?.(true);

        audioEl.onerror = () => {
          if (myToken !== this.playToken) return;
          this.stop();
          const hint = getAudioUrlHint(normalizedUrl);
          this.onError?.(
            hint ||
              'Gagal memuat file audio dari link tersebut. Pastikan file sudah publik (Public Development URL aktif), CORS diizinkan, dan link berakhiran .mp3 / .m4a / .ogg.'
          );
        };

        audioEl.play().catch((err) => {
          if (myToken !== this.playToken) return;
          const errName = err instanceof Error ? err.name : '';
          if (errName === 'AbortError') return;
          this.stop();
          const hint = getAudioUrlHint(normalizedUrl);
          this.onError?.(
            errName === 'NotAllowedError'
              ? 'Browser menahan pemutaran otomatis. Tekan tombol musik secara langsung untuk memutar.'
              : hint ||
                  'Browser tidak bisa memutar audio dari link tersebut. Cek apakah URL bisa dibuka langsung di tab baru dan langsung memutar lagu.'
          );
        });
        return;
      } catch {
        this.playing = false;
        this.onStateChange?.(false);
        this.onError?.('Browser gagal membuka pemutar audio untuk link tersebut.');
        return;
      }
    }

    this.startSynth(resolveMusicTrack(options.trackId, options.trackTitle));
  }

  private startSynth(track: WeddingMusicTrack): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;
      let step = 0;

      const playPhrase = () => {
        if (!this.ctx) return;
        const now = ctx.currentTime;
        const chord = track.chords[step % track.chords.length];
        const durationSec = Math.max(2.2, track.tempoMs / 1000);

        // Warm arpeggiated chord bed
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = track.waveform;
          osc.frequency.value = freq;

          const startAt = now + idx * 0.14;
          gain.gain.setValueAtTime(0.0001, startAt);
          gain.gain.exponentialRampToValueAtTime(track.volume, startAt + 0.35);
          gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(startAt);
          osc.stop(startAt + durationSec + 0.08);
        });

        // Delicate upper melody voice (2 notes per chord bar)
        const m1 = track.melody[(step * 2) % track.melody.length];
        const m2 = track.melody[(step * 2 + 1) % track.melody.length];
        [m1, m2].forEach((freq, mIdx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = track.harmonyWave;
          osc.frequency.value = freq;

          const startAt = now + 0.55 + mIdx * (durationSec * 0.42);
          gain.gain.setValueAtTime(0.0001, startAt);
          gain.gain.exponentialRampToValueAtTime(track.volume * 0.65, startAt + 0.16);
          gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec * 0.52);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(startAt);
          osc.stop(startAt + durationSec * 0.56);
        });

        step += 1;
      };

      playPhrase();
      this.timer = window.setInterval(playPhrase, track.tempoMs);
      this.playing = true;
      this.onStateChange?.(true);
    } catch {
      this.playing = false;
      this.onStateChange?.(false);
    }
  }
}
