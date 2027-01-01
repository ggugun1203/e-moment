import { HeroLayoutVariant, InvitationContent } from '../types';
import { GENERATED_ASSETS } from './assets';

const COUPLED_OR_SCENE_PLACEHOLDERS = new Set<string>([
  GENERATED_ASSETS.weddingCoupleHero,
  GENERATED_ASSETS.koreanRomanceCover,
  GENERATED_ASSETS.luminaCoverFullbleed,
  GENERATED_ASSETS.rivieraEditorialCover,
  GENERATED_ASSETS.weddingCeremonyVenue,
  GENERATED_ASSETS.weddingRingDetail,
  GENERATED_ASSETS.floralIvoryHero,
  GENERATED_ASSETS.carouselCinemaNoir,
  GENERATED_ASSETS.carouselPolaroidStory,
  GENERATED_ASSETS.carouselEditorialVogue,
  GENERATED_ASSETS.carousel3dCoverflow,
  GENERATED_ASSETS.carouselAtelierArch,
  GENERATED_ASSETS.velvetChateauCover,
  GENERATED_ASSETS.celadonPorcelainCover,
  GENERATED_ASSETS.terracottaVillaCover,
  GENERATED_ASSETS.midnightCelestialCover,
  GENERATED_ASSETS.indoCoupleJakarta,
  GENERATED_ASSETS.indoCoupleJogja,
  GENERATED_ASSETS.indoCoupleBandung,
  GENERATED_ASSETS.indoCoupleBali,
  GENERATED_ASSETS.indoCoupleSurabaya,
  GENERATED_ASSETS.indoCoupleMedan,
]);

const EDITORIAL_PORTRAIT_VARIANTS = new Set<string>([
  'fullbleed-modern',
  'cinema-filmstrip',
  'editorial-peek',
  'polaroid-deck',
  'coverflow-3d',
  'atelier-arch',
  'carousel-cinema-noir',
  'carousel-polaroid-story',
  'carousel-editorial-vogue',
  'carousel-3d-coverflow',
  'carousel-atelier-arch',
  'noir-aysha-spotlight',
  'batak-ulos-ribbon',
  'dark-boho',
  'velvet-burgundy',
  'porcelain-celadon',
  'terracotta-desert',
  'midnight-celestial',
]);

const EDITORIAL_PROFILE_STYLES = new Set<string>([
  'full-photo-card',
  'editorial-split',
  'overlap-showcase',
  'noir-aysha-spotlight',
  'batak-ulos-ribbon',
]);

export interface ResolveCouplePortraitsOptions {
  heroVariant?: HeroLayoutVariant | string;
  isDark?: boolean;
  profileStyle?: string;
}

/**
 * Resolves individual groom & bride portrait URLs tailored to the active theme.
 * Respects any genuine user-uploaded photo, while automatically replacing empty slots,
 * legacy shared two-person couple photos (e.g. weddingCoupleHero / coverPhoto), and
 * mismatched watercolor avatars on Seoul or dark/editorial photographic themes.
 */
export function resolveCouplePortraits(
  content: Partial<InvitationContent> | undefined,
  options: ResolveCouplePortraitsOptions = {}
): { groomPhoto: string; bridePhoto: string } {
  if (content?.hidePhotos) {
    return { groomPhoto: '', bridePhoto: '' };
  }

  const { heroVariant, isDark, profileStyle } = options;
  const rawGroom = content?.groomPhoto?.trim() || '';
  const rawBride = content?.bridePhoto?.trim() || '';
  const cover = content?.coverPhoto?.trim() || '';

  const fallbackPair =
    heroVariant === 'korean-romance'
      ? {
          groom: GENERATED_ASSETS.koreanRomanceGroom,
          bride: GENERATED_ASSETS.koreanRomanceBride,
        }
      : isDark ||
          (heroVariant && EDITORIAL_PORTRAIT_VARIANTS.has(heroVariant)) ||
          (profileStyle && EDITORIAL_PROFILE_STYLES.has(profileStyle))
        ? {
            groom: GENERATED_ASSETS.editorialGroomPortrait,
            bride: GENERATED_ASSETS.editorialBridePortrait,
          }
        : {
            groom: GENERATED_ASSETS.avatarGroom,
            bride: GENERATED_ASSETS.avatarBride,
          };

  const usesEditorialOrKoreanPack =
    heroVariant === 'korean-romance' ||
    Boolean(isDark) ||
    Boolean(heroVariant && EDITORIAL_PORTRAIT_VARIANTS.has(heroVariant)) ||
    Boolean(profileStyle && EDITORIAL_PROFILE_STYLES.has(profileStyle));

  const bothShareSameCoverOrStock =
    Boolean(rawGroom) &&
    rawGroom === rawBride &&
    (rawGroom === cover || COUPLED_OR_SCENE_PLACEHOLDERS.has(rawGroom));

  const isLegacyGroomDefault =
    !rawGroom ||
    COUPLED_OR_SCENE_PLACEHOLDERS.has(rawGroom) ||
    bothShareSameCoverOrStock ||
    (usesEditorialOrKoreanPack && rawGroom === GENERATED_ASSETS.avatarGroom);

  const isLegacyBrideDefault =
    !rawBride ||
    COUPLED_OR_SCENE_PLACEHOLDERS.has(rawBride) ||
    bothShareSameCoverOrStock ||
    (usesEditorialOrKoreanPack && rawBride === GENERATED_ASSETS.avatarBride);

  return {
    groomPhoto: isLegacyGroomDefault ? fallbackPair.groom : rawGroom,
    bridePhoto: isLegacyBrideDefault ? fallbackPair.bride : rawBride,
  };
}

export function formatParentLine(
  prefix: 'Putra' | 'Putri',
  father?: string,
  mother?: string
): string {
  const f = (father || '').trim();
  const m = (mother || '').trim();
  if (!f && !m) return '';
  const fText = f
    ? /^(bpk\.?|bapak|dr\.?|ir\.?|prof\.?|kh\.?|h\.?|alm)/i.test(f)
      ? f
      : `Bpk. ${f}`
    : '';
  const mText = m
    ? /^(ibu|ny\.?|dra\.?|hj\.?|alm)/i.test(m)
      ? m
      : `Ibu ${m}`
    : '';
  return `${prefix} dari ${[fText, mText].filter(Boolean).join(' & ')}`;
}

