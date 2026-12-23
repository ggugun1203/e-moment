export type WeddingConceptId =
  | 'kua_intimate'
  | 'rumah_tenda'
  | 'gedung_modern'
  | 'adat_nusantara'
  | 'hotel_all_in';

export type RegionTierId = 'jabodetabek' | 'kota_besar' | 'kabupaten';
export type ReceptionTime = 'siang' | 'malam';
export type BudgetMode = 'auto_percent' | 'custom_nominal';
export type SavingsSplitMode = 'equal' | 'custom' | 'single';

export type BudgetCategoryId =
  | 'katering'
  | 'venue'
  | 'dekorasi'
  | 'dokumentasi'
  | 'mua_busana'
  | 'undangan_suvenir_kua'
  | 'mc_hiburan_wo'
  | 'seserahan_mahar'
  | 'dana_darurat';

export interface WeddingConceptPreset {
  id: WeddingConceptId;
  label: string;
  shortDesc: string;
  defaultGuestsInvites: number;
  defaultPeoplePerInvite: number;
  defaultAttendancePct: number;
  defaultCrewAndFamily: number;
  defaultCateringPricePerPax: number; // baseline for kota_besar (Rp)
  defaultTargetBudget: number;
  suggestedStallCount: number;
  /** Default % allocation summing to 100 */
  allocations: Record<BudgetCategoryId, number>;
}

export interface RegionTierConfig {
  id: RegionTierId;
  label: string;
  shortDesc: string;
  multiplier: number;
}

export interface BudgetCategoryMeta {
  id: BudgetCategoryId;
  label: string;
  detail: string;
  color: string;
  /** Benchmark range from Indonesian wedding planners */
  benchmarkRange: string;
}

export interface CalculatorState {
  concept: WeddingConceptId;
  region: RegionTierId;
  budgetMode: BudgetMode;
  targetBudget: number;
  includeSeserahan: boolean;
  kuaOutsideOffice: boolean;
  // Guest & Catering inputs
  invitationsSent: number;
  peoplePerInvite: number;
  attendancePct: number;
  crewAndFamily: number;
  bufferGuestPct: number;
  receptionTime: ReceptionTime;
  stallMultiplier: number; // 1.0 - 2.5x of total pax
  stallCount: number; // e.g., 4 macam gubukan
  cateringPricePerPax: number; // estimated buffet cost per pax
  stallPricePerPortion: number; // estimated stall cost per bowl/portion
  // Custom nominal & actual DP tracking
  customAmounts: Record<BudgetCategoryId, number>;
  paidAmounts: Record<BudgetCategoryId, number>;
  // Savings plan
  monthsUntilWedding: number;
  currentSavings: number;
  splitMode: SavingsSplitMode;
  partnerASharePct: number;
}

export const CALCULATOR_STORAGE_KEY = 'emoment_wedding_calculator_v1';

export const BUDGET_CATEGORIES: BudgetCategoryMeta[] = [
  {
    id: 'katering',
    label: 'Katering (Buffet & Gubukan)',
    detail: 'Prasmanan utama, gubukan/stall, dan konsumsi keluarga/panitia',
    color: '#A67C3D',
    benchmarkRange: '35% – 45%',
  },
  {
    id: 'venue',
    label: 'Gedung / Venue / Tenda',
    detail: 'Sewa lokasi, parkir, kebersihan, atau tenda & kursi rumahan',
    color: '#2D6257',
    benchmarkRange: '12% – 20%',
  },
  {
    id: 'dekorasi',
    label: 'Dekorasi & Lighting',
    detail: 'Pelaminan, area akad, gerbang masuk, dan pencahayaan',
    color: '#6E5A4F',
    benchmarkRange: '8% – 12%',
  },
  {
    id: 'dokumentasi',
    label: 'Dokumentasi (Foto & Video)',
    detail: 'Fotografer, videografer, album cetak, dan video teaser',
    color: '#4B5E78',
    benchmarkRange: '8% – 12%',
  },
  {
    id: 'mua_busana',
    label: 'MUA & Busana Pengantin',
    detail: 'Rias akad/resepsi, kebaya/jas, dan busana orang tua',
    color: '#8C4E4E',
    benchmarkRange: '8% – 12%',
  },
  {
    id: 'undangan_suvenir_kua',
    label: 'Undangan, Suvenir & KUA',
    detail: 'Undangan digital/cetak, suvenir tamu, dan administrasi nikah',
    color: '#7A825B',
    benchmarkRange: '3% – 6%',
  },
  {
    id: 'mc_hiburan_wo',
    label: 'MC, Hiburan & WO Hari-H',
    detail: 'Pembawa acara, sound system, musik akustik, dan tim WO',
    color: '#B59268',
    benchmarkRange: '4% – 8%',
  },
  {
    id: 'seserahan_mahar',
    label: 'Seserahan & Mahar',
    detail: 'Hantaran lamaran/akad, kotak seserahan, dan mahar',
    color: '#9F7A70',
    benchmarkRange: '3% – 6%',
  },
  {
    id: 'dana_darurat',
    label: 'Dana Darurat (Buffer)',
    detail: 'Cadangan biaya tak terduga, lembur vendor, dan tip kru',
    color: '#3D3732',
    benchmarkRange: '5% – 10%',
  },
];

export const REGION_TIERS: RegionTierConfig[] = [
  {
    id: 'jabodetabek',
    label: 'Jabodetabek & Bali',
    shortDesc: 'Standar biaya kota metropolitan & destinasi',
    multiplier: 1.25,
  },
  {
    id: 'kota_besar',
    label: 'Kota Besar Lainnya',
    shortDesc: 'Bandung, Surabaya, Yogyakarta, Semarang, Medan',
    multiplier: 1.0,
  },
  {
    id: 'kabupaten',
    label: 'Kota Kecil & Kabupaten',
    shortDesc: 'Biaya vendor & sewa lokasi lebih terjangkau',
    multiplier: 0.78,
  },
];

export const WEDDING_CONCEPTS: WeddingConceptPreset[] = [
  {
    id: 'kua_intimate',
    label: 'KUA & Intimate',
    shortDesc: 'Akad sakral & jamuan hangat keluarga inti',
    defaultGuestsInvites: 35,
    defaultPeoplePerInvite: 1.6,
    defaultAttendancePct: 88,
    defaultCrewAndFamily: 15,
    defaultCateringPricePerPax: 65000,
    defaultTargetBudget: 25000000,
    suggestedStallCount: 2,
    allocations: {
      katering: 28,
      venue: 10,
      dekorasi: 10,
      dokumentasi: 12,
      mua_busana: 14,
      undangan_suvenir_kua: 5,
      mc_hiburan_wo: 4,
      seserahan_mahar: 9,
      dana_darurat: 8,
    },
  },
  {
    id: 'rumah_tenda',
    label: 'Rumah & Tenda',
    shortDesc: 'Resepsi akrab di halaman dengan tenda & prasmanan',
    defaultGuestsInvites: 150,
    defaultPeoplePerInvite: 2.0,
    defaultAttendancePct: 82,
    defaultCrewAndFamily: 40,
    defaultCateringPricePerPax: 48000,
    defaultTargetBudget: 65000000,
    suggestedStallCount: 3,
    allocations: {
      katering: 40,
      venue: 12,
      dekorasi: 10,
      dokumentasi: 9,
      mua_busana: 10,
      undangan_suvenir_kua: 5,
      mc_hiburan_wo: 5,
      seserahan_mahar: 4,
      dana_darurat: 5,
    },
  },
  {
    id: 'gedung_modern',
    label: 'Gedung Modern',
    shortDesc: 'Nasional modern di aula atau gedung serbaguna',
    defaultGuestsInvites: 300,
    defaultPeoplePerInvite: 1.8,
    defaultAttendancePct: 80,
    defaultCrewAndFamily: 60,
    defaultCateringPricePerPax: 75000,
    defaultTargetBudget: 120000000,
    suggestedStallCount: 4,
    allocations: {
      katering: 40,
      venue: 15,
      dekorasi: 10,
      dokumentasi: 9,
      mua_busana: 9,
      undangan_suvenir_kua: 4,
      mc_hiburan_wo: 5,
      seserahan_mahar: 3,
      dana_darurat: 5,
    },
  },
  {
    id: 'adat_nusantara',
    label: 'Adat Nusantara',
    shortDesc: 'Jawa, Sunda, Minang, atau Batak dengan keluarga besar',
    defaultGuestsInvites: 400,
    defaultPeoplePerInvite: 2.2,
    defaultAttendancePct: 82,
    defaultCrewAndFamily: 85,
    defaultCateringPricePerPax: 80000,
    defaultTargetBudget: 185000000,
    suggestedStallCount: 5,
    allocations: {
      katering: 38,
      venue: 14,
      dekorasi: 11,
      dokumentasi: 8,
      mua_busana: 11,
      undangan_suvenir_kua: 4,
      mc_hiburan_wo: 6,
      seserahan_mahar: 3,
      dana_darurat: 5,
    },
  },
  {
    id: 'hotel_all_in',
    label: 'Hotel / All-In',
    shortDesc: 'Paket gabungan venue & katering di hotel atau ballroom',
    defaultGuestsInvites: 250,
    defaultPeoplePerInvite: 1.8,
    defaultAttendancePct: 82,
    defaultCrewAndFamily: 50,
    defaultCateringPricePerPax: 185000,
    defaultTargetBudget: 220000000,
    suggestedStallCount: 4,
    allocations: {
      katering: 44,
      venue: 16,
      dekorasi: 9,
      dokumentasi: 8,
      mua_busana: 8,
      undangan_suvenir_kua: 3,
      mc_hiburan_wo: 5,
      seserahan_mahar: 2,
      dana_darurat: 5,
    },
  },
];

export const CALCULATOR_FAQS = [
  {
    question: 'Bagaimana rumus standar menghitung porsi katering pernikahan di Indonesia?',
    answer:
      'Gunakan rumus (Jumlah Undangan × Rata-rata Orang per Undangan) × Persentase Kehadiran, lalu tambahkan porsi keluarga inti/panitia dan cadangan 10%. Rata-rata tamu di Indonesia adalah 1,8 orang per undangan untuk acara modern dan 2,2 orang untuk acara adat dengan keluarga besar.',
  },
  {
    question: 'Apa beda pembagian buffet dan gubukan untuk resepsi siang vs malam?',
    answer:
      'Pada resepsi siang hari, tamu cenderung makan berat sehingga rasio standar adalah 60% buffet dan 40% gubukan (food stall). Pada resepsi malam, porsi seimbang 50% buffet dan 50% gubukan karena tamu lebih sering memilih makanan ringan atau hangat.',
  },
  {
    question: 'Berapa biaya resmi nikah di KUA tahun ini?',
    answer:
      'Menikah di kantor KUA pada hari dan jam kerja tidak dipungut biaya (Rp0). Jika akad dilaksanakan di luar kantor KUA atau di luar jam kerja (misalnya di rumah, gedung, atau akhir pekan), biaya PNBP resmi adalah Rp600.000.',
  },
  {
    question: 'Mengapa dana darurat wajib disiapkan minimal 5% sampai 10%?',
    answer:
      'Pengeluaran kecil sering muncul menjelang hari H, seperti tambahan porsi mendadak, biaya lembur gedung atau sound system, ongkos transport kru, dan tip vendor. Menyisihkan buffer 5–10% menjaga arus kas keluarga tetap aman tanpa berutang.',
  },
  {
    question: 'Bagaimana undangan digital e-Moment membantu menghemat anggaran?',
    answer:
      'Undangan website menghilangkan biaya cetak dan kirim per lembar, sekaligus menyediakan fitur RSVP online. Data konfirmasi kehadiran yang akurat membantu memangkas selisih estimasi katering agar makanan tidak kurang maupun terbuang berlebihan.',
  },
];

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatRupiahShort(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} jt`;
  if (abs >= 1_000) return `${sign}Rp ${Math.round(abs / 1_000)} rb`;
  return `${sign}Rp ${Math.round(abs)}`;
}

export function getConceptPreset(id: WeddingConceptId): WeddingConceptPreset {
  return WEDDING_CONCEPTS.find((c) => c.id === id) || WEDDING_CONCEPTS[2];
}

export function getRegionTier(id: RegionTierId): RegionTierConfig {
  return REGION_TIERS.find((r) => r.id === id) || REGION_TIERS[1];
}

export function buildEmptyAmounts(): Record<BudgetCategoryId, number> {
  return {
    katering: 0,
    venue: 0,
    dekorasi: 0,
    dokumentasi: 0,
    mua_busana: 0,
    undangan_suvenir_kua: 0,
    mc_hiburan_wo: 0,
    seserahan_mahar: 0,
    dana_darurat: 0,
  };
}

export function buildAutoAmounts(
  targetBudget: number,
  conceptId: WeddingConceptId,
  includeSeserahan: boolean
): Record<BudgetCategoryId, number> {
  const preset = getConceptPreset(conceptId);
  const out = buildEmptyAmounts();
  const baseTotal = BUDGET_CATEGORIES.reduce((sum, cat) => {
    if (!includeSeserahan && cat.id === 'seserahan_mahar') return sum;
    return sum + preset.allocations[cat.id];
  }, 0);

  let running = 0;
  const active = BUDGET_CATEGORIES.filter(
    (cat) => includeSeserahan || cat.id !== 'seserahan_mahar'
  );
  active.forEach((cat, idx) => {
    if (idx === active.length - 1) {
      out[cat.id] = Math.max(0, Math.round(targetBudget - running));
    } else {
      const share = preset.allocations[cat.id] / (baseTotal || 100);
      const rounded = Math.round((targetBudget * share) / 50000) * 50000;
      out[cat.id] = Math.max(0, rounded);
      running += out[cat.id];
    }
  });
  return out;
}

export function createInitialCalculatorState(): CalculatorState {
  const preset = getConceptPreset('gedung_modern');
  const region = getRegionTier('kota_besar');
  const targetBudget = Math.round((preset.defaultTargetBudget * region.multiplier) / 1000000) * 1000000;
  return {
    concept: preset.id,
    region: region.id,
    budgetMode: 'auto_percent',
    targetBudget,
    includeSeserahan: true,
    kuaOutsideOffice: true,
    invitationsSent: preset.defaultGuestsInvites,
    peoplePerInvite: preset.defaultPeoplePerInvite,
    attendancePct: preset.defaultAttendancePct,
    crewAndFamily: preset.defaultCrewAndFamily,
    bufferGuestPct: 10,
    receptionTime: 'siang',
    stallMultiplier: 1.5,
    stallCount: preset.suggestedStallCount,
    cateringPricePerPax: Math.round((preset.defaultCateringPricePerPax * region.multiplier) / 5000) * 5000,
    stallPricePerPortion: 22000,
    customAmounts: buildAutoAmounts(targetBudget, preset.id, true),
    paidAmounts: buildEmptyAmounts(),
    monthsUntilWedding: 12,
    currentSavings: 15000000,
    splitMode: 'equal',
    partnerASharePct: 50,
  };
}

export function applyConceptAndRegionPreset(
  prev: CalculatorState,
  conceptId: WeddingConceptId,
  regionId: RegionTierId
): CalculatorState {
  const preset = getConceptPreset(conceptId);
  const region = getRegionTier(regionId);
  const nextBudget =
    Math.round((preset.defaultTargetBudget * region.multiplier) / 1000000) * 1000000;
  const nextCateringPax =
    Math.round((preset.defaultCateringPricePerPax * region.multiplier) / 5000) * 5000;
  const nextStallPrice = Math.round((22000 * region.multiplier) / 1000) * 1000;
  return {
    ...prev,
    concept: conceptId,
    region: regionId,
    targetBudget: nextBudget,
    invitationsSent: preset.defaultGuestsInvites,
    peoplePerInvite: preset.defaultPeoplePerInvite,
    attendancePct: preset.defaultAttendancePct,
    crewAndFamily: preset.defaultCrewAndFamily,
    stallCount: preset.suggestedStallCount,
    cateringPricePerPax: nextCateringPax,
    stallPricePerPortion: nextStallPrice,
    customAmounts: buildAutoAmounts(nextBudget, conceptId, prev.includeSeserahan),
  };
}

export interface CateringResult {
  grossInvitedPeople: number;
  expectedGuests: number;
  bufferGuests: number;
  totalPaxWithCrew: number;
  buffetRatioPct: number;
  stallRatioPct: number;
  buffetPortions: number;
  totalStallPortions: number;
  portionsPerStall: number;
  estimatedBuffetCost: number;
  estimatedStallCost: number;
  estimatedTotalCatering: number;
  kuaFee: number;
  estimatedPrintInviteSavings: number;
}

export function calculateCatering(state: CalculatorState): CateringResult {
  const grossInvitedPeople = Math.round(state.invitationsSent * state.peoplePerInvite);
  const expectedGuests = Math.round(grossInvitedPeople * (state.attendancePct / 100));
  const bufferGuests = Math.ceil(expectedGuests * (state.bufferGuestPct / 100));
  const totalPaxWithCrew = expectedGuests + bufferGuests + Math.max(0, state.crewAndFamily);

  const buffetRatioPct = state.receptionTime === 'siang' ? 60 : 50;
  const stallRatioPct = 100 - buffetRatioPct;

  const buffetPortions = Math.ceil((totalPaxWithCrew * (buffetRatioPct / 100)) / 10) * 10;
  const totalStallPortions = Math.ceil((totalPaxWithCrew * state.stallMultiplier) / 50) * 50;
  const safeStallCount = Math.max(1, state.stallCount);
  const portionsPerStall = Math.ceil(totalStallPortions / safeStallCount / 10) * 10;

  const estimatedBuffetCost = buffetPortions * Math.max(0, state.cateringPricePerPax);
  const estimatedStallCost = totalStallPortions * Math.max(0, state.stallPricePerPortion);
  const estimatedTotalCatering = estimatedBuffetCost + estimatedStallCost;

  // Official Indonesia KUA fee rule: Rp0 in-office during working hours, Rp600.000 outside
  const kuaFee = state.kuaOutsideOffice ? 600000 : 0;
  // Average printed card + plastic + label cost ~Rp6.500/undangan vs digital
  const estimatedPrintInviteSavings = Math.max(0, state.invitationsSent * 6500);

  return {
    grossInvitedPeople,
    expectedGuests,
    bufferGuests,
    totalPaxWithCrew,
    buffetRatioPct,
    stallRatioPct,
    buffetPortions,
    totalStallPortions,
    portionsPerStall,
    estimatedBuffetCost,
    estimatedStallCost,
    estimatedTotalCatering,
    kuaFee,
    estimatedPrintInviteSavings,
  };
}

export interface BudgetRowResult {
  meta: BudgetCategoryMeta;
  amount: number;
  paid: number;
  remaining: number;
  pctOfTotal: number;
  included: boolean;
}

export interface BudgetSummary {
  rows: BudgetRowResult[];
  totalPlanned: number;
  totalPaid: number;
  totalRemainingToPay: number;
  varianceFromTarget: number; // positive = surplus, negative = over budget
  bufferPct: number;
  costPerInvitedGuest: number;
  costPerExpectedPax: number;
}

export function calculateBudgetSummary(
  state: CalculatorState,
  catering: CateringResult
): BudgetSummary {
  const autoAmounts = buildAutoAmounts(state.targetBudget, state.concept, state.includeSeserahan);
  const source = state.budgetMode === 'auto_percent' ? autoAmounts : state.customAmounts;

  const activeTotal = BUDGET_CATEGORIES.reduce((sum, cat) => {
    if (!state.includeSeserahan && cat.id === 'seserahan_mahar') return sum;
    return sum + Math.max(0, source[cat.id] || 0);
  }, 0);

  const rows: BudgetRowResult[] = BUDGET_CATEGORIES.map((meta) => {
    const included = state.includeSeserahan || meta.id !== 'seserahan_mahar';
    const amount = included ? Math.max(0, source[meta.id] || 0) : 0;
    const paid = included ? Math.max(0, state.paidAmounts[meta.id] || 0) : 0;
    const remaining = Math.max(0, amount - paid);
    const pctOfTotal = included && activeTotal > 0 ? (amount / activeTotal) * 100 : 0;
    return { meta, amount, paid, remaining, pctOfTotal, included };
  });

  const totalPaid = rows.reduce((s, r) => s + r.paid, 0);
  const totalRemainingToPay = rows.reduce((s, r) => s + r.remaining, 0);
  const varianceFromTarget = state.targetBudget - activeTotal;
  const bufferRow = rows.find((r) => r.meta.id === 'dana_darurat');
  const bufferPct = bufferRow ? bufferRow.pctOfTotal : 0;
  const costPerInvitedGuest =
    state.invitationsSent > 0 ? Math.round(activeTotal / state.invitationsSent) : 0;
  const costPerExpectedPax =
    catering.totalPaxWithCrew > 0 ? Math.round(activeTotal / catering.totalPaxWithCrew) : 0;

  return {
    rows,
    totalPlanned: activeTotal,
    totalPaid,
    totalRemainingToPay,
    varianceFromTarget,
    bufferPct,
    costPerInvitedGuest,
    costPerExpectedPax,
  };
}

export interface SavingsResult {
  shortfall: number;
  monthlyTotal: number;
  partnerAMonthly: number;
  partnerBMonthly: number;
  completionDateLabel: string;
  progressPct: number;
}

export function calculateSavingsPlan(
  state: CalculatorState,
  targetAmount: number
): SavingsResult {
  const safeTarget = Math.max(0, targetAmount);
  const safeSaved = Math.max(0, state.currentSavings);
  const shortfall = Math.max(0, safeTarget - safeSaved);
  const months = Math.max(1, state.monthsUntilWedding);
  const monthlyTotal = Math.ceil(shortfall / months);

  let partnerAMonthly = monthlyTotal;
  let partnerBMonthly = 0;
  if (state.splitMode === 'equal') {
    partnerAMonthly = Math.ceil(monthlyTotal / 2);
    partnerBMonthly = Math.floor(monthlyTotal / 2);
  } else if (state.splitMode === 'custom') {
    const shareA = Math.min(100, Math.max(0, state.partnerASharePct));
    partnerAMonthly = Math.round((monthlyTotal * shareA) / 100);
    partnerBMonthly = Math.max(0, monthlyTotal - partnerAMonthly);
  }

  const targetDate = new Date();
  targetDate.setMonth(targetDate.getMonth() + months);
  const completionDateLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(targetDate);

  const progressPct = safeTarget > 0 ? Math.min(100, Math.round((safeSaved / safeTarget) * 100)) : 100;

  return {
    shortfall,
    monthlyTotal,
    partnerAMonthly,
    partnerBMonthly,
    completionDateLabel,
    progressPct,
  };
}

export function buildWhatsappSummaryText(
  state: CalculatorState,
  budget: BudgetSummary,
  catering: CateringResult,
  savings: SavingsResult
): string {
  const concept = getConceptPreset(state.concept);
  const region = getRegionTier(state.region);
  const lines = [
    `*Rencana Anggaran Pernikahan — e-Moment*`,
    `Konsep: ${concept.label} (${region.label})`,
    `Estimasi Tamu: ${state.invitationsSent} undangan (${catering.totalPaxWithCrew} total pax termasuk keluarga/panitia & buffer ${state.bufferGuestPct}%)`,
    `Rasio Katering (${state.receptionTime === 'siang' ? 'Siang 60:40' : 'Malam 50:50'}): ${catering.buffetPortions} buffet + ${catering.totalStallPortions} porsi gubukan (${state.stallCount} macam @ ${catering.portionsPerStall} porsi)`,
    `Biaya Resmi KUA: ${catering.kuaFee === 0 ? 'Rp0 (di kantor KUA jam kerja)' : formatRupiah(catering.kuaFee)}`,
    ``,
    `*Rincian Alokasi RAB (${formatRupiah(budget.totalPlanned)}):*`,
    ...budget.rows
      .filter((r) => r.included)
      .map(
        (r) =>
          `• ${r.meta.label}: ${formatRupiah(r.amount)} (${r.pctOfTotal.toFixed(1)}%)${
            r.paid > 0 ? ` — Terbayar: ${formatRupiah(r.paid)}` : ''
          }`
      ),
    ``,
    `*Target Tabungan (${state.monthsUntilWedding} bulan → ${savings.completionDateLabel}):*`,
    `Kekurangan Dana: ${formatRupiah(savings.shortfall)}`,
    state.splitMode === 'single'
      ? `Target Nabung/Bulan: ${formatRupiah(savings.monthlyTotal)}`
      : `Target Nabung/Bulan: ${formatRupiah(savings.monthlyTotal)} (Pihak A: ${formatRupiah(savings.partnerAMonthly)} | Pihak B: ${formatRupiah(savings.partnerBMonthly)})`,
    ``,
    `Hitung ulang atau buat undangan digital + RSVP otomatis di https://e-moment.web.id/blog/kalkulator-wedding`,
  ];
  return lines.join('\n');
}

export function buildBudgetCsv(
  state: CalculatorState,
  budget: BudgetSummary,
  catering: CateringResult
): string {
  const esc = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const concept = getConceptPreset(state.concept);
  const region = getRegionTier(state.region);
  const header = ['Kategori', 'Deskripsi', 'Persentase (%)', 'Anggaran (Rp)', 'DP/Terbayar (Rp)', 'Sisa (Rp)'];
  const rows = budget.rows
    .filter((r) => r.included)
    .map((r) => [
      r.meta.label,
      r.meta.detail,
      r.pctOfTotal.toFixed(1),
      Math.round(r.amount),
      Math.round(r.paid),
      Math.round(r.remaining),
    ]);
  rows.push([
    'TOTAL RAB',
    `Konsep ${concept.label} — ${region.label} (${catering.totalPaxWithCrew} total pax)`,
    '100.0',
    Math.round(budget.totalPlanned),
    Math.round(budget.totalPaid),
    Math.round(budget.totalRemainingToPay),
  ]);
  rows.push(['', '', '', '', '', '']);
  rows.push(['ESTIMASI KATERING', 'Rincian Porsi', '', 'Jumlah / Estimasi (Rp)', '', '']);
  rows.push(['Buffet Utama', `Resepsi ${state.receptionTime} (${catering.buffetRatioPct}%)`, `${catering.buffetPortions} porsi`, Math.round(catering.estimatedBuffetCost), '', '']);
  rows.push(['Gubukan / Stall', `${state.stallCount} macam @ ${catering.portionsPerStall} porsi`, `${catering.totalStallPortions} porsi`, Math.round(catering.estimatedStallCost), '', '']);
  rows.push(['Biaya Resmi KUA', state.kuaOutsideOffice ? 'Di luar kantor KUA' : 'Di kantor KUA jam kerja', '', catering.kuaFee, '', '']);

  // Prepend UTF-8 BOM for clean Microsoft Excel compatibility in Indonesia
  return '\uFEFF' + [header, ...rows].map((row) => row.map(esc).join(',')).join('\r\n');
}
