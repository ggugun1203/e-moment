import { HeroLayoutVariant } from '../types';
import { GENERATED_ASSETS } from './assets';

export type MistyFrameShape =
  | 'ogee'
  | 'sakura-arch'
  | 'azure-chamfer'
  | 'lavender-oval'
  | 'autumn-gable'
  | 'oasis-keyhole'
  | 'terrace-lotus'
  | 'fjord-crest'
  | 'alpine-quatrefoil';

export interface MistyFrameGeometry {
  shape: MistyFrameShape;
  unitPath: string;
  svgPath: string;
  innerScaleX: number;
  innerScaleY: number;
  dashedOuter?: boolean;
  accentStyle:
    | 'none'
    | 'sakura-apex'
    | 'azure-diamonds'
    | 'lavender-beads'
    | 'autumn-finial'
    | 'oasis-stars'
    | 'terrace-petals'
    | 'fjord-chevrons'
    | 'alpine-rosette';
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
  /** Amber Autumn Highland: Peaked chalet-lancet arch with warm top finial */
  'autumn-gable': {
    shape: 'autumn-gable',
    unitPath:
      'M 0.5 0.015 C 0.34 0.095 0.16 0.155 0.065 0.275 L 0.065 0.84 C 0.065 0.915 0.115 0.96 0.19 0.965 L 0.81 0.965 C 0.885 0.96 0.935 0.915 0.935 0.84 L 0.935 0.275 C 0.84 0.155 0.66 0.095 0.5 0.015 Z',
    svgPath:
      'M 50 1.5 C 34 9.5 16 15.5 6.5 27.5 L 6.5 84 C 6.5 91.5 11.5 96 19 96.5 L 81 96.5 C 88.5 96 93.5 91.5 93.5 84 L 93.5 27.5 C 84 15.5 66 9.5 50 1.5 Z',
    innerScaleX: 0.935,
    innerScaleY: 0.945,
    accentStyle: 'autumn-finial',
  },
  /** Terracotta Desert Oasis: Mediterranean horseshoe scalloped courtyard arch */
  'oasis-keyhole': {
    shape: 'oasis-keyhole',
    unitPath:
      'M 0.5 0.02 C 0.24 0.02 0.06 0.18 0.06 0.38 C 0.06 0.49 0.11 0.56 0.12 0.62 L 0.12 0.91 C 0.12 0.955 0.165 0.975 0.22 0.975 L 0.78 0.975 C 0.835 0.975 0.88 0.955 0.88 0.91 L 0.88 0.62 C 0.89 0.56 0.94 0.49 0.94 0.38 C 0.94 0.18 0.76 0.02 0.5 0.02 Z',
    svgPath:
      'M 50 2 C 24 2 6 18 6 38 C 6 49 11 56 12 62 L 12 91 C 12 95.5 16.5 97.5 22 97.5 L 78 97.5 C 83.5 97.5 88 95.5 88 91 L 88 62 C 89 56 94 49 94 38 C 94 18 76 2 50 2 Z',
    innerScaleX: 0.93,
    innerScaleY: 0.948,
    accentStyle: 'oasis-stars',
  },
  /** Emerald Tea Terrace: Graceful tiered lotus-pavilion arch */
  'terrace-lotus': {
    shape: 'terrace-lotus',
    unitPath:
      'M 0.5 0.012 C 0.45 0.08 0.36 0.11 0.25 0.125 C 0.14 0.14 0.075 0.22 0.075 0.35 L 0.075 0.80 C 0.075 0.90 0.18 0.96 0.5 0.985 C 0.82 0.96 0.925 0.90 0.925 0.80 L 0.925 0.35 C 0.925 0.22 0.86 0.14 0.75 0.125 C 0.64 0.11 0.55 0.08 0.5 0.012 Z',
    svgPath:
      'M 50 1.2 C 45 8 36 11 25 12.5 C 14 14 7.5 22 7.5 35 L 7.5 80 C 7.5 90 18 96 50 98.5 C 82 96 92.5 90 92.5 80 L 92.5 35 C 92.5 22 86 14 75 12.5 C 64 11 55 8 50 1.2 Z',
    innerScaleX: 0.94,
    innerScaleY: 0.952,
    accentStyle: 'terrace-petals',
  },
  /** Glacier Mint Fjord: Crisp Nordic faceted hexagon-crest frame */
  'fjord-crest': {
    shape: 'fjord-crest',
    unitPath:
      'M 0.5 0.018 L 0.91 0.165 L 0.95 0.25 L 0.95 0.75 L 0.91 0.835 L 0.5 0.982 L 0.09 0.835 L 0.05 0.75 L 0.05 0.25 L 0.09 0.165 Z',
    svgPath:
      'M 50 1.8 L 91 16.5 L 95 25 L 95 75 L 91 83.5 L 50 98.2 L 9 83.5 L 5 75 L 5 25 L 9 16.5 Z',
    innerScaleX: 0.925,
    innerScaleY: 0.942,
    accentStyle: 'fjord-chevrons',
  },
  /** Twilight Plum Alpine: Soft romantic Gothic quatrefoil cartouche */
  'alpine-quatrefoil': {
    shape: 'alpine-quatrefoil',
    unitPath:
      'M 0.5 0.018 C 0.68 0.018 0.76 0.10 0.79 0.19 C 0.90 0.20 0.955 0.31 0.955 0.5 C 0.955 0.69 0.90 0.80 0.79 0.81 C 0.76 0.90 0.68 0.982 0.5 0.982 C 0.32 0.982 0.24 0.90 0.21 0.81 C 0.10 0.80 0.045 0.69 0.045 0.5 C 0.045 0.31 0.10 0.20 0.21 0.19 C 0.24 0.10 0.32 0.018 0.5 0.018 Z',
    svgPath:
      'M 50 1.8 C 68 1.8 76 10 79 19 C 90 20 95.5 31 95.5 50 C 95.5 69 90 80 79 81 C 76 90 68 98.2 50 98.2 C 32 98.2 24 90 21 81 C 10 80 4.5 69 4.5 50 C 4.5 31 10 20 21 19 C 24 10 32 1.8 50 1.8 Z',
    innerScaleX: 0.93,
    innerScaleY: 0.946,
    dashedOuter: true,
    accentStyle: 'alpine-rosette',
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
  'misty-amber-autumn': {
    variant: 'misty-amber-autumn',
    frameShape: 'autumn-gable',
    cardOuterClass: 'rounded-xl border border-white/55',
    storyDomeClass: 'rounded-t-[90px] rounded-b-xl border-2 border-white/80 mt-6',
    bgImage: GENERATED_ASSETS.amberAutumnBg,
    floralBottom: GENERATED_ASSETS.amberAutumnFloralBottom,
    floralSide: GENERATED_ASSETS.amberAutumnFloralSide,
    baseBg: '#F6EFE4',
    bandBg: '#B78152',
    textColor: '#3A261B',
    mutedColor: '#73533F',
    kickerColor: '#8B5434',
    splashScrim:
      'linear-gradient(180deg, rgba(248,240,228,0.52) 0%, rgba(248,240,228,0.20) 50%, rgba(183,129,82,0.38) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(183,129,82,0.40) 0%, rgba(248,240,228,0.34) 48%, rgba(248,240,228,0.64) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(183,129,82,0.22) 0%, rgba(246,239,228,0.74) 42%, rgba(246,239,228,0.90) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(255,251,244,0.84) 0%, rgba(247,238,225,0.66) 55%, rgba(253,247,238,0.85) 100%)',
    medallionStroke: 'rgba(255,250,242,0.95)',
    desktopAsideBg: '#362319',
    dockBg: 'rgba(56, 36, 25, 0.90)',
    dockAccent: '#F2D3B1',
    dockActiveBg: '#A9673B',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(74,42,24,0.16)]',
    bgAlt: 'Pegunungan berkabut musim gugur keemasan',
  },
  'misty-terracotta-oasis': {
    variant: 'misty-terracotta-oasis',
    frameShape: 'oasis-keyhole',
    cardOuterClass: 'rounded-t-[96px] rounded-b-2xl border border-white/60',
    storyDomeClass: 'rounded-t-[110px] rounded-b-lg border-2 border-white/85 mt-6',
    bgImage: GENERATED_ASSETS.terracottaOasisBg,
    floralBottom: GENERATED_ASSETS.terracottaOasisFloralBottom,
    floralSide: GENERATED_ASSETS.terracottaOasisFloralSide,
    baseBg: '#F8EFE8',
    bandBg: '#C48A75',
    textColor: '#432B23',
    mutedColor: '#7D584B',
    kickerColor: '#8F5643',
    splashScrim:
      'linear-gradient(180deg, rgba(250,241,234,0.52) 0%, rgba(250,241,234,0.20) 50%, rgba(196,138,117,0.36) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(196,138,117,0.38) 0%, rgba(250,241,234,0.34) 48%, rgba(250,241,234,0.64) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(196,138,117,0.20) 0%, rgba(248,239,232,0.75) 42%, rgba(248,239,232,0.90) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(255,250,246,0.84) 0%, rgba(248,237,229,0.66) 55%, rgba(253,246,241,0.86) 100%)',
    medallionStroke: 'rgba(255,251,248,0.96)',
    desktopAsideBg: '#3D2720',
    dockBg: 'rgba(64, 41, 33, 0.90)',
    dockAccent: '#F3D2C4',
    dockActiveBg: '#B46954',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(92,50,38,0.14)]',
    bgAlt: 'Lembah bukit pasir dan oase berkabut fajar',
  },
  'misty-emerald-terrace': {
    variant: 'misty-emerald-terrace',
    frameShape: 'terrace-lotus',
    cardOuterClass: 'rounded-2xl border-2 border-white/55',
    storyDomeClass: 'rounded-b-[110px] rounded-t-xl border-2 border-white/85 mt-6',
    bgImage: GENERATED_ASSETS.emeraldTerraceBg,
    floralBottom: GENERATED_ASSETS.emeraldTerraceFloralBottom,
    floralSide: GENERATED_ASSETS.emeraldTerraceFloralSide,
    baseBg: '#EBF3EE',
    bandBg: '#5C856F',
    textColor: '#1E352B',
    mutedColor: '#476556',
    kickerColor: '#2D5D4B',
    splashScrim:
      'linear-gradient(180deg, rgba(238,246,241,0.52) 0%, rgba(238,246,241,0.20) 50%, rgba(92,133,111,0.36) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(92,133,111,0.40) 0%, rgba(238,246,241,0.32) 48%, rgba(238,246,241,0.62) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(92,133,111,0.20) 0%, rgba(235,243,238,0.74) 42%, rgba(235,243,238,0.90) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(249,253,250,0.84) 0%, rgba(236,245,239,0.66) 55%, rgba(245,251,247,0.86) 100%)',
    medallionStroke: 'rgba(255,255,255,0.95)',
    desktopAsideBg: '#1C3328',
    dockBg: 'rgba(27, 51, 40, 0.90)',
    dockAccent: '#C5E1D2',
    dockActiveBg: '#3D725B',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(24,52,40,0.16)]',
    bgAlt: 'Terasering kebun teh pegunungan berkabut zamrud',
  },
  'misty-glacier-fjord': {
    variant: 'misty-glacier-fjord',
    frameShape: 'fjord-crest',
    cardOuterClass: 'rounded-md border border-double border-white/70',
    storyDomeClass: 'rounded-lg border-2 border-double border-white/85 mt-6',
    bgImage: GENERATED_ASSETS.glacierFjordBg,
    floralBottom: GENERATED_ASSETS.glacierFjordFloralBottom,
    floralSide: GENERATED_ASSETS.glacierFjordFloralSide,
    baseBg: '#EAF3F4',
    bandBg: '#6F999F',
    textColor: '#1C3438',
    mutedColor: '#48686E',
    kickerColor: '#37676E',
    splashScrim:
      'linear-gradient(180deg, rgba(236,245,246,0.52) 0%, rgba(236,245,246,0.18) 50%, rgba(111,153,159,0.38) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(111,153,159,0.40) 0%, rgba(236,245,246,0.32) 48%, rgba(236,245,246,0.62) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(111,153,159,0.20) 0%, rgba(234,243,244,0.74) 42%, rgba(234,243,244,0.90) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(248,253,254,0.84) 0%, rgba(234,245,247,0.66) 55%, rgba(244,250,251,0.86) 100%)',
    medallionStroke: 'rgba(255,255,255,0.96)',
    desktopAsideBg: '#193034',
    dockBg: 'rgba(25, 48, 52, 0.90)',
    dockAccent: '#C5E4E7',
    dockActiveBg: '#467D84',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(24,54,59,0.15)]',
    bgAlt: 'Danau fjord dan pegunungan es berkabut biru mint',
  },
  'misty-twilight-alpine': {
    variant: 'misty-twilight-alpine',
    frameShape: 'alpine-quatrefoil',
    cardOuterClass: 'rounded-[32px] border border-dashed border-white/65',
    storyDomeClass: 'rounded-full border-2 border-white/85 mt-6',
    bgImage: GENERATED_ASSETS.twilightAlpineBg,
    floralBottom: GENERATED_ASSETS.twilightAlpineFloralBottom,
    floralSide: GENERATED_ASSETS.twilightAlpineFloralSide,
    baseBg: '#F4EEF2',
    bandBg: '#8E6880',
    textColor: '#2E1E29',
    mutedColor: '#664E5E',
    kickerColor: '#6D4660',
    splashScrim:
      'linear-gradient(180deg, rgba(246,240,244,0.52) 0%, rgba(246,240,244,0.20) 50%, rgba(142,104,128,0.40) 100%)',
    closingScrim:
      'linear-gradient(180deg, rgba(142,104,128,0.42) 0%, rgba(246,240,244,0.34) 48%, rgba(246,240,244,0.64) 100%)',
    storyScrim:
      'linear-gradient(180deg, rgba(142,104,128,0.22) 0%, rgba(244,238,242,0.75) 42%, rgba(244,238,242,0.90) 100%)',
    medallionGradient:
      'linear-gradient(180deg, rgba(253,249,252,0.84) 0%, rgba(244,236,241,0.66) 55%, rgba(250,245,248,0.86) 100%)',
    medallionStroke: 'rgba(255,252,254,0.96)',
    desktopAsideBg: '#2C1C27',
    dockBg: 'rgba(46, 30, 41, 0.90)',
    dockAccent: '#E7C9DC',
    dockActiveBg: '#7A4E6B',
    floralShadow: 'drop-shadow-[0_6px_14px_rgba(58,34,50,0.18)]',
    bgAlt: 'Pegunungan Alpen berkabut senja ungu plum dan lentera hangat',
  },
};

export function isMistyBotanicalVariant(variant: HeroLayoutVariant | string): boolean {
  return variant in MISTY_PACKS;
}

export function getMistyVisualPack(variant: HeroLayoutVariant | string): MistyVisualPack {
  return MISTY_PACKS[variant] || MISTY_PACKS['misty-sage-highland'];
}
