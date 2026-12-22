import { HeroLayoutVariant } from '../types';
import { GENERATED_ASSETS } from './assets';

export type MistyFrameShape = 'ogee' | 'sakura-arch' | 'azure-chamfer' | 'lavender-oval';

export interface MistyFrameGeometry {
  shape: MistyFrameShape;
  unitPath: string;
  svgPath: string;
  innerScaleX: number;
  innerScaleY: number;
  dashedOuter?: boolean;
  accentStyle: 'none' | 'sakura-apex' | 'azure-diamonds' | 'lavender-beads';
}

export const MISTY_FRAME_GEOMETRY: Record<MistyFrameShape, MistyFrameGeometry> = {
  /** Misty Sage Highland: Signature pointed scalloped Ogee Medallion */
  ogee: {
    shape: 'ogee',
    unitPath:
      'M 0.5 0.015 C 0.44 0.08 0.34 0.135 0.21 0.155 C 0.115 0.17 0.08 0.235 0.105 0.335 C 0.025 0.43 0.025 0.57 0.105 0.665 C 0.08 0.765 0.115 0.83 0.21 0.845 C 0.34 0.865 0.44 0.92 0.5 0.985 C 0.56 0.92 0.66 0.865 0.79 0.845 C 0.885 0.83 0.92 0.765 0.895 0.665 C 0.975 0.57 0.975 0.43 0.895 0.335 C 0.92 0.235 0.885 0.17 0.79 0.155 C 0.66 0.135 0.56 0.08 0.5 0.015 Z',
    svgPath:
      'M 50 1.5 C 44 8 34 13.5 21 15.5 C 11.5 17 8 23.5 10.5 33.5 C 2.5 43 2.5 57 10.5 66.5 C 8 76.5 11.5 83 21 84.5 C 34 86.5 44 92 50 98.5 C 56 92 66 86.5 79 84.5 C 88.5 83 92 76.5 89.5 66.5 C 97.5 57 97.5 43 89.5 33.5 C 92 23.5 88.5 17 79 15.5 C 66 13.5 56 8 50 1.5 Z',
    innerScaleX: 0.955,
    innerScaleY: 0.962,
    accentStyle: 'none',
  },
  /** Sakura Mist Garden: Soft Cathedral-Blossom Rounded Arch with Petal Finials */
  'sakura-arch': {
    shape: 'sakura-arch',
    unitPath:
      'M 0.5 0.02 C 0.24 0.02 0.07 0.16 0.07 0.37 L 0.07 0.78 C 0.07 0.91 0.2 0.98 0.5 0.98 C 0.8 0.98 0.93 0.91 0.93 0.78 L 0.93 0.37 C 0.93 0.16 0.76 0.02 0.5 0.02 Z',
    svgPath:
      'M 50 2 C 24 2 7 16 7 37 L 7 78 C 7 91 20 98 50 98 C 80 98 93 91 93 78 L 93 37 C 93 16 76 2 50 2 Z',
    innerScaleX: 0.935,
    innerScaleY: 0.95,
    accentStyle: 'sakura-apex',
  },
  /** Azure Hydrangea Mist: Regency Concave-Corner Architectural Octagon Frame */
  'azure-chamfer': {
    shape: 'azure-chamfer',
    unitPath:
      'M 0.19 0.03 L 0.81 0.03 C 0.81 0.11 0.88 0.16 0.96 0.16 L 0.96 0.84 C 0.88 0.84 0.81 0.89 0.81 0.97 L 0.19 0.97 C 0.19 0.89 0.12 0.84 0.04 0.84 L 0.04 0.16 C 0.12 0.16 0.19 0.11 0.19 0.03 Z',
    svgPath:
      'M 19 3 L 81 3 C 81 11 88 16 96 16 L 96 84 C 88 84 81 89 81 97 L 19 97 C 19 89 12 84 4 84 L 4 16 C 12 16 19 11 19 3 Z',
    innerScaleX: 0.925,
    innerScaleY: 0.94,
    accentStyle: 'azure-diamonds',
  },
  /** Lavender Valley Mist: French Provence Château Oval Cartouche with Delicate Beaded Rim */
  'lavender-oval': {
    shape: 'lavender-oval',
    unitPath:
      'M 0.5 0.02 C 0.79 0.02 0.96 0.22 0.96 0.5 C 0.96 0.78 0.79 0.98 0.5 0.98 C 0.21 0.98 0.04 0.78 0.04 0.5 C 0.04 0.22 0.21 0.02 0.5 0.02 Z',
    svgPath:
      'M 50 2 C 79 2 96 22 96 50 C 96 78 79 98 50 98 C 21 98 4 78 4 50 C 4 22 21 2 50 2 Z',
    innerScaleX: 0.935,
    innerScaleY: 0.948,
    dashedOuter: true,
    accentStyle: 'lavender-beads',
  },
};

export interface MistyVisualPack {
  variant: HeroLayoutVariant;
  frameShape: MistyFrameShape;
  cardOuterClass: string;
  storyDomeClass: string;
  bgImage: string;
  floralBottom: string;
  floralSide: string;
  baseBg: string;
  bandBg: string;
  textColor: string;
  mutedColor: string;
  kickerColor: string;
  splashScrim: string;
  closingScrim: string;
  storyScrim: string;
  medallionGradient: string;
  medallionStroke: string;
  desktopAsideBg: string;
  dockBg: string;
  dockAccent: string;
  dockActiveBg: string;
  floralShadow: string;
  bgAlt: string;
}

const MISTY_PACKS: Record<string, MistyVisualPack> = {
  'misty-sage-highland': {
    variant: 'misty-sage-highland',
    frameShape: 'ogee',
    cardOuterClass: 'rounded-2xl border border-white/35',
    storyDomeClass: 'rounded-b-full border-x-2 border-b-2 border-white/80',
    bgImage: GENERATED_ASSETS.mistyHighlandBg,
    floralBottom: GENERATED_ASSETS.highlandFloralBottom,
    floralSide: GENERATED_ASSETS.highlandFloralSide,
    baseBg: '#E8F1EC',
    bandBg: '#95AE9B',
    textColor: '#24352C',
    mutedColor: '#4B6154',
    kickerColor: '#3F5548',
    splashScrim:
      'linear-gradient(180deg, rgba(232,241,236,0.52) 0%, rgba(232,241,236,0.22) 50%, rgba(149,174,155,0.42) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(149,174,155,0.44) 0%, rgba(232,241,236,0.34) 48%, rgba(232,241,236,0.62) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(149,174,155,0.22) 0%, rgba(232,241,236,0.72) 42%, rgba(232,241,236,0.88) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(244,250,247,0.78) 0%, rgba(232,242,237,0.62) 55%, rgba(240,247,243,0.82) 100%)',
    medallionStroke: 'rgba(255,255,255,0.92)',
    desktopAsideBg: '#23322A',
    dockBg: 'rgba(32, 49, 39, 0.90)',
    dockAccent: '#C8DFCE',
    dockActiveBg: '#73917B',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(32,48,38,0.16)]',
    bgAlt: 'Pegunungan berkabut hijau sage',
  },
  'misty-sakura-garden': {
    variant: 'misty-sakura-garden',
    frameShape: 'sakura-arch',
    cardOuterClass: 'rounded-t-[110px] rounded-b-3xl border-2 border-white/55',
    storyDomeClass: 'rounded-t-[120px] rounded-b-2xl border-2 border-white/85 mt-6',
    bgImage: GENERATED_ASSETS.sakuraMistBg,
    floralBottom: GENERATED_ASSETS.sakuraFloralBottom,
    floralSide: GENERATED_ASSETS.sakuraFloralSide,
    baseBg: '#F9F0F1',
    bandBg: '#C18493',
    textColor: '#412830',
    mutedColor: '#76515D',
    kickerColor: '#694450',
    splashScrim:
      'linear-gradient(180deg, rgba(250,241,242,0.52) 0%, rgba(250,241,242,0.22) 50%, rgba(193,132,147,0.36) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(193,132,147,0.40) 0%, rgba(250,241,242,0.34) 48%, rgba(250,241,242,0.64) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(193,132,147,0.20) 0%, rgba(249,240,241,0.74) 42%, rgba(249,240,241,0.90) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(255,250,251,0.82) 0%, rgba(250,240,242,0.66) 55%, rgba(254,247,248,0.84) 100%)',
    medallionStroke: 'rgba(255,255,255,0.95)',
    desktopAsideBg: '#3A232A',
    dockBg: 'rgba(66, 39, 48, 0.90)',
    dockAccent: '#F3D0D8',
    dockActiveBg: '#B56E7E',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(88,48,60,0.15)]',
    bgAlt: 'Lembah berkabut bunga sakura fajar',
  },
  'misty-azure-hydrangea': {
    variant: 'misty-azure-hydrangea',
    frameShape: 'azure-chamfer',
    cardOuterClass: 'rounded-lg border-2 border-double border-white/65',
    storyDomeClass: 'rounded-xl border-2 border-double border-white/85 mt-6',
    bgImage: GENERATED_ASSETS.azureMistBg,
    floralBottom: GENERATED_ASSETS.azureFloralBottom,
    floralSide: GENERATED_ASSETS.azureFloralSide,
    baseBg: '#EAF1F8',
    bandBg: '#7C9CB9',
    textColor: '#213447',
    mutedColor: '#4C6680',
    kickerColor: '#3C5670',
    splashScrim:
      'linear-gradient(180deg, rgba(236,243,250,0.5) 0%, rgba(236,243,250,0.2) 50%, rgba(124,156,185,0.40) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(124,156,185,0.42) 0%, rgba(236,243,250,0.34) 48%, rgba(236,243,250,0.64) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(124,156,185,0.20) 0%, rgba(234,241,248,0.74) 42%, rgba(234,241,248,0.90) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(248,252,255,0.82) 0%, rgba(235,244,252,0.66) 55%, rgba(244,249,254,0.84) 100%)',
    medallionStroke: 'rgba(255,255,255,0.95)',
    desktopAsideBg: '#1F3042',
    dockBg: 'rgba(30, 48, 66, 0.90)',
    dockAccent: '#C9DFF5',
    dockActiveBg: '#5C82A8',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(30,52,76,0.16)]',
    bgAlt: 'Pegunungan berkabut biru hidrangea',
  },
  'misty-lavender-valley': {
    variant: 'misty-lavender-valley',
    frameShape: 'lavender-oval',
    cardOuterClass: 'rounded-[36px] border border-dashed border-white/65',
    storyDomeClass: 'rounded-full border-2 border-white/85 mt-6',
    bgImage: GENERATED_ASSETS.lavenderMistBg,
    floralBottom: GENERATED_ASSETS.lavenderFloralBottom,
    floralSide: GENERATED_ASSETS.lavenderFloralSide,
    baseBg: '#F3EFF8',
    bandBg: '#9B87B7',
    textColor: '#352B44',
    mutedColor: '#66587C',
    kickerColor: '#584B6E',
    splashScrim:
      'linear-gradient(180deg, rgba(246,242,250,0.5) 0%, rgba(246,242,250,0.2) 50%, rgba(155,135,183,0.40) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(155,135,183,0.42) 0%, rgba(246,242,250,0.34) 48%, rgba(246,242,250,0.64) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(155,135,183,0.20) 0%, rgba(243,239,248,0.74) 42%, rgba(243,239,248,0.90) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(252,250,255,0.82) 0%, rgba(244,239,250,0.66) 55%, rgba(250,247,254,0.84) 100%)',
    medallionStroke: 'rgba(255,255,255,0.95)',
    desktopAsideBg: '#2F253D',
    dockBg: 'rgba(51, 40, 68, 0.90)',
    dockAccent: '#DFD2F3',
    dockActiveBg: '#836FA3',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(58,42,80,0.16)]',
    bgAlt: 'Perbukitan berkabut lavender provence',
  },
};

export function isMistyBotanicalVariant(variant: HeroLayoutVariant | string): boolean {
  return variant in MISTY_PACKS;
}

export function getMistyVisualPack(variant: HeroLayoutVariant | string): MistyVisualPack {
  return MISTY_PACKS[variant] || MISTY_PACKS['misty-sage-highland'];
}
