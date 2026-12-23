import { HeroLayoutVariant } from '../types';
import { GENERATED_ASSETS } from './assets';

export type CarouselStyleMode =
  | 'cinema-filmstrip'
  | 'polaroid-deck'
  | 'editorial-peek'
  | 'coverflow-3d'
  | 'atelier-arch';

export type CarouselSectionAnim =
  | 'curtain'
  | 'card-deal'
  | 'wipe-slide'
  | 'tilt-3d'
  | 'arch-bloom';

export interface CarouselThemePack {
  id: string;
  variant: HeroLayoutVariant;
  name: string;
  mode: CarouselStyleMode;
  sectionAnim: CarouselSectionAnim;
  sectionAnimClass: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  displayFont: string;
  bodyFont: string;
  kicker: string;
  marqueeLabel: string;
  heroPhoto: string;
  slides: string[];
  desktopAsideBg: string;
  scrimGradient: string;
  dockBg: string;
  dockText: string;
  dockActiveBg: string;
  dockActiveText: string;
  radiusCard: string;
  radiusPhoto: string;
  profileLabel: string;
}

const CAROUSEL_PACKS: Record<string, CarouselThemePack> = {
  'carousel-cinema-noir': {
    id: 'tpl-carousel-cinema-noir',
    variant: 'carousel-cinema-noir',
    name: 'Cinema Noir Reel',
    mode: 'cinema-filmstrip',
    sectionAnim: 'curtain',
    sectionAnimClass: 'c-anim-curtain',
    isDark: true,
    bg: '#0B0A09',
    surface: '#161412',
    surfaceAlt: '#1F1B18',
    border: 'rgba(212, 175, 106, 0.24)',
    text: '#F7F2E8',
    muted: '#B8AD9E',
    accent: '#D4AF6A',
    accentText: '#14110E',
    displayFont: '"Cormorant Garamond", "Playfair Display", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", sans-serif',
    kicker: 'Pemutaran Spesial',
    marqueeLabel: 'Cinema Noir · A Timeless Union · Evening Gala',
    heroPhoto: GENERATED_ASSETS.carouselCinemaNoir,
    slides: [
      GENERATED_ASSETS.carouselCinemaNoir,
      GENERATED_ASSETS.weddingCoupleHero,
      GENERATED_ASSETS.weddingCeremonyVenue,
      GENERATED_ASSETS.weddingRingDetail,
      GENERATED_ASSETS.floralIvoryHero,
    ],
    desktopAsideBg: '#090807',
    scrimGradient:
      'linear-gradient(180deg, rgba(11,10,9,0.58) 0%, rgba(11,10,9,0.18) 46%, rgba(11,10,9,0.92) 100%)',
    dockBg: 'rgba(18, 16, 14, 0.92)',
    dockText: '#F4EDE1',
    dockActiveBg: '#D4AF6A',
    dockActiveText: '#14110E',
    radiusCard: '14px',
    radiusPhoto: '10px',
    profileLabel: 'Pemeran Utama',
  },
  'carousel-polaroid-story': {
    id: 'tpl-carousel-polaroid-story',
    variant: 'carousel-polaroid-story',
    name: 'Polaroid Travelogue',
    mode: 'polaroid-deck',
    sectionAnim: 'card-deal',
    sectionAnimClass: 'c-anim-card-deal',
    isDark: false,
    bg: '#F7F3EC',
    surface: '#FFFDF8',
    surfaceAlt: '#EFE8DC',
    border: '#DDD3C2',
    text: '#2C241E',
    muted: '#6E6155',
    accent: '#A65E46',
    accentText: '#FFFDF9',
    displayFont: '"Fraunces", "Playfair Display", Georgia, serif',
    bodyFont: '"DM Sans", sans-serif',
    kicker: 'Album Kenangan',
    marqueeLabel: 'Our Polaroid Story · Golden Hour · Forever Together',
    heroPhoto: GENERATED_ASSETS.carouselPolaroidStory,
    slides: [
      GENERATED_ASSETS.carouselPolaroidStory,
      GENERATED_ASSETS.weddingCoupleHero,
      GENERATED_ASSETS.weddingRingDetail,
      GENERATED_ASSETS.weddingCeremonyVenue,
      GENERATED_ASSETS.floralIvoryHero,
    ],
    desktopAsideBg: '#2F251E',
    scrimGradient:
      'linear-gradient(180deg, rgba(44,36,30,0.42) 0%, rgba(44,36,30,0.08) 44%, rgba(44,36,30,0.78) 100%)',
    dockBg: 'rgba(44, 36, 30, 0.92)',
    dockText: '#FAF5EC',
    dockActiveBg: '#A65E46',
    dockActiveText: '#FFFDF9',
    radiusCard: '18px',
    radiusPhoto: '8px',
    profileLabel: 'Pasangan Mempelai',
  },
  'carousel-editorial-vogue': {
    id: 'tpl-carousel-editorial-vogue',
    variant: 'carousel-editorial-vogue',
    name: 'Vogue Lookbook',
    mode: 'editorial-peek',
    sectionAnim: 'wipe-slide',
    sectionAnimClass: 'c-anim-wipe-slide',
    isDark: false,
    bg: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceAlt: '#F0F0F2',
    border: '#DEDEE2',
    text: '#141416',
    muted: '#606068',
    accent: '#C23B32',
    accentText: '#FFFFFF',
    displayFont: '"Bodoni Moda", "Playfair Display", Georgia, serif',
    bodyFont: '"Manrope", sans-serif',
    kicker: 'Edisi Pernikahan',
    marqueeLabel: 'The Wedding Issue · Modern Editorial · Lookbook',
    heroPhoto: GENERATED_ASSETS.carouselEditorialVogue,
    slides: [
      GENERATED_ASSETS.carouselEditorialVogue,
      GENERATED_ASSETS.weddingCoupleHero,
      GENERATED_ASSETS.floralIvoryHero,
      GENERATED_ASSETS.weddingRingDetail,
      GENERATED_ASSETS.weddingCeremonyVenue,
    ],
    desktopAsideBg: '#141416',
    scrimGradient:
      'linear-gradient(180deg, rgba(20,20,22,0.42) 0%, rgba(20,20,22,0.06) 45%, rgba(20,20,22,0.84) 100%)',
    dockBg: 'rgba(20, 20, 22, 0.94)',
    dockText: '#FAFAFA',
    dockActiveBg: '#C23B32',
    dockActiveText: '#FFFFFF',
    radiusCard: '4px',
    radiusPhoto: '2px',
    profileLabel: 'Feature Couple',
  },
  'carousel-3d-coverflow': {
    id: 'tpl-carousel-3d-coverflow',
    variant: 'carousel-3d-coverflow',
    name: 'Prism Coverflow',
    mode: 'coverflow-3d',
    sectionAnim: 'tilt-3d',
    sectionAnimClass: 'c-anim-tilt-3d',
    isDark: true,
    bg: '#0D1B20',
    surface: '#14272E',
    surfaceAlt: '#1B343D',
    border: 'rgba(143, 208, 199, 0.24)',
    text: '#EBF5F7',
    muted: '#9FC0C6',
    accent: '#8FD0C7',
    accentText: '#0D1B20',
    displayFont: '"Marcellus", "Cormorant Garamond", Georgia, serif',
    bodyFont: '"Manrope", sans-serif',
    kicker: 'Galeri 3D Interaktif',
    marqueeLabel: 'Prism Coverflow · Twilight Vows · Glasshouse',
    heroPhoto: GENERATED_ASSETS.carousel3dCoverflow,
    slides: [
      GENERATED_ASSETS.carousel3dCoverflow,
      GENERATED_ASSETS.weddingCeremonyVenue,
      GENERATED_ASSETS.weddingCoupleHero,
      GENERATED_ASSETS.weddingRingDetail,
      GENERATED_ASSETS.floralIvoryHero,
    ],
    desktopAsideBg: '#091418',
    scrimGradient:
      'linear-gradient(180deg, rgba(13,27,32,0.52) 0%, rgba(13,27,32,0.12) 44%, rgba(13,27,32,0.90) 100%)',
    dockBg: 'rgba(15, 31, 37, 0.92)',
    dockText: '#EBF5F7',
    dockActiveBg: '#8FD0C7',
    dockActiveText: '#0D1B20',
    radiusCard: '20px',
    radiusPhoto: '14px',
    profileLabel: 'Sang Mempelai',
  },
  'carousel-atelier-arch': {
    id: 'tpl-carousel-atelier-arch',
    variant: 'carousel-atelier-arch',
    name: 'Atelier Arch Roll',
    mode: 'atelier-arch',
    sectionAnim: 'arch-bloom',
    sectionAnimClass: 'c-anim-arch-bloom',
    isDark: false,
    bg: '#F6F5F1',
    surface: '#FFFFFF',
    surfaceAlt: '#ECEAE2',
    border: '#D7D2C6',
    text: '#2B352D',
    muted: '#626C63',
    accent: '#8B7349',
    accentText: '#FFFFFF',
    displayFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"Source Serif 4", Georgia, serif',
    kicker: 'Atelier Pernikahan',
    marqueeLabel: 'Atelier Arch · Fine Art Wedding · Serene Vows',
    heroPhoto: GENERATED_ASSETS.carouselAtelierArch,
    slides: [
      GENERATED_ASSETS.carouselAtelierArch,
      GENERATED_ASSETS.floralIvoryHero,
      GENERATED_ASSETS.weddingCoupleHero,
      GENERATED_ASSETS.weddingCeremonyVenue,
      GENERATED_ASSETS.weddingRingDetail,
    ],
    desktopAsideBg: '#273028',
    scrimGradient:
      'linear-gradient(180deg, rgba(43,53,45,0.40) 0%, rgba(43,53,45,0.08) 44%, rgba(43,53,45,0.78) 100%)',
    dockBg: 'rgba(43, 53, 45, 0.92)',
    dockText: '#F6F5F1',
    dockActiveBg: '#8B7349',
    dockActiveText: '#FFFFFF',
    radiusCard: '24px',
    radiusPhoto: '180px',
    profileLabel: 'Mempelai Bahagia',
  },
};

export const CAROUSEL_TEMPLATE_IDS = Object.values(CAROUSEL_PACKS).map((p) => p.id);

export function isCarouselPhotoVariant(variant: HeroLayoutVariant | string): boolean {
  return variant in CAROUSEL_PACKS;
}

export function getCarouselThemePack(variant: HeroLayoutVariant | string): CarouselThemePack {
  return CAROUSEL_PACKS[variant] || CAROUSEL_PACKS['carousel-cinema-noir'];
}
