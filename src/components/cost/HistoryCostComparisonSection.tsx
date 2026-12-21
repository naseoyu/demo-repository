import React, { useMemo, useState } from 'react';
import {
  TrendingDown,
  TrendingUp,
  Minus,
  BarChart3,
  Table2,
  AlertCircle,
} from 'lucide-react';
import type {
  AnalysisHistoryEntry,
  ForecastCostRow,
  ForecastUnitMode,
} from '../../types';
import {
  buildRows12,
  buildRows25,
  computeTotalsRow,
  formatEok,
  formatWon,
  getTotalMonths,
} from '../../data/costForecastData';
import {
  isTenantAnalysisResult,
  resolveTenantQuoteSummary,
} from '../../services/tenantDashboardBuilder';

const DEPRECIATION_ITEM_NUMBERS = new Set([6, 7, 8, 9]);

interface HistoryCostComparisonSectionProps {
  leftEntry: AnalysisHistoryEntry;
  rightEntry: AnalysisHistoryEntry;
}

interface ComparisonRow {
  itemNumber: number;
  name: string;
  color: string;
  leftTotal: number;
  rightTotal: number;
  delta: number;
  deltaPct: number | null;
  leftMonthlyAvg: number;
  rightMonthlyAvg: number;
}

function formatSeq(num: number): string {
  return String(num).padStart(3, '0');
}

function formatMoney(value: number, unitMode: ForecastUnitMode): string {
  if (value === 0) return unitMode === 'eok' ? '0.00억' : '0원';
  return unitMode === 'eok'
    ? `${formatEok(value, true)}`
    : `${formatWon(value)}원`;
}

function formatSignedMoney(value: number, unitMode: ForecastUnitMode): string {
  if (value === 0) return unitMode === 'eok' ? '0.00억' : '0원';
  const sign = value > 0 ? '+' : '-';
  const abs = Math.abs(value);
  return `${sign}${formatMoney(abs, unitMode)}`;
}

function formatPct(pct: number | null): string {
  if (pct === null || !Number.isFinite(pct)) return '-';
  if (Math.abs(pct) < 0.05) return '0.0%';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

function extractEntryForecast(entry: AnalysisHistoryEntry) {
  const forecast = entry.result?.forecast25Data;
  if (!forecast?.hasExtractedForecast || !forecast.matrix || !Array.isArray(forecast.periods) || forecast.periods.length === 0) {
    return null;
  }
  const rows25 = buildRows25(forecast.matrix, forecast.periods);
  const rows12 = buildRows12(rows25, forecast.periods);
  const totalMonths = getTotalMonths(forecast.periods);
  return { rows25, rows12, periods: forecast.periods, totalMonths };
}

function parseKrwFromMetric(raw?: string): number | null {
  if (!raw) return null;
  const eokMatch = raw.match(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*억/);
  if (eokMatch) {
    const val = Number(eokMatch[1].replace(/,/g, '')) * 100_000_000;
    return Number.isFinite(val) ? Math.round(val) : null;
  }
  const wonMatch = raw.match(/([0-9][0-9,]*)\s*원/);
  if (wonMatch) {
    const val = Number(wonMatch[1].replace(/,/g, ''));
    return Number.isFinite(val) ? Math.round(val) : null;
  }
  return null;
}

function DeltaBadge({ delta, pct }: { delta: number; pct: number | null }) {
  if (delta === 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-mono font-semibold bg-slate-100 text-slate-600 tabular-nums">
        <Minus className="w-3 h-3" />
        <span>변동 없음</span>
      </span>
    );
  }
  const isDecrease = delta < 0;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-mono font-semibold tabular-nums ${
        isDecrease
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : 'bg-rose-50 text-rose-700 border border-rose-200'
      }`}
    >
      {isDecrease ? (
        <TrendingDown className="w-3 h-3" />
      ) : (
        <TrendingUp className="w-3 h-3" />
      )}
      <span>{pct !== null ? formatPct(pct) : isDecrease ? '감소' : '증가'}</span>
    </span>
  );
}

export const HistoryCostComparisonSection: React.FC<
  HistoryCostComparisonSectionProps
> = ({ leftEntry, rightEntry }) => {
  const [granularity, setGranularity] = useState<'12' | '25'>('12');
  const [unitMode, setUnitMode] = useState<ForecastUnitMode>('won');
  const [includeGpuDep, setIncludeGpuDep] = useState<boolean>(true);
  const [onlyDiff, setOnlyDiff] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'item' | 'delta_desc'>('delta_desc');

  const leftForecast = useMemo(() => extractEntryForecast(leftEntry), [leftEntry]);
  const rightForecast = useMemo(() => extractEntryForecast(rightEntry), [rightEntry]);

  const leftIsTenant = isTenantAnalysisResult(leftEntry.result);
  const rightIsTenant = isTenantAnalysisResult(rightEntry.result);
  const bothTenant = leftIsTenant && rightIsTenant;

  const leftTenantSummary = useMemo(
    () =>
      leftIsTenant
        ? resolveTenantQuoteSummary(null, leftEntry.result, leftEntry.aidcSpecs, leftEntry.title)
        : null,
    [leftIsTenant, leftEntry]
  );
  const rightTenantSummary = useMemo(
    () =>
      rightIsTenant
        ? resolveTenantQuoteSummary(null, rightEntry.result, rightEntry.aidcSpecs, rightEntry.title)
        : null,
    [rightIsTenant, rightEntry]
  );

  // Totals derived from forecast matrix (or tenant quote summary / metrics fallback)
  const summaryStats = useMemo(() => {
    const computeForecastTotals = (fc: ReturnType<typeof extractEntryForecast>) => {
      if (!fc) return null;
      const filtered = includeGpuDep
        ? fc.rows25
        : fc.rows25.filter((r) => r.itemNumber !== 6);
      const totals = computeTotalsRow(filtered, fc.periods);
      const depTotal = fc.rows25
        .filter((r) => DEPRECIATION_ITEM_NUMBERS.has(r.itemNumber) && (includeGpuDep || r.itemNumber !== 6))
        .reduce((s, r) => s + r.total, 0);
      const opexTotal = totals.total - depTotal;
      return {
        total: totals.total,
        monthlyAvg: totals.monthlyAvg,
        depTotal,
        opexTotal,
        months: fc.totalMonths,
      };
    };

    const lf = computeForecastTotals(leftForecast);
    const rf = computeForecastTotals(rightForecast);

    const fallbackTotal = (entry: AnalysisHistoryEntry, tenantSum: typeof leftTenantSummary) => {
      if (tenantSum) return { total: tenantSum.totalFee, monthlyAvg: tenantSum.averageMonthlyFee };
      const metrics = entry.result?.keyMetrics ?? [];
      const totalM = metrics.find((m) => /총|합계|전체/.test(m.label));
      const monthlyM = metrics.find((m) => /월평균|월 평균/.test(m.label));
      const t = parseKrwFromMetric(totalM?.value);
      const mo = parseKrwFromMetric(monthlyM?.value);
      if (t !== null) return { total: t, monthlyAvg: mo ?? 0 };
      return null;
    };

    const leftTotal =
      bothTenant && includeGpuDep && leftTenantSummary
        ? leftTenantSummary.totalFee
        : lf?.total ?? fallbackTotal(leftEntry, leftTenantSummary)?.total ?? null;
    const rightTotal =
      bothTenant && includeGpuDep && rightTenantSummary
        ? rightTenantSummary.totalFee
        : rf?.total ?? fallbackTotal(rightEntry, rightTenantSummary)?.total ?? null;

    const leftMonthly =
      bothTenant && includeGpuDep && leftTenantSummary
        ? leftTenantSummary.averageMonthlyFee
        : lf?.monthlyAvg ?? fallbackTotal(leftEntry, leftTenantSummary)?.monthlyAvg ?? null;
    const rightMonthly =
      bothTenant && includeGpuDep && rightTenantSummary
        ? rightTenantSummary.averageMonthlyFee
        : rf?.monthlyAvg ?? fallbackTotal(rightEntry, rightTenantSummary)?.monthlyAvg ?? null;

    const totalDelta =
      leftTotal !== null && rightTotal !== null ? rightTotal - leftTotal : null;
    const totalPct =
      totalDelta !== null && leftTotal && leftTotal > 0
        ? (totalDelta / leftTotal) * 100
        : null;

    const monthlyDelta =
      leftMonthly !== null && rightMonthly !== null ? rightMonthly - leftMonthly : null;
    const monthlyPct =
      monthlyDelta !== null && leftMonthly && leftMonthly > 0
        ? (monthlyDelta / leftMonthly) * 100
        : null;

    return {
      leftTotal,
      rightTotal,
      totalDelta,
      totalPct,
      leftMonthly,
      rightMonthly,
      monthlyDelta,
      monthlyPct,
      leftBase: leftTenantSummary?.baseCost ?? lf?.total ?? null,
      rightBase: rightTenantSummary?.baseCost ?? rf?.total ?? null,
      leftMarkup: leftTenantSummary?.markup ?? null,
      rightMarkup: rightTenantSummary?.markup ?? null,
      leftItKw: leftTenantSummary?.requestedItKw ?? null,
      rightItKw: rightTenantSummary?.requestedItKw ?? null,
      leftDep: lf?.depTotal ?? null,
      rightDep: rf?.depTotal ?? null,
      leftOpex: lf?.opexTotal ?? null,
      rightOpex: rf?.opexTotal ?? null,
      leftMonths: lf?.months ?? null,
      rightMonths: rf?.months ?? null,
    };
  }, [
    leftForecast,
    rightForecast,
    leftEntry,
    rightEntry,
    bothTenant,
    leftTenantSummary,
    rightTenantSummary,
    includeGpuDep,
  ]);

  // Item-by-item comparison rows (requires forecast25Data on both sides)
  const comparisonRows = useMemo<ComparisonRow[]>(() => {
    if (!leftForecast || !rightForecast) return [];
    const pickRows = (fc: NonNullable<ReturnType<typeof extractEntryForecast>>): ForecastCostRow[] => {
      const base = granularity === '25' ? fc.rows25 : fc.rows12;
      return includeGpuDep
        ? base
        : base.filter((r) => r.name !== '감가상각비_GPU_System');
    };
    const leftRows = pickRows(leftForecast);
    const rightRows = pickRows(rightForecast);
    const rightMap = new Map(rightRows.map((r) => [r.name, r]));

    const combined: ComparisonRow[] = leftRows.map((lr) => {
      const rr = rightMap.get(lr.name);
      const rTotal = rr?.total ?? 0;
      const rMonthly = rr?.monthlyAvg ?? 0;
      const delta = rTotal - lr.total;
      const deltaPct = lr.total > 0 ? (delta / lr.total) * 100 : null;
      return {
        itemNumber: lr.itemNumber,
        name: lr.name,
        color: lr.color,
        leftTotal: lr.total,
        rightTotal: rTotal,
        delta,
        deltaPct,
        leftMonthlyAvg: lr.monthlyAvg,
        rightMonthlyAvg: rMonthly,
      };
    });

    const filtered = onlyDiff ? combined.filter((r) => r.delta !== 0) : combined;
    if (sortBy === 'delta_desc') {
      return [...filtered].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    }
    return filtered;
  }, [leftForecast, rightForecast, granularity, includeGpuDep, onlyDiff, sortBy]);

  const topChartRows = useMemo(() => {
    if (comparisonRows.length === 0) return [];
    return [...comparisonRows]
      .filter((r) => r.leftTotal > 0 || r.rightTotal > 0)
      .sort(
        (a, b) =>
          Math.max(b.leftTotal, b.rightTotal) - Math.max(a.leftTotal, a.rightTotal)
      )
      .slice(0, 6);
  }, [comparisonRows]);

  const chartMaxVal = useMemo(() => {
    if (topChartRows.length === 0) return 1;
    return Math.max(
      1,
      ...topChartRows.map((r) => Math.max(r.leftTotal, r.rightTotal))
    );
  }, [topChartRows]);

  const hasBothForecasts = Boolean(leftForecast && rightForecast);
  const leftLabel = `#${formatSeq(leftEntry.sequenceNumber)}`;
  const rightLabel = `#${formatSeq(rightEntry.sequenceNumber)}`;

  if (leftIsTenant || rightIsTenant) {
    const rows = [
      ['전체 이용 기간 예상 요금', summaryStats.leftTotal, summaryStats.rightTotal],
      ['월평균 이용 요금', summaryStats.leftMonthly, summaryStats.rightMonthly],
    ] as const;
    return <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-4">
      <h4 className="font-semibold">이용 요금 비교 ({leftLabel} → {rightLabel})</h4>
      {rows.map(([label, left, right]) => <div key={label} className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-sm">
        <span className="font-semibold">{label}</span>
        <span>{leftLabel}: {left == null ? '—' : formatMoney(left, 'won')}</span>
        <span>{rightLabel}: {right == null ? '—' : formatMoney(right, 'won')}</span>
      </div>)}
      <p className="text-xs text-slate-500">이용 기간과 GPU 등 조건 차이를 확인해 주세요.</p>
    </div>;
  }

  return (
    <div className="space-y-5 pt-2">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[10px] bg-white border border-slate-200">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#172033]">
            <BarChart3 className="w-4 h-4 text-[#2563EB]" />
            <span>비용 차이 분석 ({leftLabel} 기준 → {rightLabel} 비교)</span>
          </span>
          {summaryStats.leftMonths !== null && summaryStats.rightMonths !== null && summaryStats.leftMonths !== summaryStats.rightMonths && (
            <span className="px-2 py-0.5 rounded-[6px] bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
              기간 차이 주의: {summaryStats.leftMonths}개월 vs {summaryStats.rightMonths}개월
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Unit toggle */}
          <div className="inline-flex rounded-[8px] border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
            {(['won', 'eok'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setUnitMode(mode)}
                className={`px-2.5 py-1 rounded-[6px] cursor-pointer transition-colors ${
                  unitMode === mode
                    ? 'bg-white text-[#2563EB] shadow-2xs'
                    : 'text-slate-500 hover:text-[#172033]'
                }`}
              >
                {mode === 'won' ? '원 단위' : '억 단위'}
              </button>
            ))}
          </div>

          {/* Granularity toggle */}
          {hasBothForecasts && (
            <div className="inline-flex rounded-[8px] border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
              {(['12', '25'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`px-2.5 py-1 rounded-[6px] cursor-pointer transition-colors ${
                    granularity === g
                      ? 'bg-white text-[#2563EB] shadow-2xs'
                      : 'text-slate-500 hover:text-[#172033]'
                  }`}
                >
                  {g}개 항목
                </button>
              ))}
            </div>
          )}

          {/* GPU Depreciation include/exclude */}
          {hasBothForecasts && (
            <button
              type="button"
              onClick={() => setIncludeGpuDep((v) => !v)}
              className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-[8px] border cursor-pointer transition-colors ${
                includeGpuDep
                  ? 'bg-white text-slate-700 border-slate-200 hover:border-[#2563EB]'
                  : 'bg-[#172033] text-white border-[#172033]'
              }`}
            >
              {includeGpuDep ? 'GPU 감가상각 포함' : 'GPU 감가상각 제외'}
            </button>
          )}
        </div>
      </div>

      {/* Headline Cost Comparison KPI Cards */}
      {(summaryStats.leftTotal !== null || summaryStats.rightTotal !== null) ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Total Cost */}
          <div className="p-4 rounded-[10px] bg-white border border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500">
                {bothTenant && includeGpuDep ? '전체 예상 이용 요금' : '총 비용 합계'}
              </span>
              {summaryStats.totalDelta !== null && (
                <DeltaBadge delta={summaryStats.totalDelta} pct={summaryStats.totalPct} />
              )}
            </div>
            <div className="space-y-1 text-xs font-mono tabular-nums">
              <div className="flex justify-between gap-2 text-slate-500">
                <span>{leftLabel}</span>
                <span>{summaryStats.leftTotal !== null ? formatMoney(summaryStats.leftTotal, unitMode) : '-'}</span>
              </div>
              <div className="flex justify-between gap-2 text-[#172033] font-bold">
                <span>{rightLabel}</span>
                <span>{summaryStats.rightTotal !== null ? formatMoney(summaryStats.rightTotal, unitMode) : '-'}</span>
              </div>
              {summaryStats.totalDelta !== null && (
                <div
                  className={`flex justify-between gap-2 pt-1.5 border-t border-slate-100 font-bold ${
                    summaryStats.totalDelta < 0
                      ? 'text-emerald-700'
                      : summaryStats.totalDelta > 0
                      ? 'text-rose-700'
                      : 'text-slate-600'
                  }`}
                >
                  <span>차액</span>
                  <span>{formatSignedMoney(summaryStats.totalDelta, unitMode)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Monthly Avg Cost */}
          <div className="p-4 rounded-[10px] bg-white border border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500">
                {bothTenant && includeGpuDep ? '월평균 예상 요금' : '월평균 비용'}
              </span>
              {summaryStats.monthlyDelta !== null && (
                <DeltaBadge delta={summaryStats.monthlyDelta} pct={summaryStats.monthlyPct} />
              )}
            </div>
            <div className="space-y-1 text-xs font-mono tabular-nums">
              <div className="flex justify-between gap-2 text-slate-500">
                <span>{leftLabel}</span>
                <span>{summaryStats.leftMonthly !== null ? formatMoney(summaryStats.leftMonthly, unitMode) : '-'}</span>
              </div>
              <div className="flex justify-between gap-2 text-[#172033] font-bold">
                <span>{rightLabel}</span>
                <span>{summaryStats.rightMonthly !== null ? formatMoney(summaryStats.rightMonthly, unitMode) : '-'}</span>
              </div>
              {summaryStats.monthlyDelta !== null && (
                <div
                  className={`flex justify-between gap-2 pt-1.5 border-t border-slate-100 font-bold ${
                    summaryStats.monthlyDelta < 0
                      ? 'text-emerald-700'
                      : summaryStats.monthlyDelta > 0
                      ? 'text-rose-700'
                      : 'text-slate-600'
                  }`}
                >
                  <span>차액</span>
                  <span>{formatSignedMoney(summaryStats.monthlyDelta, unitMode)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Third KPI: Base cost / Depreciation */}
          {bothTenant ? (
            <div className="p-4 rounded-[10px] bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500">예상 원가</span>
                {summaryStats.leftBase !== null && summaryStats.rightBase !== null && (
                  <DeltaBadge
                    delta={summaryStats.rightBase - summaryStats.leftBase}
                    pct={summaryStats.leftBase > 0 ? ((summaryStats.rightBase - summaryStats.leftBase) / summaryStats.leftBase) * 100 : null}
                  />
                )}
              </div>
              <div className="space-y-1 text-xs font-mono tabular-nums">
                <div className="flex justify-between gap-2 text-slate-500">
                  <span>{leftLabel}</span>
                  <span>{summaryStats.leftBase !== null ? formatMoney(summaryStats.leftBase, unitMode) : '-'}</span>
                </div>
                <div className="flex justify-between gap-2 text-[#172033] font-bold">
                  <span>{rightLabel}</span>
                  <span>{summaryStats.rightBase !== null ? formatMoney(summaryStats.rightBase, unitMode) : '-'}</span>
                </div>
                {summaryStats.leftBase !== null && summaryStats.rightBase !== null && (
                  <div
                    className={`flex justify-between gap-2 pt-1.5 border-t border-slate-100 font-bold ${
                      summaryStats.rightBase - summaryStats.leftBase < 0
                        ? 'text-emerald-700'
                        : summaryStats.rightBase - summaryStats.leftBase > 0
                        ? 'text-rose-700'
                        : 'text-slate-600'
                    }`}
                  >
                    <span>차액</span>
                    <span>{formatSignedMoney(summaryStats.rightBase - summaryStats.leftBase, unitMode)}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-[10px] bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500">감가상각비 합계</span>
                {summaryStats.leftDep !== null && summaryStats.rightDep !== null && (
                  <DeltaBadge
                    delta={summaryStats.rightDep - summaryStats.leftDep}
                    pct={summaryStats.leftDep > 0 ? ((summaryStats.rightDep - summaryStats.leftDep) / summaryStats.leftDep) * 100 : null}
                  />
                )}
              </div>
              <div className="space-y-1 text-xs font-mono tabular-nums">
                <div className="flex justify-between gap-2 text-slate-500">
                  <span>{leftLabel}</span>
                  <span>{summaryStats.leftDep !== null ? formatMoney(summaryStats.leftDep, unitMode) : '-'}</span>
                </div>
                <div className="flex justify-between gap-2 text-[#172033] font-bold">
                  <span>{rightLabel}</span>
                  <span>{summaryStats.rightDep !== null ? formatMoney(summaryStats.rightDep, unitMode) : '-'}</span>
                </div>
                {summaryStats.leftDep !== null && summaryStats.rightDep !== null && (
                  <div
                    className={`flex justify-between gap-2 pt-1.5 border-t border-slate-100 font-bold ${
                      summaryStats.rightDep - summaryStats.leftDep < 0
                        ? 'text-emerald-700'
                        : summaryStats.rightDep - summaryStats.leftDep > 0
                        ? 'text-rose-700'
                        : 'text-slate-600'
                    }`}
                  >
                    <span>차액</span>
                    <span>{formatSignedMoney(summaryStats.rightDep - summaryStats.leftDep, unitMode)}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Fourth KPI: Markup (tenant) or OPEX (operator) */}
          {bothTenant ? (
            <div className="p-4 rounded-[10px] bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500">공급자 가산액 / IT 전력</span>
                {summaryStats.leftMarkup !== null && summaryStats.rightMarkup !== null && (
                  <DeltaBadge
                    delta={summaryStats.rightMarkup - summaryStats.leftMarkup}
                    pct={summaryStats.leftMarkup > 0 ? ((summaryStats.rightMarkup - summaryStats.leftMarkup) / summaryStats.leftMarkup) * 100 : null}
                  />
                )}
              </div>
              <div className="space-y-1 text-xs font-mono tabular-nums">
                <div className="flex justify-between gap-2 text-slate-500">
                  <span>{leftLabel}</span>
                  <span>{summaryStats.leftMarkup !== null ? formatMoney(summaryStats.leftMarkup, unitMode) : '-'}</span>
                </div>
                <div className="flex justify-between gap-2 text-[#172033] font-bold">
                  <span>{rightLabel}</span>
                  <span>{summaryStats.rightMarkup !== null ? formatMoney(summaryStats.rightMarkup, unitMode) : '-'}</span>
                </div>
                {(summaryStats.leftItKw !== null || summaryStats.rightItKw !== null) && (
                  <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px] text-slate-600">
                    <span>IT 전력</span>
                    <span>
                      {summaryStats.leftItKw !== null ? `${summaryStats.leftItKw.toLocaleString('ko-KR')}kW` : '-'}
                      {' → '}
                      {summaryStats.rightItKw !== null ? `${summaryStats.rightItKw.toLocaleString('ko-KR')}kW` : '-'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-[10px] bg-white border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500">운영비(감가상각 제외)</span>
                {summaryStats.leftOpex !== null && summaryStats.rightOpex !== null && (
                  <DeltaBadge
                    delta={summaryStats.rightOpex - summaryStats.leftOpex}
                    pct={summaryStats.leftOpex > 0 ? ((summaryStats.rightOpex - summaryStats.leftOpex) / summaryStats.leftOpex) * 100 : null}
                  />
                )}
              </div>
              <div className="space-y-1 text-xs font-mono tabular-nums">
                <div className="flex justify-between gap-2 text-slate-500">
                  <span>{leftLabel}</span>
                  <span>{summaryStats.leftOpex !== null ? formatMoney(summaryStats.leftOpex, unitMode) : '-'}</span>
                </div>
                <div className="flex justify-between gap-2 text-[#172033] font-bold">
                  <span>{rightLabel}</span>
                  <span>{summaryStats.rightOpex !== null ? formatMoney(summaryStats.rightOpex, unitMode) : '-'}</span>
                </div>
                {summaryStats.leftOpex !== null && summaryStats.rightOpex !== null && (
                  <div
                    className={`flex justify-between gap-2 pt-1.5 border-t border-slate-100 font-bold ${
                      summaryStats.rightOpex - summaryStats.leftOpex < 0
                        ? 'text-emerald-700'
                        : summaryStats.rightOpex - summaryStats.leftOpex > 0
                        ? 'text-rose-700'
                        : 'text-slate-600'
                    }`}
                  >
                    <span>차액</span>
                    <span>{formatSignedMoney(summaryStats.rightOpex - summaryStats.leftOpex, unitMode)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-[10px] bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            선택한 두 히스토리 중 하나 이상에 비용 합계 수치가 없어 요약 금액 비교를 생략했습니다. 아래 기본 내역 비교에서 서류·조건·지표를 확인할 수 있습니다.
          </span>
        </div>
      )}

      {/* Horizontal Grouped Bar Chart for Top 6 Cost Items */}
      {hasBothForecasts && topChartRows.length > 0 && (
        <div className="p-4 sm:p-5 rounded-[12px] bg-white border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-bold text-[#172033] flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#2563EB]" />
              <span>상위 주요 비용 항목 시각 비교 ({granularity}개 항목 기준)</span>
            </h4>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#172033]" />
                <span>기준 {leftLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#2563EB]">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#2563EB]" />
                <span>비교 {rightLabel}</span>
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {topChartRows.map((row) => {
              const leftPctWidth = Math.max(0, (row.leftTotal / chartMaxVal) * 100);
              const rightPctWidth = Math.max(0, (row.rightTotal / chartMaxVal) * 100);
              return (
                <div key={row.name} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#172033] truncate">
                      {row.name}
                    </span>
                    <div className="flex items-center gap-2 font-mono tabular-nums text-[11px]">
                      <span className="text-slate-500">
                        {formatMoney(row.leftTotal, unitMode)} → <strong className="text-[#172033]">{formatMoney(row.rightTotal, unitMode)}</strong>
                      </span>
                      <DeltaBadge delta={row.delta} pct={row.deltaPct} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#172033] transition-all duration-300"
                        style={{ width: `${leftPctWidth.toFixed(2)}%` }}
                      />
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                        style={{ width: `${rightPctWidth.toFixed(2)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detailed Item-by-Item Cost Comparison Table */}
      {hasBothForecasts ? (
        <div className="rounded-[12px] bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-bold text-[#172033] flex items-center gap-1.5">
              <Table2 className="w-4 h-4 text-[#2563EB]" />
              <span>항목별 비용 비교 표 ({comparisonRows.length}개 표시)</span>
            </h4>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyDiff}
                  onChange={(e) => setOnlyDiff(e.target.checked)}
                  className="rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span>차이 있는 항목만</span>
              </label>
              <select
                aria-label="비교 표 정렬 기준"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'item' | 'delta_desc')}
                className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-300 rounded-[6px] text-slate-700"
              >
                <option value="delta_desc">차액 큰 순</option>
                <option value="item">항목 번호 순</option>
              </select>
            </div>
          </div>

          {comparisonRows.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              차이가 있는 비용 항목이 없습니다.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-500">
                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">항목명</th>
                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">기준 {leftLabel}</th>
                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">비교 {rightLabel}</th>
                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">차액 (B-A)</th>
                    <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">증감률</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {comparisonRows.map((row) => (
                    <tr key={row.name} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-medium text-[#172033] whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                            style={{ backgroundColor: row.color }}
                          />
                          <span>{row.name}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600 whitespace-nowrap">
                        {formatMoney(row.leftTotal, unitMode)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#172033] whitespace-nowrap">
                        {formatMoney(row.rightTotal, unitMode)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap ${
                          row.delta < 0
                            ? 'text-emerald-700'
                            : row.delta > 0
                            ? 'text-rose-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {formatSignedMoney(row.delta, unitMode)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <DeltaBadge delta={row.delta} pct={row.deltaPct} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-[10px] bg-slate-100 border border-slate-200 text-xs text-slate-600">
          25개/12개 항목별 비용 비교 표는 두 분석 결과 모두 연차별 비용 전망 데이터를 포함할 때 표시됩니다.
        </div>
      )}
    </div>
  );
};
