import {
  CountdownBlockStyle,
  EventBlockStyle,
  GalleryBlockStyle,
  HeroLayoutVariant,
  InvitationStyleOverrides,
  ProfileBlockStyle,
  SectionBackgroundConfig,
  SectionType,
  StoryBlockStyle,
} from '../../types';
import { GENERATED_ASSETS } from '../../lib/assets';

export type HeroBlockStyle =
  | 'misty-sage-highland-cover'
  | 'sand-botanical-cover'
  | 'sanctuary-arch'
  | 'royal-frame'
  | 'editorial-masthead'
  | 'floral-oval'
  | 'postcard-hero';

export interface TemplateBlockDesign {
  heroStyle: HeroBlockStyle;
  profileStyle: ProfileBlockStyle;
  countdownStyle: CountdownBlockStyle;
  eventStyle: EventBlockStyle;
  storyStyle: StoryBlockStyle;
  galleryStyle: GalleryBlockStyle;
  sectionKicker: string;
  defaultSectionBackgrounds?: Partial<Record<SectionType, SectionBackgroundConfig>>;
}

export const PROFILE_STYLE_OPTIONS: Array<{
  id: ProfileBlockStyle;
  label: string;
  description: string;
}> = [
  {
    id: 'ogee-medallion',
    label: 'Medali Kubah Ogee Sage',
    description: 'Potret mempelai dalam bingkai kubah ogee garis ganda berhiaskan bunga gunung',
  },
  {
    id: 'sand-botanical-cards',
    label: 'Kartu Botani Pasir',
    description: 'Kartu gading mengapung di latar pasir dengan daun cat air',
  },
  {
    id: 'full-photo-card',
    label: 'Foto Latar Penuh',
    description: 'Kartu potret 3:4 sinematik dengan teks di atas foto',
  },
  {
    id: 'arch-sanctuary',
    label: 'Kubah Melengkung',
    description: 'Jendela kubah tinggi berornamen romantis',
  },
  {
    id: 'editorial-split',
    label: 'Editorial Majalah',
    description: 'Tata letak menyamping asimetris bergaya majalah',
  },
  {
    id: 'polaroid-tilt',
    label: 'Polaroid Kenangan',
    description: 'Bingkai cetak polaroid miring artistik',
  },
  {
    id: 'diamond-crest',
    label: 'Bingkai Berlian Adat',
    description: 'Potongan segi delapan mewah bernuansa keraton',
  },
  {
    id: 'overlap-showcase',
    label: 'Bingkai Ganda Berlapis',
    description: 'Foto besar berlapis bingkai aksen & label melayang',
  },
  {
    id: 'botanical-oval',
    label: 'Oval Botani',
    description: 'Potret oval vertikal tinggi ala taman konservatori',
  },
  {
    id: 'classic-circle',
    label: 'Lingkaran Klasik',
    description: 'Medali melingkar halus dengan garis ganda',
  },
];

export const COUNTDOWN_STYLE_OPTIONS: Array<{ id: CountdownBlockStyle; label: string }> = [
  { id: 'sand-colon-bar', label: 'Pita Pasir Klasik (Titik Dua)' },
  { id: 'photo-banner', label: 'Banner Foto Latar' },
  { id: 'arch-capsule', label: 'Kapsul Kubah' },
  { id: 'royal-grid', label: 'Kotak Emas Royal' },
  { id: 'editorial-strip', label: 'Garis Editorial Tipis' },
  { id: 'botanical-pill', label: 'Kartu Botani Lembut' },
];

export const EVENT_STYLE_OPTIONS: Array<{ id: EventBlockStyle; label: string }> = [
  { id: 'highland-chapel-card', label: 'Kubah Kapel Pegunungan' },
  { id: 'photo-backdrop-card', label: 'Kartu Foto Latar Sinematik' },
  { id: 'arched-sanctuary', label: 'Kubah Sakral' },
  { id: 'gilded-plaque', label: 'Plakat Bingkai Ganda' },
  { id: 'editorial-ledger', label: 'Daftar Editorial Minimalis' },
  { id: 'garden-card', label: 'Kartu Taman Elegan' },
  { id: 'postcard-stamp', label: 'Kartu Pos Rustic' },
];

export const STORY_STYLE_OPTIONS: Array<{ id: StoryBlockStyle; label: string }> = [
  { id: 'highland-dome-story', label: 'Kubah Gantung Pegunungan' },
  { id: 'sand-story-spray', label: 'Kisah Cat Air Botani' },
  { id: 'photo-magazine', label: 'Kartu Majalah Berlatar Foto' },
  { id: 'vertical-timeline', label: 'Linimasa Vertikal' },
  { id: 'editorial-chapters', label: 'Bab Editorial Bernomor' },
  { id: 'royal-chronicle', label: 'Kronik Bingkai Klasik' },
  { id: 'postcard-notes', label: 'Catatan Kartu Pos' },
];

export const GALLERY_STYLE_OPTIONS: Array<{ id: GalleryBlockStyle; label: string }> = [
  { id: 'sand-journal-grid', label: 'Grid Jurnal Bersih' },
  { id: 'masonry-showcase', label: 'Kolase Majalah Asimetris' },
  { id: 'arched-mosaic', label: 'Mozaik Kubah' },
  { id: 'editorial-filmstrip', label: 'Strip Film Editorial' },
  { id: 'polaroid-keepsake', label: 'Cetak Polaroid' },
  { id: 'gilded-gallery', label: 'Bingkai Galeri Emas' },
];

/**
 * Maps every one of the 10 template heroVariants to a genuinely distinct architectural
 * section block system (including distinct couple-portrait layouts and signature photo-backdrop sections).
 */
export function resolveTemplateBlockDesign(
  variant: HeroLayoutVariant,
  overrides?: InvitationStyleOverrides
): TemplateBlockDesign {
  let base: TemplateBlockDesign;

  switch (variant) {
    case 'misty-sage-highland':
    case 'misty-sakura-garden':
    case 'misty-azure-hydrangea':
    case 'misty-lavender-valley':
    case 'misty-amber-autumn':
    case 'misty-terracotta-oasis':
    case 'misty-emerald-terrace':
    case 'misty-glacier-fjord':
    case 'misty-twilight-alpine': {
      const kickerMap: Record<string, string> = {
        'misty-sakura-garden': 'Sakura Mist Garden',
        'misty-azure-hydrangea': 'Azure Hydrangea Mist',
        'misty-lavender-valley': 'Lavender Valley Mist',
        'misty-amber-autumn': 'Amber Autumn Highland',
        'misty-terracotta-oasis': 'Terracotta Desert Oasis',
        'misty-emerald-terrace': 'Emerald Tea Terrace',
        'misty-glacier-fjord': 'Glacier Mint Fjord',
        'misty-twilight-alpine': 'Twilight Plum Alpine',
      };
      base = {
        heroStyle: 'misty-sage-highland-cover',
        profileStyle: 'ogee-medallion',
        countdownStyle: 'botanical-pill',
        eventStyle: 'highland-chapel-card',
        storyStyle: 'highland-dome-story',
        galleryStyle: 'arched-mosaic',
        sectionKicker: kickerMap[variant] || 'Misty Sage Highland',
      };
      break;
    }

    case 'sand-botanical':
      base = {
        heroStyle: 'sand-botanical-cover',
        profileStyle: 'sand-botanical-cards',
        countdownStyle: 'sand-colon-bar',
        eventStyle: 'garden-card',
        storyStyle: 'sand-story-spray',
        galleryStyle: 'sand-journal-grid',
        sectionKicker: 'Sand Botanical',
      };
      break;

    case 'batak-ulos-ribbon':
      base = {
        heroStyle: 'royal-frame',
        profileStyle: 'diamond-crest',
        countdownStyle: 'royal-grid',
        eventStyle: 'gilded-plaque',
        storyStyle: 'royal-chronicle',
        galleryStyle: 'gilded-gallery',
        sectionKicker: 'Adat Batak Ulos',
      };
      break;

    case 'sage-watercolor-deck':
      base = {
        heroStyle: 'sanctuary-arch',
        profileStyle: 'overlap-showcase',
        countdownStyle: 'botanical-pill',
        eventStyle: 'garden-card',
        storyStyle: 'sand-story-spray',
        galleryStyle: 'masonry-showcase',
        sectionKicker: 'Sage Watercolor',
      };
      break;

    case 'noir-aysha-spotlight':
      base = {
        heroStyle: 'editorial-masthead',
        profileStyle: 'full-photo-card',
        countdownStyle: 'editorial-strip',
        eventStyle: 'photo-backdrop-card',
        storyStyle: 'editorial-chapters',
        galleryStyle: 'editorial-filmstrip',
        sectionKicker: 'Noir Couture',
      };
      break;

    case 'ivory-lantern-arch':
      base = {
        heroStyle: 'sanctuary-arch',
        profileStyle: 'arch-sanctuary',
        countdownStyle: 'arch-capsule',
        eventStyle: 'arched-sanctuary',
        storyStyle: 'vertical-timeline',
        galleryStyle: 'arched-mosaic',
        sectionKicker: 'Walimatul Urs',
      };
      break;

    case 'phinisi-blush-ribbon':
      base = {
        heroStyle: 'floral-oval',
        profileStyle: 'polaroid-tilt',
        countdownStyle: 'botanical-pill',
        eventStyle: 'garden-card',
        storyStyle: 'photo-magazine',
        galleryStyle: 'polaroid-keepsake',
        sectionKicker: 'Phinisi Blush',
      };
      break;

    case 'framed-arch':
      base = {
        heroStyle: 'sanctuary-arch',
        profileStyle: 'arch-sanctuary',
        countdownStyle: 'arch-capsule',
        eventStyle: 'arched-sanctuary',
        storyStyle: 'vertical-timeline',
        galleryStyle: 'arched-mosaic',
        sectionKicker: 'Klasik Abadi',
      };
      break;

    case 'royal-crest':
      base = {
        heroStyle: 'royal-frame',
        profileStyle: 'full-photo-card',
        countdownStyle: 'photo-banner',
        eventStyle: 'gilded-plaque',
        storyStyle: 'royal-chronicle',
        galleryStyle: 'gilded-gallery',
        sectionKicker: 'Sovereign Couture',
        defaultSectionBackgrounds: {
          couple_intro: {
            imageUrl: GENERATED_ASSETS.weddingCeremonyVenue,
            overlayTone: 'dark',
            overlayOpacity: 0.72,
            blurPx: 2,
          },
        },
      };
      break;

    case 'minimal-monogram':
      base = {
        heroStyle: 'editorial-masthead',
        profileStyle: 'editorial-split',
        countdownStyle: 'editorial-strip',
        eventStyle: 'editorial-ledger',
        storyStyle: 'editorial-chapters',
        galleryStyle: 'editorial-filmstrip',
        sectionKicker: 'Minimalis Arsitektural',
      };
      break;

    case 'floral-wreath':
      base = {
        heroStyle: 'floral-oval',
        profileStyle: 'botanical-oval',
        countdownStyle: 'arch-capsule',
        eventStyle: 'garden-card',
        storyStyle: 'vertical-timeline',
        galleryStyle: 'polaroid-keepsake',
        sectionKicker: 'Taman Romantis',
        defaultSectionBackgrounds: {
          wedding_date: {
            imageUrl: GENERATED_ASSETS.ornamentRomanticBlush,
            overlayTone: 'light',
            overlayOpacity: 0.62,
            blurPx: 0,
          },
        },
      };
      break;

    case 'rustic-postcard':
      base = {
        heroStyle: 'postcard-hero',
        profileStyle: 'polaroid-tilt',
        countdownStyle: 'botanical-pill',
        eventStyle: 'postcard-stamp',
        storyStyle: 'postcard-notes',
        galleryStyle: 'polaroid-keepsake',
        sectionKicker: 'Kisah Hangat',
      };
      break;

    case 'botanical-split':
      base = {
        heroStyle: 'sanctuary-arch',
        profileStyle: 'overlap-showcase',
        countdownStyle: 'botanical-pill',
        eventStyle: 'photo-backdrop-card',
        storyStyle: 'photo-magazine',
        galleryStyle: 'masonry-showcase',
        sectionKicker: 'Konservatori Botani',
      };
      break;

    case 'javanese-heritage':
      base = {
        heroStyle: 'royal-frame',
        profileStyle: 'diamond-crest',
        countdownStyle: 'royal-grid',
        eventStyle: 'gilded-plaque',
        storyStyle: 'royal-chronicle',
        galleryStyle: 'gilded-gallery',
        sectionKicker: 'Warisan Keraton',
        defaultSectionBackgrounds: {
          closing: {
            imageUrl: GENERATED_ASSETS.ornamentJavaneseHeritage,
            overlayTone: 'dark',
            overlayOpacity: 0.72,
            blurPx: 1,
          },
        },
      };
      break;

    case 'islamic-mihrab':
      base = {
        heroStyle: 'sanctuary-arch',
        profileStyle: 'arch-sanctuary',
        countdownStyle: 'arch-capsule',
        eventStyle: 'arched-sanctuary',
        storyStyle: 'royal-chronicle',
        galleryStyle: 'arched-mosaic',
        sectionKicker: 'Sakinah Mawaddah Warahmah',
        defaultSectionBackgrounds: {
          couple_intro: {
            imageUrl: GENERATED_ASSETS.floralEmeraldGold,
            overlayTone: 'dark',
            overlayOpacity: 0.76,
            blurPx: 2,
          },
        },
      };
      break;

    case 'editorial-magazine':
      base = {
        heroStyle: 'editorial-masthead',
        profileStyle: 'full-photo-card',
        countdownStyle: 'photo-banner',
        eventStyle: 'photo-backdrop-card',
        storyStyle: 'photo-magazine',
        galleryStyle: 'masonry-showcase',
        sectionKicker: 'Edisi Spesial',
        defaultSectionBackgrounds: {
          wedding_date: {
            imageUrl: GENERATED_ASSETS.weddingCoupleHero,
            overlayTone: 'dark',
            overlayOpacity: 0.65,
            blurPx: 1,
          },
        },
      };
      break;

    case 'cultural-medallion':
    default:
      base = {
        heroStyle: 'royal-frame',
        profileStyle: 'diamond-crest',
        countdownStyle: 'royal-grid',
        eventStyle: 'gilded-plaque',
        storyStyle: 'royal-chronicle',
        galleryStyle: 'gilded-gallery',
        sectionKicker: 'Adat Nusantara',
      };
      break;
  }

  return {
    ...base,
    profileStyle: overrides?.profileStyle || base.profileStyle,
    countdownStyle: overrides?.countdownStyle || base.countdownStyle,
    eventStyle: overrides?.eventStyle || base.eventStyle,
    storyStyle: overrides?.storyStyle || base.storyStyle,
    galleryStyle: overrides?.galleryStyle || base.galleryStyle,
  };
}
