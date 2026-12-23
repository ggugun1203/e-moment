import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  MessageCircle,
  PiggyBank,
  Printer,
  RotateCcw,
  Users,
  Utensils,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  applyConceptAndRegionPreset,
  BUDGET_CATEGORIES,
  buildAutoAmounts,
  buildBudgetCsv,
  buildEmptyAmounts,
  buildWhatsappSummaryText,
  BudgetCategoryId,
  calculateBudgetSummary,
  calculateCatering,
  calculateSavingsPlan,
  CALCULATOR_FAQS,
  CALCULATOR_STORAGE_KEY,
  CalculatorState,
  createInitialCalculatorState,
  formatRupiah,
  formatRupiahShort,
  getConceptPreset,
  getRegionTier,
  REGION_TIERS,
  WEDDING_CONCEPTS,
  WeddingConceptId,
  RegionTierId,
} from '../../lib/weddingCalculator';

type CalcTab = 'budget' | 'catering' | 'savings';

function loadSavedState(): CalculatorState {
  if (typeof window === 'undefined') return createInitialCalculatorState();
  try {
    const raw = window.localStorage.getItem(CALCULATOR_STORAGE_KEY);
    if (!raw) return createInitialCalculatorState();
    const parsed = JSON.parse(raw) as Partial<CalculatorState>;
    const base = createInitialCalculatorState();
    return {
      ...base,
      ...parsed,
      customAmounts: { ...base.customAmounts, ...(parsed.customAmounts || {}) },
      paidAmounts: { ...base.paidAmounts, ...(parsed.paidAmounts || {}) },
    };
  } catch {
    return createInitialCalculatorState();
  }
}

function parseNumericInput(val: string): number {
  const digits = val.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return Number(digits);
}

export const WeddingCalculatorTool: React.FC<{
  onNavigateBlog: (slug?: string) => void;
  onGetStarted: () => void;
}> = ({ onNavigateBlog, onGetStarted }) => {
  const [state, setState] = useState<CalculatorState>(loadSavedState);
  const [activeTab, setActiveTab] = useState<CalcTab>('budget');
  const [copiedWa, setCopiedWa] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [savedToast, setSavedToast] = useState(false);

  // Persist user's wedding plan in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CALCULATOR_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in private browsing
    }
  }, [state]);

  const catering = useMemo(() => calculateCatering(state), [state]);
  const budget = useMemo(() => calculateBudgetSummary(state, catering), [state, catering]);
  const savings = useMemo(
    () => calculateSavingsPlan(state, Math.max(budget.totalPlanned, state.targetBudget)),
    [state, budget.totalPlanned]
  );

  const chartData = useMemo(
    () =>
      budget.rows
        .filter((r) => r.included && r.amount > 0)
        .map((r) => ({
          id: r.meta.id,
          name: r.meta.label.split(' (')[0],
          value: Math.round(r.amount),
          pct: r.pctOfTotal,
          color: r.meta.color,
        })),
    [budget.rows]
  );

  const conceptPreset = getConceptPreset(state.concept);
  const regionTier = getRegionTier(state.region);

  const handleSelectConcept = (conceptId: WeddingConceptId) => {
    setState((prev) => applyConceptAndRegionPreset(prev, conceptId, prev.region));
  };

  const handleSelectRegion = (regionId: RegionTierId) => {
    setState((prev) => applyConceptAndRegionPreset(prev, prev.concept, regionId));
  };

  const handleBudgetModeChange = (mode: 'auto_percent' | 'custom_nominal') => {
    setState((prev) => {
      if (mode === 'custom_nominal' && prev.budgetMode === 'auto_percent') {
        return {
          ...prev,
          budgetMode: mode,
          customAmounts: buildAutoAmounts(prev.targetBudget, prev.concept, prev.includeSeserahan),
        };
      }
      return { ...prev, budgetMode: mode };
    });
  };

  const handleCategoryAmountChange = (id: BudgetCategoryId, rawValue: string) => {
    const num = Math.min(5_000_000_000, parseNumericInput(rawValue));
    setState((prev) => {
      const nextCustom =
        prev.budgetMode === 'auto_percent'
          ? buildAutoAmounts(prev.targetBudget, prev.concept, prev.includeSeserahan)
          : { ...prev.customAmounts };
      nextCustom[id] = num;
      return {
        ...prev,
        budgetMode: 'custom_nominal',
        customAmounts: nextCustom,
      };
    });
  };

  const handlePaidChange = (id: BudgetCategoryId, rawValue: string) => {
    const num = Math.min(5_000_000_000, parseNumericInput(rawValue));
    setState((prev) => ({
      ...prev,
      paidAmounts: { ...prev.paidAmounts, [id]: num },
    }));
  };

  const handleSyncCateringIntoRab = () => {
    setState((prev) => {
      const nextCustom =
        prev.budgetMode === 'auto_percent'
          ? buildAutoAmounts(prev.targetBudget, prev.concept, prev.includeSeserahan)
          : { ...prev.customAmounts };
      nextCustom.katering = catering.estimatedTotalCatering;
      const newTotal = BUDGET_CATEGORIES.reduce((sum, cat) => {
        if (!prev.includeSeserahan && cat.id === 'seserahan_mahar') return sum;
        return sum + (nextCustom[cat.id] || 0);
      }, 0);
      return {
        ...prev,
        budgetMode: 'custom_nominal',
        customAmounts: nextCustom,
        targetBudget: Math.max(prev.targetBudget, Math.round(newTotal / 500000) * 500000),
      };
    });
    setActiveTab('budget');
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2400);
  };

  const handleCopyWhatsapp = async () => {
    const text = buildWhatsappSummaryText(state, budget, catering, savings);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      window.setTimeout(() => setCopiedWa(false), 2200);
    } catch {
      // Fallback: open wa.me compose link without clipboard
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    }
  };

  const handleShareWhatsapp = () => {
    const text = buildWhatsappSummaryText(state, budget, catering, savings);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadCsv = () => {
    const csv = buildBudgetCsv(state, budget, catering);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RAB-Pernikahan-${state.concept}-eMoment.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    const fresh = createInitialCalculatorState();
    setState(fresh);
    try {
      window.localStorage.removeItem(CALCULATOR_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  };

  const handleClearPayments = () => {
    setState((prev) => ({ ...prev, paidAmounts: buildEmptyAmounts() }));
  };

  const varianceIsHealthy = budget.varianceFromTarget >= 0;
  const bufferWarning = budget.bufferPct < 5;

  return (
    <div className="max-w-6xl mx-auto px-5 py-10 sm:py-14 space-y-10 print:py-4 print:px-0">
      {/* Editorial Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#756B61] print:hidden">
        <button type="button" onClick={() => onNavigateBlog()} className="hover:text-[#1E1B18]">
          Blog &amp; Panduan
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#24201C] font-medium">Kalkulator Wedding</span>
      </nav>

      {/* Hero Header */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-[#E7DFD2] pb-8">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-medium tracking-[0.14em] text-[#8E6528]">
            Alat Perencana Gratis · Standar Pernikahan Indonesia
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#1E1B18] leading-[1.15] tracking-tight">
            Kalkulator Budget &amp; Katering Pernikahan
          </h1>
          <p className="text-sm sm:text-base text-[#5E544B] leading-relaxed max-w-2xl">
            Susun Rencana Anggaran Biaya (RAB), hitung porsi prasmanan dan gubukan secara realistis sesuai jumlah undangan, serta rencanakan target tabungan bulanan bersama pasangan. Semua data tersimpan otomatis di perangkat Anda.
          </p>
        </div>

        {/* Action Strip */}
        <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-2 print:hidden">
          <button
            type="button"
            onClick={handleCopyWhatsapp}
            className="px-4 py-2.5 rounded-lg border border-[#DDD3C4] bg-[#FFFDF9] hover:bg-[#F5EFE6] text-[#1E1B18] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {copiedWa ? <Check className="w-3.5 h-3.5 text-[#1E6F4B]" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedWa ? 'Tersalin' : 'Salin WA'}
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-4 py-2.5 rounded-lg border border-[#DDD3C4] bg-[#FFFDF9] hover:bg-[#F5EFE6] text-[#1E1B18] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-lg border border-[#DDD3C4] bg-[#FFFDF9] hover:bg-[#F5EFE6] text-[#1E1B18] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak PDF
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Kembalikan ke nilai standar"
            className="px-3 py-2.5 rounded-lg border border-[#DDD3C4] bg-transparent hover:bg-[#F5EFE6] text-[#6B6056] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </header>

      {/* Preset Row: Concept & City Tier */}
      <section aria-label="Pilih konsep dan lokasi" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-2.5">
          <p className="text-xs font-medium text-[#6B6056]">Konsep Pernikahan</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {WEDDING_CONCEPTS.map((c) => {
              const active = state.concept === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectConcept(c.id)}
                  className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E1B18] border-[#1E1B18] text-[#FAF7F2]'
                      : 'bg-[#FFFDF9] border-[#E5DAC8] text-[#24201C] hover:border-[#A67C3D]'
                  }`}
                >
                  <span className="block text-xs font-semibold truncate">{c.label}</span>
                  <span
                    className={`block text-[11px] mt-0.5 tabular-nums truncate ${
                      active ? 'text-[#D6CCBE]' : 'text-[#756B61]'
                    }`}
                  >
                    {c.defaultGuestsInvites} undangan
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#756B61]">{conceptPreset.shortDesc}</p>
        </div>

        <div className="lg:col-span-4 space-y-2.5">
          <p className="text-xs font-medium text-[#6B6056]">Wilayah Acara</p>
          <div className="grid grid-cols-1 gap-2">
            <select
              value={state.region}
              onChange={(e) => handleSelectRegion(e.target.value as RegionTierId)}
              aria-label="Pilih wilayah acara"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD3C4] bg-[#FFFDF9] text-sm font-medium text-[#1E1B18] focus:outline-none focus:border-[#A67C3D]"
            >
              {REGION_TIERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.multiplier === 1 ? 'Standar 1,0×' : `${r.multiplier.toFixed(2).replace('.', ',')}×`})
                </option>
              ))}
            </select>
            <p className="text-xs text-[#756B61]">{regionTier.shortDesc}</p>
          </div>
        </div>
      </section>

      {/* Top KPI Summary Strip (full-width 4-col hairline row) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#E7DFD2] bg-[#FFFDF9] rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b lg:border-b-0 border-r border-[#EAE1D3]">
          <p className="text-xs text-[#756B61]">Total Rencana RAB</p>
          <p className="font-serif text-xl sm:text-2xl font-semibold text-[#1E1B18] tabular-nums mt-1">
            {formatRupiahShort(budget.totalPlanned)}
          </p>
          <p className="text-[11px] text-[#756B61] tabular-nums mt-0.5">
            {formatRupiah(budget.totalPlanned)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#EAE1D3]">
          <p className="text-xs text-[#756B61]">Estimasi Total Porsi</p>
          <p className="font-serif text-xl sm:text-2xl font-semibold text-[#1E1B18] tabular-nums mt-1">
            {catering.totalPaxWithCrew} <span className="font-sans text-xs font-normal text-[#756B61]">pax</span>
          </p>
          <p className="text-[11px] text-[#756B61] tabular-nums mt-0.5">
            {catering.expectedGuests} tamu + {state.crewAndFamily} panitia + {catering.bufferGuests} cadangan
          </p>
        </div>
        <div className="p-4 sm:p-5 border-r border-[#EAE1D3]">
          <p className="text-xs text-[#756B61]">Estimasi per Tamu Hadir</p>
          <p className="font-serif text-xl sm:text-2xl font-semibold text-[#1E1B18] tabular-nums mt-1">
            {formatRupiahShort(budget.costPerExpectedPax)}
          </p>
          <p className="text-[11px] text-[#756B61] tabular-nums mt-0.5">
            {formatRupiah(budget.costPerInvitedGuest)} / undangan
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#756B61]">Target Tabungan Bulanan</p>
          <p className="font-serif text-xl sm:text-2xl font-semibold text-[#8E6528] tabular-nums mt-1">
            {formatRupiahShort(savings.monthlyTotal)}
          </p>
          <p className="text-[11px] text-[#756B61] tabular-nums mt-0.5">
            {state.monthsUntilWedding} bulan menuju {savings.completionDateLabel}
          </p>
        </div>
      </section>

      {/* Segmented Workspace Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div
          role="tablist"
          aria-label="Bagian kalkulator pernikahan"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFE7DA] border border-[#E2D6C3] overflow-x-auto max-w-full"
        >
          {(
            [
              { id: 'budget', label: '01. Anggaran & RAB', Icon: Calculator },
              { id: 'catering', label: '02. Katering & Porsi', Icon: Utensils },
              { id: 'savings', label: '03. Target Tabungan', Icon: PiggyBank },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFFDF9] text-[#1E1B18] shadow-xs'
                    : 'text-[#5E544B] hover:text-[#1E1B18]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {savedToast && (
          <p className="text-xs font-medium text-[#1E6F4B] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Estimasi katering berhasil dimasukkan ke pos RAB.
          </p>
        )}
      </div>

      {/* ==================== TAB 1: ANGGARAN & RAB ==================== */}
      {activeTab === 'budget' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 cols: Controls & RAB Table */}
          <div className="lg:col-span-8 space-y-6">
            {/* Target Budget Controls */}
            <div className="p-5 sm:p-6 rounded-xl border border-[#E7DFD2] bg-[#FFFDF9] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex-1 space-y-1.5">
                  <label htmlFor="target-budget" className="block text-xs font-medium text-[#5E544B]">
                    Target Total Anggaran Pernikahan (Rp)
                  </label>
                  <input
                    id="target-budget"
                    type="text"
                    inputMode="numeric"
                    value={state.targetBudget.toLocaleString('id-ID')}
                    onChange={(e) => {
                      const val = Math.min(5_000_000_000, parseNumericInput(e.target.value));
                      setState((prev) => ({
                        ...prev,
                        targetBudget: val,
                        customAmounts:
                          prev.budgetMode === 'auto_percent'
                            ? buildAutoAmounts(val, prev.concept, prev.includeSeserahan)
                            : prev.customAmounts,
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CCB8] bg-white font-serif text-2xl font-semibold text-[#1E1B18] tabular-nums focus:outline-none focus:border-[#A67C3D]"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F2EBE0] shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBudgetModeChange('auto_percent')}
                    className={`px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      state.budgetMode === 'auto_percent'
                        ? 'bg-white text-[#1E1B18] shadow-xs'
                        : 'text-[#6B6056]'
                    }`}
                  >
                    Otomatis (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBudgetModeChange('custom_nominal')}
                    className={`px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      state.budgetMode === 'custom_nominal'
                        ? 'bg-white text-[#1E1B18] shadow-xs'
                        : 'text-[#6B6056]'
                    }`}
                  >
                    Nominal Bebas
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={10_000_000}
                max={500_000_000}
                step={5_000_000}
                value={Math.min(500_000_000, Math.max(10_000_000, state.targetBudget))}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setState((prev) => ({
                    ...prev,
                    targetBudget: val,
                    customAmounts:
                      prev.budgetMode === 'auto_percent'
                        ? buildAutoAmounts(val, prev.concept, prev.includeSeserahan)
                        : prev.customAmounts,
                  }));
                }}
                aria-label="Geser target total anggaran"
                className="w-full accent-[#A67C3D] cursor-pointer"
              />

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 border-t border-[#EEE6D9] text-xs text-[#4A423A]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.includeSeserahan}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, includeSeserahan: e.target.checked }))
                    }
                    className="accent-[#A67C3D] w-4 h-4 rounded"
                  />
                  <span>Gabungkan Seserahan &amp; Mahar dalam RAB</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.kuaOutsideOffice}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, kuaOutsideOffice: e.target.checked }))
                    }
                    className="accent-[#A67C3D] w-4 h-4 rounded"
                  />
                  <span>
                    Akad di luar kantor KUA (+Rp600.000)
                  </span>
                </label>
              </div>
            </div>

            {/* Variance & Buffer Feedback (explicit text + icon, never color only) */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div
                className={`flex-1 px-4 py-3 rounded-lg border text-xs flex items-start gap-2.5 ${
                  varianceIsHealthy
                    ? 'bg-[#F2F7F4] border-[#C8DDD2] text-[#1D543F]'
                    : 'bg-[#FBF3F1] border-[#E8C8C3] text-[#7D2E25]'
                }`}
              >
                {varianceIsHealthy ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="tabular-nums">
                  <span className="font-semibold">
                    {varianceIsHealthy
                      ? budget.varianceFromTarget === 0
                        ? 'Seimbang:'
                        : 'Sisa Target:'
                      : 'Melebihi Target:'}
                  </span>{' '}
                  {varianceIsHealthy
                    ? budget.varianceFromTarget === 0
                      ? 'Seluruh pos pas sesuai target anggaran Anda.'
                      : `${formatRupiah(budget.varianceFromTarget)} masih tersedia untuk cadangan.`
                    : `${formatRupiah(Math.abs(budget.varianceFromTarget))} di atas target. Pertimbangkan menaikkan target atau menyesuaikan pos.`}
                </div>
              </div>

              {bufferWarning && (
                <div className="px-4 py-3 rounded-lg border bg-[#FCF7EE] border-[#E8D2A7] text-[#735118] text-xs flex items-start gap-2.5 sm:max-w-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Dana darurat saat ini <strong>{budget.bufferPct.toFixed(1)}%</strong>. Standar aman minimal <strong>5%–10%</strong>.
                  </span>
                </div>
              )}
            </div>

            {/* RAB Breakdown Table */}
            <div className="rounded-xl border border-[#E7DFD2] bg-[#FFFDF9] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EAE1D3] flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#1E1B18]">
                    Rincian Pos Anggaran (RAB)
                  </h2>
                  <p className="text-xs text-[#756B61]">
                    Ubah angka langsung pada kolom anggaran atau catat DP yang sudah dibayar.
                  </p>
                </div>
                {budget.totalPaid > 0 && (
                  <button
                    type="button"
                    onClick={handleClearPayments}
                    className="text-xs text-[#756B61] hover:text-[#1E1B18] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer print:hidden"
                  >
                    Hapus catatan DP
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EAE1D3] bg-[#F8F4ED] text-[11px] font-semibold text-[#5E544B]">
                      <th className="py-3 px-4 min-w-[210px]">Pos Kebutuhan</th>
                      <th className="py-3 px-3 text-right whitespace-nowrap">Porsi</th>
                      <th className="py-3 px-3 text-right min-w-[140px]">Anggaran (Rp)</th>
                      <th className="py-3 px-3 text-right min-w-[130px] print:hidden">DP / Terbayar</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Sisa (Rp)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC] text-xs">
                    {budget.rows
                      .filter((r) => r.included)
                      .map((row) => (
                        <tr key={row.meta.id} className="hover:bg-[#FCF9F3] transition-colors">
                          <td className="py-3 px-4 align-top">
                            <div className="flex items-start gap-2.5">
                              <span
                                aria-hidden="true"
                                className="w-2.5 h-2.5 rounded-xs shrink-0 mt-1"
                                style={{ backgroundColor: row.meta.color }}
                              />
                              <div>
                                <p className="font-semibold text-[#1E1B18]">{row.meta.label}</p>
                                <p className="text-[11px] text-[#756B61] mt-0.5 leading-snug">
                                  {row.meta.detail}
                                </p>
                                <p className="text-[10px] text-[#8E6528] mt-0.5">
                                  Standar ideal: {row.meta.benchmarkRange}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right align-top tabular-nums text-[#4A423A] font-medium whitespace-nowrap">
                            {row.pctOfTotal.toFixed(1)}%
                          </td>
                          <td className="py-3 px-3 text-right align-top">
                            <input
                              type="text"
                              inputMode="numeric"
                              aria-label={`Anggaran ${row.meta.label}`}
                              value={row.amount.toLocaleString('id-ID')}
                              onChange={(e) => handleCategoryAmountChange(row.meta.id, e.target.value)}
                              className="w-full max-w-[140px] ml-auto px-2.5 py-1.5 rounded-md border border-[#DFD4C2] bg-white text-right text-xs font-medium text-[#1E1B18] tabular-nums focus:outline-none focus:border-[#A67C3D]"
                            />
                          </td>
                          <td className="py-3 px-3 text-right align-top print:hidden">
                            <input
                              type="text"
                              inputMode="numeric"
                              aria-label={`Terbayar ${row.meta.label}`}
                              value={row.paid === 0 ? '' : row.paid.toLocaleString('id-ID')}
                              placeholder="0"
                              onChange={(e) => handlePaidChange(row.meta.id, e.target.value)}
                              className="w-full max-w-[125px] ml-auto px-2.5 py-1.5 rounded-md border border-[#E6DDD0] bg-[#FAF7F2] text-right text-xs text-[#4A423A] tabular-nums focus:outline-none focus:bg-white focus:border-[#A67C3D]"
                            />
                          </td>
                          <td className="py-3 px-4 text-right align-top tabular-nums font-medium text-[#1E1B18] whitespace-nowrap">
                            {formatRupiah(row.remaining)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#F5EFE4] border-t border-[#DED2BE] text-xs font-semibold text-[#1E1B18]">
                      <td className="py-3.5 px-4">Total Keseluruhan</td>
                      <td className="py-3.5 px-3 text-right tabular-nums">100,0%</td>
                      <td className="py-3.5 px-3 text-right tabular-nums">
                        {formatRupiah(budget.totalPlanned)}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[#1D543F] print:hidden">
                        {formatRupiah(budget.totalPaid)}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums">
                        {formatRupiah(budget.totalRemainingToPay)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* Right 4 cols: Donut Breakdown & Quick Insights */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
            <div className="p-5 sm:p-6 rounded-xl border border-[#E7DFD2] bg-[#FFFDF9] space-y-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1E1B18]">
                  Proporsi Anggaran
                </h2>
                <p className="text-xs text-[#756B61]">
                  {conceptPreset.label} · {regionTier.label}
                </p>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={1.5}
                      stroke="none"
                    >
                      {chartData.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [formatRupiah(Number(val) || 0), 'Alokasi']}
                      contentStyle={{
                        backgroundColor: '#1E1B18',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#FAF7F2',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#FAF7F2' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="divide-y divide-[#F0E9DC] text-xs">
                {chartData.map((item) => (
                  <li key={item.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-[#3A332D]">{item.name}</span>
                    </span>
                    <span className="tabular-nums font-medium text-[#1E1B18] shrink-0">
                      {item.pct.toFixed(1)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Real-World Notes */}
            <div className="p-5 rounded-xl border border-[#E7DFD2] bg-[#F7F2E9] space-y-3 text-xs text-[#4A423A]">
              <p className="font-semibold text-[#1E1B18]">Ringkasan Cepat</p>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B6056]">Biaya resmi KUA</span>
                <span className="font-semibold tabular-nums">
                  {catering.kuaFee === 0 ? 'Rp0 (Gratis)' : formatRupiah(catering.kuaFee)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B6056]">Estimasi hemat undangan digital</span>
                <span className="font-semibold text-[#1D543F] tabular-nums">
                  ~{formatRupiah(catering.estimatedPrintInviteSavings)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B6056]">Estimasi katering riil</span>
                <span className="font-semibold tabular-nums">
                  {formatRupiah(catering.estimatedTotalCatering)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('catering')}
                className="w-full mt-2 py-2.5 px-3 rounded-lg border border-[#C69C5D] bg-[#FFFDF9] hover:bg-[#FAF3E6] text-[#7A5622] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer print:hidden"
              >
                Sesuaikan Porsi Katering <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleShareWhatsapp}
                className="w-full py-2.5 px-3 rounded-lg bg-[#1E6F4B] hover:bg-[#175B3D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer print:hidden"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Bagikan RAB ke WhatsApp
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== TAB 2: KATERING & PORSI ==================== */}
      {activeTab === 'catering' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 p-5 sm:p-7 rounded-xl border border-[#E7DFD2] bg-[#FFFDF9] space-y-6">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1E1B18]">
                Kalkulator Porsi Katering &amp; Gubukan
              </h2>
              <p className="text-xs text-[#756B61] mt-1">
                Menggunakan standar industri katering Indonesia untuk mencegah makanan kurang atau mubazir.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="invites-sent" className="block text-xs font-medium text-[#4A423A]">
                  Jumlah Undangan Disebar
                </label>
                <input
                  id="invites-sent"
                  type="number"
                  min={10}
                  max={5000}
                  value={state.invitationsSent}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      invitationsSent: Math.min(5000, Math.max(10, Number(e.target.value) || 10)),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CCB8] bg-white text-sm font-semibold tabular-nums focus:outline-none focus:border-[#A67C3D]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="people-per-invite" className="block text-xs font-medium text-[#4A423A]">
                  Rata-rata Orang per Undangan ({state.peoplePerInvite.toFixed(1)} org)
                </label>
                <select
                  id="people-per-invite"
                  value={state.peoplePerInvite}
                  onChange={(e) =>
                    setState((p) => ({ ...p, peoplePerInvite: Number(e.target.value) }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CCB8] bg-white text-sm tabular-nums focus:outline-none focus:border-[#A67C3D]"
                >
                  <option value={1.6}>1,6 orang — Intimate / Rekan Kantor</option>
                  <option value={1.8}>1,8 orang — Standar Nasional Modern</option>
                  <option value={2.0}>2,0 orang — Rumah / Pasangan</option>
                  <option value={2.2}>2,2 orang — Adat / Keluarga Besar</option>
                  <option value={2.5}>2,5 orang — Daerah / Guyub</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="attendance-pct" className="block text-xs font-medium text-[#4A423A]">
                  Estimasi Tingkat Kehadiran: <strong className="tabular-nums">{state.attendancePct}%</strong>
                </label>
                <input
                  id="attendance-pct"
                  type="range"
                  min={55}
                  max={100}
                  step={1}
                  value={state.attendancePct}
                  onChange={(e) => setState((p) => ({ ...p, attendancePct: Number(e.target.value) }))}
                  className="w-full accent-[#A67C3D] cursor-pointer mt-2"
                />
                <p className="text-[11px] text-[#756B61]">
                  Tanpa RSVP biasanya 70%–85%. Dengan RSVP digital e-Moment bisa akurat 85%–95%.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="crew-family" className="block text-xs font-medium text-[#4A423A]">
                  Keluarga Inti &amp; Panitia / Kru (orang)
                </label>
                <input
                  id="crew-family"
                  type="number"
                  min={0}
                  max={1000}
                  value={state.crewAndFamily}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      crewAndFamily: Math.min(1000, Math.max(0, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CCB8] bg-white text-sm font-semibold tabular-nums focus:outline-none focus:border-[#A67C3D]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#4A423A]">Waktu Resepsi</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setState((p) => ({ ...p, receptionTime: 'siang' }))}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      state.receptionTime === 'siang'
                        ? 'bg-[#1E1B18] border-[#1E1B18] text-white'
                        : 'bg-white border-[#DDD3C4] text-[#4A423A]'
                    }`}
                  >
                    Siang (60:40)
                  </button>
                  <button
                    type="button"
                    onClick={() => setState((p) => ({ ...p, receptionTime: 'malam' }))}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      state.receptionTime === 'malam'
                        ? 'bg-[#1E1B18] border-[#1E1B18] text-white'
                        : 'bg-white border-[#DDD3C4] text-[#4A423A]'
                    }`}
                  >
                    Malam (50:50)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="buffer-guest" className="block text-xs font-medium text-[#4A423A]">
                  Cadangan Tamu Walk-in: <strong className="tabular-nums">{state.bufferGuestPct}%</strong>
                </label>
                <input
                  id="buffer-guest"
                  type="range"
                  min={5}
                  max={25}
                  step={1}
                  value={state.bufferGuestPct}
                  onChange={(e) => setState((p) => ({ ...p, bufferGuestPct: Number(e.target.value) }))}
                  className="w-full accent-[#A67C3D] cursor-pointer mt-2"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="buffet-price" className="block text-xs font-medium text-[#4A423A]">
                  Harga Buffet per Porsi (Rp)
                </label>
                <input
                  id="buffet-price"
                  type="text"
                  inputMode="numeric"
                  value={state.cateringPricePerPax.toLocaleString('id-ID')}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      cateringPricePerPax: Math.min(2_000_000, parseNumericInput(e.target.value)),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CCB8] bg-white text-sm font-semibold tabular-nums focus:outline-none focus:border-[#A67C3D]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="stall-price" className="block text-xs font-medium text-[#4A423A]">
                  Harga Gubukan per Mangkuk (Rp)
                </label>
                <input
                  id="stall-price"
                  type="text"
                  inputMode="numeric"
                  value={state.stallPricePerPortion.toLocaleString('id-ID')}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      stallPricePerPortion: Math.min(500_000, parseNumericInput(e.target.value)),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CCB8] bg-white text-sm font-semibold tabular-nums focus:outline-none focus:border-[#A67C3D]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="stall-count" className="block text-xs font-medium text-[#4A423A]">
                  Jumlah Jenis Gubukan / Stall
                </label>
                <input
                  id="stall-count"
                  type="number"
                  min={1}
                  max={15}
                  value={state.stallCount}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      stallCount: Math.min(15, Math.max(1, Number(e.target.value) || 1)),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CCB8] bg-white text-sm font-semibold tabular-nums focus:outline-none focus:border-[#A67C3D]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="stall-mult" className="block text-xs font-medium text-[#4A423A]">
                  Pengali Porsi Gubukan: <strong className="tabular-nums">{state.stallMultiplier.toFixed(1)}×</strong>
                </label>
                <input
                  id="stall-mult"
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.1}
                  value={state.stallMultiplier}
                  onChange={(e) => setState((p) => ({ ...p, stallMultiplier: Number(e.target.value) }))}
                  className="w-full accent-[#A67C3D] cursor-pointer mt-2"
                />
              </div>
            </div>
          </div>

          {/* Right 5 cols: Output Breakdown */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-xl border border-[#E7DFD2] bg-[#FFFDF9] space-y-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#8E6528]">
                <Users className="w-4 h-4" /> Hasil Perhitungan Porsi
              </div>

              <dl className="divide-y divide-[#EFE8DC] text-xs">
                <div className="py-2.5 flex justify-between gap-2">
                  <dt className="text-[#6B6056]">Potensi orang ({state.invitationsSent} × {state.peoplePerInvite})</dt>
                  <dd className="font-semibold tabular-nums text-[#1E1B18]">{catering.grossInvitedPeople} orang</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-2">
                  <dt className="text-[#6B6056]">Tamu hadir ({state.attendancePct}%)</dt>
                  <dd className="font-semibold tabular-nums text-[#1E1B18]">{catering.expectedGuests} orang</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-2">
                  <dt className="text-[#6B6056]">Cadangan walk-in ({state.bufferGuestPct}%)</dt>
                  <dd className="font-semibold tabular-nums text-[#1E1B18]">+{catering.bufferGuests} orang</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-2">
                  <dt className="text-[#6B6056]">Keluarga inti &amp; panitia</dt>
                  <dd className="font-semibold tabular-nums text-[#1E1B18]">+{state.crewAndFamily} orang</dd>
                </div>
                <div className="py-3 flex justify-between gap-2 text-sm">
                  <dt className="font-semibold text-[#1E1B18]">Total Kebutuhan Pax</dt>
                  <dd className="font-serif font-semibold text-lg tabular-nums text-[#1E1B18]">
                    {catering.totalPaxWithCrew} pax
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-[#E7DFD2] space-y-3 text-xs">
                <div className="flex justify-between items-baseline gap-2">
                  <div>
                    <p className="font-semibold text-[#1E1B18]">Buffet Utama ({catering.buffetRatioPct}%)</p>
                    <p className="text-[11px] text-[#756B61] tabular-nums">
                      {catering.buffetPortions} porsi × {formatRupiah(state.cateringPricePerPax)}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums text-[#1E1B18]">
                    {formatRupiah(catering.estimatedBuffetCost)}
                  </p>
                </div>

                <div className="flex justify-between items-baseline gap-2">
                  <div>
                    <p className="font-semibold text-[#1E1B18]">
                      Gubukan / Stall ({state.stallCount} jenis)
                    </p>
                    <p className="text-[11px] text-[#756B61] tabular-nums">
                      {catering.totalStallPortions} porsi total (~{catering.portionsPerStall} porsi/stall)
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums text-[#1E1B18]">
                    {formatRupiah(catering.estimatedStallCost)}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E7DFD2] flex justify-between items-baseline gap-2">
                  <span className="font-semibold text-sm text-[#1E1B18]">Total Estimasi Katering</span>
                  <span className="font-serif text-2xl font-semibold text-[#8E6528] tabular-nums">
                    {formatRupiah(catering.estimatedTotalCatering)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSyncCateringIntoRab}
                className="w-full py-3 px-4 rounded-lg bg-[#1E1B18] hover:bg-[#332D27] text-[#FAF7F2] text-xs font-semibold transition-colors cursor-pointer print:hidden"
              >
                Terapkan Estimasi Ini ke Pos Katering RAB
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: TARGET TABUNGAN ==================== */}
      {activeTab === 'savings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 p-5 sm:p-7 rounded-xl border border-[#E7DFD2] bg-[#FFFDF9] space-y-6">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1E1B18]">
                Simulasi Target Tabungan Bulanan
              </h2>
              <p className="text-xs text-[#756B61] mt-1">
                Rencanakan setoran bulanan bersama pasangan dari sekarang sampai bulan akad.
              </p>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="current-savings" className="block text-xs font-medium text-[#4A423A]">
                  Tabungan Nikah Saat Ini (Rp)
                </label>
                <input
                  id="current-savings"
                  type="text"
                  inputMode="numeric"
                  value={state.currentSavings.toLocaleString('id-ID')}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      currentSavings: Math.min(5_000_000_000, parseNumericInput(e.target.value)),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8CCB8] bg-white text-base font-semibold tabular-nums focus:outline-none focus:border-[#A67C3D]"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <label htmlFor="months-range" className="font-medium text-[#4A423A]">
                    Waktu Persiapan Menuju Hari H
                  </label>
                  <span className="font-semibold text-[#8E6528] tabular-nums">
                    {state.monthsUntilWedding} bulan
                  </span>
                </div>
                <input
                  id="months-range"
                  type="range"
                  min={1}
                  max={36}
                  step={1}
                  value={state.monthsUntilWedding}
                  onChange={(e) =>
                    setState((p) => ({ ...p, monthsUntilWedding: Number(e.target.value) }))
                  }
                  className="w-full accent-[#A67C3D] cursor-pointer"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {[3, 6, 9, 12, 18, 24].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setState((p) => ({ ...p, monthsUntilWedding: m }))}
                      className={`px-3 py-1.5 rounded-md border text-xs font-medium tabular-nums cursor-pointer transition-colors ${
                        state.monthsUntilWedding === m
                          ? 'bg-[#1E1B18] border-[#1E1B18] text-white'
                          : 'bg-white border-[#DDD3C4] text-[#4A423A]'
                      }`}
                    >
                      {m} bln
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#4A423A]">Skema Pembagian Dana</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'equal', label: 'Patungan 50 / 50' },
                      { id: 'custom', label: 'Porsi Kustom' },
                      { id: 'single', label: 'Satu Sumber' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setState((p) => ({ ...p, splitMode: opt.id }))}
                      className={`py-2.5 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        state.splitMode === opt.id
                          ? 'bg-[#1E1B18] border-[#1E1B18] text-white'
                          : 'bg-white border-[#DDD3C4] text-[#4A423A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {state.splitMode === 'custom' && (
                  <div className="pt-2 space-y-1.5">
                    <div className="flex justify-between text-xs text-[#5E544B] tabular-nums">
                      <span>Pihak A: {state.partnerASharePct}%</span>
                      <span>Pihak B: {100 - state.partnerASharePct}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      step={5}
                      value={state.partnerASharePct}
                      onChange={(e) =>
                        setState((p) => ({ ...p, partnerASharePct: Number(e.target.value) }))
                      }
                      className="w-full accent-[#A67C3D] cursor-pointer"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-xl border border-[#E7DFD2] bg-[#FFFDF9] space-y-5">
            <div className="space-y-1">
              <p className="text-xs text-[#756B61]">Target Terkumpul ({savings.completionDateLabel})</p>
              <p className="font-serif text-3xl font-semibold text-[#1E1B18] tabular-nums">
                {formatRupiah(savings.monthlyTotal)}
                <span className="font-sans text-xs font-normal text-[#756B61]"> / bulan</span>
              </p>
            </div>

            {/* Progress bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs tabular-nums text-[#5E544B]">
                <span>Progres tabungan saat ini</span>
                <span className="font-semibold text-[#1E1B18]">{savings.progressPct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#EEE6D8] overflow-hidden">
                <div
                  className="h-full bg-[#A67C3D] transition-all duration-300"
                  style={{ width: `${savings.progressPct}%` }}
                />
              </div>
            </div>

            <dl className="divide-y divide-[#EFE8DC] text-xs">
              <div className="py-2.5 flex justify-between gap-2">
                <dt className="text-[#6B6056]">Kebutuhan total dana</dt>
                <dd className="font-semibold tabular-nums text-[#1E1B18]">
                  {formatRupiah(Math.max(budget.totalPlanned, state.targetBudget))}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <dt className="text-[#6B6056]">Tabungan terkumpul</dt>
                <dd className="font-semibold tabular-nums text-[#1D543F]">
                  {formatRupiah(state.currentSavings)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <dt className="text-[#6B6056]">Kekurangan yang harus ditabung</dt>
                <dd className="font-semibold tabular-nums text-[#1E1B18]">
                  {formatRupiah(savings.shortfall)}
                </dd>
              </div>
              {state.splitMode !== 'single' && (
                <>
                  <div className="py-2.5 flex justify-between gap-2">
                    <dt className="text-[#6B6056]">Setoran Pihak A / bulan</dt>
                    <dd className="font-semibold tabular-nums text-[#8E6528]">
                      {formatRupiah(savings.partnerAMonthly)}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <dt className="text-[#6B6056]">Setoran Pihak B / bulan</dt>
                    <dd className="font-semibold tabular-nums text-[#8E6528]">
                      {formatRupiah(savings.partnerBMonthly)}
                    </dd>
                  </div>
                </>
              )}
            </dl>

            <button
              type="button"
              onClick={handleShareWhatsapp}
              className="w-full py-3 px-4 rounded-lg bg-[#1E6F4B] hover:bg-[#175B3D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer print:hidden"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Kirim Rencana ke Pasangan via WA
            </button>
          </div>
        </div>
      )}

      {/* Contextual CTA linking calculator back to e-Moment invitations */}
      <section className="rounded-xl bg-[#1E1B18] text-[#FAF7F2] p-7 sm:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 print:hidden">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#DFBA74]">
            Hemat ±{formatRupiah(catering.estimatedPrintInviteSavings)} biaya cetak · RSVP lebih akurat
          </p>
          <h2 className="font-serif text-2xl font-semibold text-white">
            Kunci estimasi tamu lebih tepat dengan undangan digital e-Moment
          </h2>
          <p className="text-xs sm:text-sm text-[#CFC5B8] leading-relaxed">
            Dengan tautan tamu personal dan konfirmasi RSVP online, Anda bisa memastikan jumlah pax sebelum pelunasan katering. Baca juga{' '}
            <button
              type="button"
              onClick={() => onNavigateBlog('cara-menyusun-budget-pernikahan-realistis')}
              className="underline decoration-[#DFBA74]/70 underline-offset-4 text-[#F2DFB4] hover:text-white cursor-pointer"
            >
              panduan menyusun budget pernikahan
            </button>{' '}
            atau{' '}
            <button
              type="button"
              onClick={() => onNavigateBlog('cara-membuat-undangan-website-di-e-moment')}
              className="underline decoration-[#DFBA74]/70 underline-offset-4 text-[#F2DFB4] hover:text-white cursor-pointer"
            >
              tutorial membuat undangan website
            </button>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={onGetStarted}
          className="px-6 py-3 rounded-lg bg-[#C69C5D] hover:bg-[#B28749] text-[#1E1B18] text-xs font-semibold shrink-0 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
        >
          Buat Undangan Gratis <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Methodology & FAQ */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-4 border-t border-[#E7DFD2] print:hidden">
        <div className="lg:col-span-5 space-y-3 text-sm text-[#4A423A] leading-relaxed">
          <h2 className="font-serif text-2xl font-semibold text-[#1E1B18]">
            Dasar Perhitungan Kalkulator
          </h2>
          <p>
            Seluruh persentase default dan rumus katering dirangkum dari praktik perencana pernikahan di Indonesia: pos katering 35%–45%, gedung/venue 12%–20%, dekorasi dan dokumentasi masing-masing 8%–12%, serta dana darurat minimal 5%–10%.
          </p>
          <p>
            Pengali wilayah (Jabodetabek/Bali 1,25×, Kota Besar 1,0×, dan Kota Kecil/Kabupaten 0,78×) digunakan sebagai patokan awal dan seluruh nominal dapat Anda ubah bebas sesuai penawaran vendor di kota Anda.
          </p>
        </div>

        <div className="lg:col-span-7 space-y-2">
          <h2 className="font-serif text-2xl font-semibold text-[#1E1B18] mb-3">
            Pertanyaan yang Sering Diajukan
          </h2>
          <div className="divide-y divide-[#E7DFD2] border-y border-[#E7DFD2]">
            {CALCULATOR_FAQS.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={i} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#1E1B18] cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#8E6528] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#5E544B]">{faq.answer}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
