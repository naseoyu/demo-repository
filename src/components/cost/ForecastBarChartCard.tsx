import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  ForecastCostRow,
  ForecastPeriodKey,
  ForecastPeriodMeta,
  ForecastUnitMode,
} from '../../types';
import {
  computeTotalsRow,
  formatEok,
  formatWon,
} from '../../data/costForecastData';

const TEN_EOK_THRESHOLD = 1_000_000_000; // 10억 원

type ChartFilterMode = 'all' | 'over10' | 'rest' | 'split';

interface ForecastBarChartCardProps {
  badgeText: string;
  title: string;
  unitMode: ForecastUnitMode;
  periods: ForecastPeriodMeta[];
  rows: ForecastCostRow[];
  totalsRow: ForecastCostRow;
  yAxisUnit?: number;
  minYAxisSteps?: number;
  axisUnitLabel?: string;
  adaptiveAxis?: boolean;
}

function formatKoreanShortValue(val: number): string {
  if (val <= 0) return '0';
  if (val >= 100_000_000) {
    const eok = val / 100_000_000;
    if (Math.abs(eok - Math.round(eok)) < 1e-6) {
      return `${Math.round(eok).toLocaleString('ko-KR')}억`;
    }
    return `${eok.toLocaleString('ko-KR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}억`;
  }
  if (val >= 10_000) {
    const man = Math.round(val / 10_000);
    return `${man.toLocaleString('ko-KR')}만`;
  }
  return `${Math.round(val).toLocaleString('ko-KR')}원`;
}

function computeAdaptiveKoreanAxis(maxVal: number): { unit: number; steps: number } {
  if (maxVal <= 0) return { unit: 100_000_000, steps: 3 };
  const candidates = [
    1_000_000,      // 100만
    2_000_000,      // 200만
    5_000_000,      // 500만
    10_000_000,     // 1,000만
    20_000_000,     // 2,000만
    50_000_000,     // 5,000만
    100_000_000,    // 1억
    200_000_000,    // 2억
    500_000_000,    // 5억
    1_000_000_000,  // 10억
    2_000_000_000,  // 20억
    5_000_000_000,  // 50억
    10_000_000_000, // 100억
  ];
  for (const unit of candidates) {
    const steps = Math.ceil(maxVal / unit);
    if (steps >= 3 && steps <= 5) {
      return { unit, steps };
    }
  }
  const fallbackUnit = 10_000_000_000;
  return {
    unit: fallbackUnit,
    steps: Math.max(3, Math.ceil(maxVal / fallbackUnit)),
  };
}

interface ChartSubPlotProps {
  subtitle: string;
  emptyMessage: string;
  unitMode: ForecastUnitMode;
  periods: ForecastPeriodMeta[];
  seriesRows: ForecastCostRow[];
  subsetTotalsRow: ForecastCostRow;
  yAxisUnit?: number;
  minYAxisSteps?: number;
  useAdaptiveAxis?: boolean;
}

const ChartSubPlot: React.FC<ChartSubPlotProps> = ({
  subtitle,
  emptyMessage,
  unitMode,
  periods,
  seriesRows,
  subsetTotalsRow,
  yAxisUnit = 5_000_000_000,
  minYAxisSteps = 4,
  useAdaptiveAxis = false,
}) => {
  const [hoveredPeriodKey, setHoveredPeriodKey] = useState<ForecastPeriodKey | null>(
    null
  );
  const [hoveredItemNumber, setHoveredItemNumber] = useState<number | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<{
    itemNumber: number;
    name: string;
    color: string;
    periodKey: ForecastPeriodKey;
    value: number;
    periodTotal: number;
  } | null>(null);

  const formatMetricValue = (val: number): string => {
    if (!val) return '-';
    return unitMode === 'won'
      ? `${formatWon(val)} 원`
      : `${formatEok(val, false)} 억 원`;
  };

  const formatBarTopLabel = (val: number): string => {
    if (val <= 0) return '-';
    if (unitMode === 'eok') {
      return `${formatEok(val)}억`;
    }
    return formatKoreanShortValue(val);
  };

  const rawMaxPeriodTotal = Math.max(
    0,
    ...periods.map((p) => subsetTotalsRow.values[p.key] ?? 0)
  );

  const { safeAxisUnit, stepCount } = useMemo(() => {
    if (useAdaptiveAxis) {
      const adaptive = computeAdaptiveKoreanAxis(rawMaxPeriodTotal);
      return { safeAxisUnit: adaptive.unit, stepCount: adaptive.steps };
    }
    const unit = yAxisUnit > 0 ? yAxisUnit : 5_000_000_000;
    const minSteps = Math.max(1, minYAxisSteps);
    const steps =
      rawMaxPeriodTotal > 0
        ? Math.max(minSteps, Math.ceil(rawMaxPeriodTotal / unit))
        : minSteps;
    return { safeAxisUnit: unit, stepCount: steps };
  }, [useAdaptiveAxis, rawMaxPeriodTotal, yAxisUnit, minYAxisSteps]);

  const maxPeriodTotal = stepCount * safeAxisUnit;
  const yAxisTicks = Array.from({ length: stepCount + 1 }, (_, idx) => {
    const val = (stepCount - idx) * safeAxisUnit;
    const bottomPct = maxPeriodTotal > 0 ? (val / maxPeriodTotal) * 100 : 0;
    return { val, bottomPct };
  });

  const hoveredPeriod =
    hoveredPeriodKey !== null
      ? periods.find((p) => p.key === hoveredPeriodKey) ?? null
      : null;

  const activeLegendItem =
    hoveredItemNumber !== null
      ? seriesRows.find((r) => r.itemNumber === hoveredItemNumber) ?? null
      : null;

  if (seriesRows.length === 0) {
    return (
      <div className="rounded-[10px] border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center text-xs text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      {/* Status & Hover Readout Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 text-xs">
        <div className="text-slate-700 font-medium">{subtitle}</div>
        {hoveredSegment ? (
          <div className="flex items-center gap-1.5 font-mono text-[#172033] tabular-nums">
            <span
              className="w-2.5 h-2.5 rounded-[2px] shrink-0"
              style={{ backgroundColor: hoveredSegment.color }}
            />
            <span className="font-sans font-semibold">{hoveredSegment.name}</span>
            <span className="text-slate-400">·</span>
            <span className="text-[#2563EB] font-bold">
              {formatMetricValue(hoveredSegment.value)}
            </span>
            <span className="text-slate-400">
              (
              {hoveredSegment.periodTotal > 0
                ? ((hoveredSegment.value / hoveredSegment.periodTotal) * 100).toFixed(1)
                : '0.0'}
              %)
            </span>
          </div>
        ) : activeLegendItem ? (
          <div className="flex items-center gap-1.5 font-mono text-[#172033] tabular-nums">
            <span
              className="w-2.5 h-2.5 rounded-[2px] shrink-0"
              style={{ backgroundColor: activeLegendItem.color }}
            />
            <span className="font-sans font-semibold">{activeLegendItem.name}</span>
            <span className="text-slate-400">·</span>
            <span>전체 합계:</span>
            <strong className="text-[#2563EB]">
              {formatMetricValue(activeLegendItem.total)}
            </strong>
          </div>
        ) : hoveredPeriod ? (
          <div className="font-mono text-[#2563EB] tabular-nums">
            {hoveredPeriod.label} ({hoveredPeriod.months}개월) 합계:{' '}
            <strong>
              {formatMetricValue(subsetTotalsRow.values[hoveredPeriod.key])}
            </strong>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">
            막대 구간이나 아래 항목에 마우스를 올리면 상세 금액이 강조 표시됩니다
          </span>
        )}
      </div>

      {/* Chart Area */}
      <div className="relative pt-8 pb-2">
        <div className="flex gap-3">
          {/* Y-axis labels (Korean units) */}
          <div className="w-16 shrink-0 relative h-[440px] sm:h-[520px] pr-2 font-mono text-[11px] text-slate-500 font-medium tabular-nums select-none">
            {yAxisTicks.map((tick) => (
              <span
                key={tick.val}
                className="absolute right-2 translate-y-1/2 leading-none whitespace-nowrap"
                style={{ bottom: `${tick.bottomPct}%` }}
              >
                {formatKoreanShortValue(tick.val)}
              </span>
            ))}
          </div>

          {/* Plot Grid + 6 Columns */}
          <div className="flex-1 relative h-[440px] sm:h-[520px] border-l border-b border-slate-200">
            {/* Horizontal gridlines */}
            {yAxisTicks.map((tick) => (
              <div
                key={tick.val}
                className="absolute inset-x-0 border-t border-slate-100 pointer-events-none"
                style={{ bottom: `${tick.bottomPct}%` }}
              />
            ))}

            <div className="relative z-10 h-full grid gap-3 sm:gap-5 px-2 sm:px-6 items-end" style={{gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))`}}>
              {periods.map((p) => {
                const periodTotal = subsetTotalsRow.values[p.key] ?? 0;
                const heightPct =
                  maxPeriodTotal > 0 ? (periodTotal / maxPeriodTotal) * 100 : 0;
                const isHovered = hoveredPeriodKey === p.key;

                return (
                  <div
                    key={p.key}
                    onMouseEnter={() => setHoveredPeriodKey(p.key)}
                    onMouseLeave={() => {
                      setHoveredPeriodKey(null);
                      setHoveredSegment(null);
                    }}
                    className="h-full flex flex-col justify-end items-center group cursor-pointer"
                  >
                    {/* Total Value Label above bar */}
                    <div className="mb-1.5 text-[10px] sm:text-[11px] font-mono font-bold text-[#172033] tabular-nums whitespace-nowrap">
                      {subsetTotalsRow.coverage?.[p.key]?.count === 0 ? "—" : periodTotal === 0 && subsetTotalsRow.coverage?.[p.key]?.count ? "0" : formatBarTopLabel(periodTotal)}
                    </div>

                    {/* Stacked Bar (All individual items, no '기타' collapse) */}
                    <div
                      className={`w-full max-w-[80px] rounded-t-[6px] overflow-hidden flex flex-col-reverse transition-opacity border border-slate-200/70 border-b-0 ${
                        hoveredPeriodKey && !isHovered ? 'opacity-65' : 'opacity-100'
                      }`}
                      style={{
                        height: `${Math.max(periodTotal > 0 ? 2 : 0, heightPct)}%`,
                      }}
                    >
                      {seriesRows.map((s) => {
                        const segVal = s.values[p.key] ?? 0;
                        if (segVal <= 0 || periodTotal <= 0) return null;
                        const segPct = (segVal / periodTotal) * 100;
                        const isItemDimmed =
                          hoveredItemNumber !== null &&
                          hoveredItemNumber !== s.itemNumber;

                        return (
                          <div
                            key={s.itemNumber}
                            title={`${s.name}: ${formatMetricValue(segVal)}`}
                            onMouseEnter={() => {
                              setHoveredItemNumber(s.itemNumber);
                              setHoveredSegment({
                                itemNumber: s.itemNumber,
                                name: s.name,
                                color: s.color,
                                periodKey: p.key,
                                value: segVal,
                                periodTotal,
                              });
                            }}
                            onMouseLeave={() => {
                              setHoveredItemNumber(null);
                              setHoveredSegment(null);
                            }}
                            className={`w-full transition-opacity ${
                              isItemDimmed ? 'opacity-25' : 'opacity-100'
                            }`}
                            style={{
                              height: `${segPct}%`,
                              backgroundColor: s.color,
                              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.45)',
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* X-axis labels */}
        <div className="flex gap-3 mt-2">
          <div className="w-16 shrink-0" />
          <div className="flex-1 grid gap-3 sm:gap-5 px-2 sm:px-6 text-center" style={{gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))`}}>
            {periods.map((p) => (
              <div key={p.key} className="min-w-0">
                <div className="text-xs font-bold text-[#172033] truncate">
                  {p.label}
                </div>
                <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                  {p.months}개월
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Full Individual Item Legend (No '기타' grouping) */}
      <div className="mt-4 pt-3.5 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2 mb-2.5 text-[11px] text-slate-500">
          <span>
            표시 항목 전체 목록 ({seriesRows.length}개 · 합계 내림차순)
          </span>
          <span className="font-mono text-slate-600 tabular-nums">
            구간 합계: {formatKoreanShortValue(subsetTotalsRow.total)}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-1.5">
          {seriesRows.map((s) => {
            const sharePct =
              subsetTotalsRow.total > 0
                ? ((s.total / subsetTotalsRow.total) * 100).toFixed(1)
                : '0.0';
            const isHighlighted = hoveredItemNumber === s.itemNumber;

            return (
              <div
                key={s.itemNumber}
                onMouseEnter={() => setHoveredItemNumber(s.itemNumber)}
                onMouseLeave={() => setHoveredItemNumber(null)}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[6px] border text-[11px] transition-colors cursor-pointer ${
                  isHighlighted
                    ? 'bg-blue-50/80 border-[#2563EB]/40 text-[#172033]'
                    : 'bg-slate-50/70 border-slate-200/70 text-slate-700 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-[3px] shrink-0 border border-black/10"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="font-medium truncate">{s.name}</span>
                </div>
                <div className="font-mono text-[10px] text-slate-500 tabular-nums shrink-0 whitespace-nowrap">
                  <span className="font-semibold text-[#172033]">
                    {formatKoreanShortValue(s.total)}
                  </span>{' '}
                  <span>({sharePct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ForecastBarChartCard: React.FC<ForecastBarChartCardProps> = ({
  badgeText,
  title,
  unitMode,
  periods,
  rows,
  totalsRow,
  yAxisUnit = 5_000_000_000,
  minYAxisSteps = 4,
  axisUnitLabel,
  adaptiveAxis = false,
}) => {
  const [filterMode, setFilterMode] = useState<ChartFilterMode>('all');

  const rankedNonZero = useMemo(
    () => [...rows].filter((r) => r.total > 0).sort((a, b) => b.total - a.total),
    [rows]
  );

  const over10Items = useMemo(
    () => rankedNonZero.filter((r) => r.total > TEN_EOK_THRESHOLD),
    [rankedNonZero]
  );
  const restItems = useMemo(
    () => rankedNonZero.filter((r) => r.total <= TEN_EOK_THRESHOLD),
    [rankedNonZero]
  );

  const over10Totals = useMemo(
    () => computeTotalsRow(over10Items, periods),
    [over10Items, periods]
  );
  const restTotals = useMemo(
    () => computeTotalsRow(restItems, periods),
    [restItems, periods]
  );

  const filterOptions: Array<{
    key: ChartFilterMode;
    label: string;
    count?: number;
  }> = [
    { key: 'all', label: '전체 항목', count: rankedNonZero.length },
    { key: 'over10', label: '10억 초과', count: over10Items.length },
    { key: 'rest', label: '나머지 항목 (10억 이하)', count: restItems.length },
    { key: 'split', label: '10억 초과 · 나머지 분리 보기' },
  ];

  return (
    <div className="card-enterprise bg-white overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
            <span className="font-semibold text-[#2563EB]">{badgeText}</span>
            <span aria-hidden="true">·</span>
            <span>막대그래프 시각화</span>
            {axisUnitLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-600">{axisUnitLabel}</span>
              </>
            )}
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#172033] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#2563EB] shrink-0" />
            <span>{title}</span>
          </h3>
        </div>

        {/* View Split Controls: All / >10억 / <=10억 Rest / Split View */}
        <div
          role="tablist"
          aria-label="비용 규모별 그래프 보기 전환"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[8px] bg-slate-100 border border-slate-200 self-start lg:self-auto"
        >
          {filterOptions.map((opt) => {
            const isActive = filterMode === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilterMode(opt.key)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-[6px] transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[#2563EB] shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-[#172033]'
                }`}
              >
                {opt.label}
                {typeof opt.count === 'number' && (
                  <span
                    className={`ml-1 font-mono text-[11px] ${
                      isActive ? 'text-[#2563EB]' : 'text-slate-400'
                    }`}
                  >
                    ({opt.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart Body */}
      <div className="p-5 sm:p-6">
        {filterMode === 'all' && (
          <ChartSubPlot
            subtitle={`연차별 총 운영 비용 추이 (전체 ${rankedNonZero.length}개 항목 개별 누적 · 기타 묶음 없음)`}
            emptyMessage="표시할 비용 항목 데이터가 없습니다."
            unitMode={unitMode}
            periods={periods}
            seriesRows={rankedNonZero}
            subsetTotalsRow={totalsRow}
            yAxisUnit={yAxisUnit}
            minYAxisSteps={minYAxisSteps}
            useAdaptiveAxis={adaptiveAxis}
          />
        )}

        {filterMode === 'over10' && (
          <ChartSubPlot
            subtitle={`총액 10억 원 초과 주요 항목 (${over10Items.length}개 항목)`}
            emptyMessage="전체 기간 합계 10억 원을 초과하는 항목이 없습니다."
            unitMode={unitMode}
            periods={periods}
            seriesRows={over10Items}
            subsetTotalsRow={over10Totals}
            yAxisUnit={yAxisUnit}
            minYAxisSteps={minYAxisSteps}
            useAdaptiveAxis={adaptiveAxis}
          />
        )}

        {filterMode === 'rest' && (
          <ChartSubPlot
            subtitle={`총액 10억 원 이하 나머지 항목 (${restItems.length}개 항목 · 세로축 자동 확대)`}
            emptyMessage="전체 기간 합계 10억 원 이하인 나머지 항목이 없습니다."
            unitMode={unitMode}
            periods={periods}
            seriesRows={restItems}
            subsetTotalsRow={restTotals}
            useAdaptiveAxis
          />
        )}

        {filterMode === 'split' && (
          <div className="space-y-8">
            <div className="p-4 sm:p-5 rounded-[10px] border border-slate-200 bg-slate-50/35">
              <ChartSubPlot
                subtitle={`① 10억 원 초과 주요 항목 (${over10Items.length}개 항목)`}
                emptyMessage="전체 기간 합계 10억 원을 초과하는 항목이 없습니다."
                unitMode={unitMode}
                periods={periods}
                seriesRows={over10Items}
                subsetTotalsRow={over10Totals}
                yAxisUnit={yAxisUnit}
                minYAxisSteps={minYAxisSteps}
            useAdaptiveAxis={adaptiveAxis}
              />
            </div>

            <div className="p-4 sm:p-5 rounded-[10px] border border-slate-200 bg-slate-50/35">
              <ChartSubPlot
                subtitle={`② 나머지 항목 — 10억 원 이하 (${restItems.length}개 항목 · 세로축 자동 확대)`}
                emptyMessage="전체 기간 합계 10억 원 이하인 나머지 항목이 없습니다."
                unitMode={unitMode}
                periods={periods}
                seriesRows={restItems}
                subsetTotalsRow={restTotals}
                useAdaptiveAxis
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
