import React, { useMemo, useState } from 'react';
import { PieChart } from 'lucide-react';
import {
  ForecastUnitMode,
} from '../../types';
import { formatEok, formatWon } from '../../data/costForecastData';

const DEPRECIATION_ITEM_META: Array<{
  itemNumber: number;
  displayName: string;
  defaultColor: string;
}> = [
  {
    itemNumber: 6,
    displayName: '감가상각비 GPU System',
    defaultColor: '#1E293B',
  },
  {
    itemNumber: 7,
    displayName: '감가상각비 DC 구축',
    defaultColor: '#F59E0B',
  },
  {
    itemNumber: 8,
    displayName: '감가상각비 Fit out 공사',
    defaultColor: '#F97316',
  },
  {
    itemNumber: 9,
    displayName: '감가상각비 액체냉각구축',
    defaultColor: '#0284C7',
  },
];

const DEPRECIATION_ITEM_NUMBERS = new Set(
  DEPRECIATION_ITEM_META.map((m) => m.itemNumber)
);
const DEPRECIATION_TOTAL_COLOR = '#1E293B';
const REST_ITEMS_COLOR = '#10B981';

type ChartViewMode = 'detail' | 'summary';
type PeriodSelection = string;
type PieRow = { itemNumber: number; name: string; values: Record<string, number>; total: number; color: string };

interface SliceDatum {
  key: string;
  label: string;
  value: number;
  color: string;
  group: 'depreciation' | 'rest';
  excluded?: boolean;
  subLabel?: string;
}

interface ArcSlice extends SliceDatum {
  ratio: number;
  startAngle: number;
  endAngle: number;
}

interface DepreciationRatioPieChartCardProps {
  rows25: PieRow[];
  periods: { key: string; label: string; months: number }[];
  unitMode: ForecastUnitMode;
  includeGpuDepreciation: boolean;
}

function formatKoreanCompact(val: number): string {
  if (val <= 0) return '0원';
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
    return `${Math.round(val / 10_000).toLocaleString('ko-KR')}만`;
  }
  return `${Math.round(val).toLocaleString('ko-KR')}원`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildDonutSegmentPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, startAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(3)} ${outerStart.y.toFixed(3)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 0 ${outerEnd.x.toFixed(3)} ${outerEnd.y.toFixed(3)}`,
    `L ${innerStart.x.toFixed(3)} ${innerStart.y.toFixed(3)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 1 ${innerEnd.x.toFixed(3)} ${innerEnd.y.toFixed(3)}`,
    'Z',
  ].join(' ');
}

function formatPercentage(ratio: number): string {
  const pct = ratio * 100;
  if (pct > 0 && pct < 0.1) {
    return '<0.1%';
  }
  return `${pct.toFixed(1)}%`;
}

export const DepreciationRatioPieChartCard: React.FC<
  DepreciationRatioPieChartCardProps
> = ({ rows25, periods, unitMode, includeGpuDepreciation }) => {
  const [viewMode, setViewMode] = useState<ChartViewMode>('detail');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodSelection>('all');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const getRowAmount = (row: PieRow | undefined): number => {
    if (!row) return 0;
    if (selectedPeriod === 'all') {
      return row.total > 0 ? row.total : 0;
    }
    const v = row.values[selectedPeriod] ?? 0;
    return v > 0 ? v : 0;
  };

  const {
    depreciationRows,
    depreciationTotal,
    restItemCount,
    restTotal,
    grandTotal,
    legendItems,
    arcSlices,
    topRestPreview,
  } = useMemo(() => {
    const rowMap = new Map(rows25.map((r) => [r.itemNumber, r]));

    const depItems: SliceDatum[] = DEPRECIATION_ITEM_META.map((meta) => {
      const row = rowMap.get(meta.itemNumber);
      const isExcludedGpu =
        meta.itemNumber === 6 && !includeGpuDepreciation;
      return {
        key: `dep-${meta.itemNumber}`,
        label: meta.displayName,
        value: isExcludedGpu ? 0 : getRowAmount(row),
        color: row?.color || meta.defaultColor,
        group: 'depreciation',
        excluded: isExcludedGpu,
        subLabel: isExcludedGpu ? '제외됨' : undefined,
      };
    });

    const depSum = depItems.reduce((acc, item) => acc + item.value, 0);

    const restRows = rows25.filter(
      (r) => !DEPRECIATION_ITEM_NUMBERS.has(r.itemNumber)
    );
    const restSum = restRows.reduce((acc, r) => acc + getRowAmount(r), 0);
    const rankedRest = restRows
      .map((r) => ({ name: r.name, value: getRowAmount(r) }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 3);

    const total = depSum + restSum;

    const restSlice: SliceDatum = {
      key: 'rest-all',
      label: `나머지 항목 (${restRows.length}개 항목 합계)`,
      value: restSum,
      color: REST_ITEMS_COLOR,
      group: 'rest',
      subLabel: `전력료·인건비·수선유지비 등`,
    };

    const depTotalSlice: SliceDatum = {
      key: 'dep-total',
      label: includeGpuDepreciation
        ? '감가상각비 합계 (4개 항목)'
        : '감가상각비 합계 (GPU System 제외 · 3개 항목)',
      value: depSum,
      color: DEPRECIATION_TOTAL_COLOR,
      group: 'depreciation',
    };

    const itemsForLegend =
      viewMode === 'detail' ? [...depItems, restSlice] : [depTotalSlice, restSlice];

    const nonZeroSlices = itemsForLegend.filter((s) => s.value > 0);
    let cursor = 0;
    const computedArcs: ArcSlice[] =
      total > 0
        ? nonZeroSlices.map((s) => {
            const ratio = s.value / total;
            const startAngle = cursor;
            const sweep = ratio * 360;
            const endAngle = startAngle + sweep;
            cursor = endAngle;
            return {
              ...s,
              ratio,
              startAngle,
              endAngle,
            };
          })
        : [];

    return {
      depreciationRows: depItems,
      depreciationTotal: depSum,
      restItemCount: restRows.length,
      restTotal: restSum,
      grandTotal: total,
      legendItems: itemsForLegend,
      arcSlices: computedArcs,
      topRestPreview: rankedRest,
    };
  }, [rows25, selectedPeriod, includeGpuDepreciation, viewMode]);

  const formatMetricValue = (val: number): string => {
    if (val <= 0) return '-';
    return unitMode === 'won'
      ? `${formatWon(val)} 원`
      : `${formatEok(val, false)} 억 원`;
  };

  const depreciationRatio = grandTotal > 0 ? depreciationTotal / grandTotal : 0;
  const restRatio = grandTotal > 0 ? restTotal / grandTotal : 0;

  const activePeriodMeta =
    selectedPeriod === 'all'
      ? null
      : periods.find((p) => p.key === selectedPeriod) ?? null;
  const periodContextLabel = activePeriodMeta
    ? `${activePeriodMeta.label} (${activePeriodMeta.months}개월)`
    : `전체 기간 (${periods.reduce((s, p) => s + (p.months || 0), 0)}개월)`;

  const activeSlice = hoveredKey
    ? legendItems.find((item) => item.key === hoveredKey) ?? null
    : null;
  const activeRatio =
    activeSlice && grandTotal > 0 ? activeSlice.value / grandTotal : 0;

  const cx = 140;
  const cy = 140;
  const baseOuterR = 112;
  const activeOuterR = 119;
  const innerR = 68;

  return (
    <div className="card-enterprise bg-white overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
            <span className="font-semibold text-[#2563EB]">
              원형 그래프 · 비용 비중 분석
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{periodContextLabel}</span>
            {!includeGpuDepreciation && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-semibold">
                  감가상각비 GPU System 제외
                </span>
              </>
            )}
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#172033] flex items-center gap-2">
            <PieChart className="w-4 h-4 text-[#2563EB] shrink-0" />
            <span>감가상각비 vs 나머지 항목 비용 비율</span>
          </h3>
        </div>

        {/* Mode Switch */}
        <div
          role="tablist"
          aria-label="감가상각비 원형 그래프 보기 방식"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[8px] bg-slate-100 border border-slate-200 self-start lg:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'detail'}
            onClick={() => {
              setHoveredKey(null);
              setViewMode('detail');
            }}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-[6px] transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'detail'
                ? 'bg-white text-[#2563EB] shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-[#172033]'
            }`}
          >
            세부 감가상각비별 (4종 + 나머지)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'summary'}
            onClick={() => {
              setHoveredKey(null);
              setViewMode('summary');
            }}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-[6px] transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'summary'
                ? 'bg-white text-[#2563EB] shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-[#172033]'
            }`}
          >
            합계 비교 (감가상각비 vs 나머지)
          </button>
        </div>
      </div>

      {/* Period Filter Strip */}
      <div className="px-5 py-2.5 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-500 font-medium mr-1">비교 기간:</span>
          <button
            type="button"
            onClick={() => setSelectedPeriod('all')}
            className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
              selectedPeriod === 'all'
                ? 'bg-[#172033] text-white border-[#172033]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-[#172033]'
            }`}
          >
            전체 기간
          </button>
          {periods.map((p) => {
            const active = selectedPeriod === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setSelectedPeriod(p.key)}
                className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-[#172033]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="text-[11px] font-mono tabular-nums text-slate-600">
          {activeSlice ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                style={{ backgroundColor: activeSlice.color }}
              />
              <span className="font-sans font-semibold text-[#172033]">
                {activeSlice.label}
              </span>
              <span className="text-slate-400">·</span>
              <strong className="text-[#2563EB]">
                {formatMetricValue(activeSlice.value)}
              </strong>
              <span className="text-slate-500">
                ({formatPercentage(activeRatio)})
              </span>
            </span>
          ) : (
            <span className="font-sans text-slate-400">
              그래프 조각이나 항목에 마우스를 올리면 상세 금액이 표시됩니다
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6">
        {grandTotal <= 0 ? (
          <div className="rounded-[10px] border border-dashed border-slate-200 bg-slate-50/70 px-4 py-12 text-center text-xs text-slate-500">
            선택한 기간({periodContextLabel})에 집계된 비용 데이터가 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Donut SVG */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center">
              <div className="relative w-[260px] h-[260px] sm:w-[280px] sm:h-[280px]">
                <svg
                  viewBox="0 0 280 280"
                  className="w-full h-full overflow-visible"
                  role="img"
                  aria-label={`감가상각비 ${formatPercentage(depreciationRatio)} 대 나머지 항목 ${formatPercentage(restRatio)} 원형 그래프`}
                >
                  {/* Background track */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={(baseOuterR + innerR) / 2}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth={baseOuterR - innerR}
                  />

                  {arcSlices.map((slice) => {
                    const isHovered = hoveredKey === slice.key;
                    const isDimmed = hoveredKey !== null && !isHovered;
                    const outerR = isHovered ? activeOuterR : baseOuterR;

                    // Full circle fallback when a single slice accounts for 100%
                    if (slice.ratio >= 0.9999) {
                      return (
                        <circle
                          key={slice.key}
                          cx={cx}
                          cy={cy}
                          r={(outerR + innerR) / 2}
                          fill="none"
                          stroke={slice.color}
                          strokeWidth={outerR - innerR}
                          className="cursor-pointer transition-all duration-150"
                          onMouseEnter={() => setHoveredKey(slice.key)}
                          onMouseLeave={() => setHoveredKey(null)}
                        >
                          <title>
                            {slice.label}: {formatMetricValue(slice.value)} (
                            {formatPercentage(slice.ratio)})
                          </title>
                        </circle>
                      );
                    }

                    const d = buildDonutSegmentPath(
                      cx,
                      cy,
                      outerR,
                      innerR,
                      slice.startAngle,
                      slice.endAngle
                    );

                    return (
                      <path
                        key={slice.key}
                        d={d}
                        fill={slice.color}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                        opacity={isDimmed ? 0.3 : 1}
                        className="cursor-pointer transition-all duration-150"
                        onMouseEnter={() => setHoveredKey(slice.key)}
                        onMouseLeave={() => setHoveredKey(null)}
                      >
                        <title>
                          {slice.label}: {formatMetricValue(slice.value)} (
                          {formatPercentage(slice.ratio)})
                        </title>
                      </path>
                    );
                  })}
                </svg>

                {/* Center KPI Readout */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                  {activeSlice ? (
                    <>
                      <span className="text-[11px] font-semibold text-slate-500 leading-tight line-clamp-2 max-w-[120px]">
                        {activeSlice.group === 'rest'
                          ? '나머지 항목'
                          : activeSlice.label}
                      </span>
                      <span
                        className="text-2xl font-bold font-mono tabular-nums leading-tight mt-0.5"
                        style={{ color: activeSlice.color }}
                      >
                        {formatPercentage(activeRatio)}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                        {formatKoreanCompact(activeSlice.value)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[11px] font-semibold text-slate-500">
                        감가상각비 비중
                      </span>
                      <span className="text-2xl font-bold font-mono text-[#172033] tabular-nums leading-tight mt-0.5">
                        {formatPercentage(depreciationRatio)}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums mt-1 pt-1 border-t border-slate-200/80">
                        총 {formatKoreanCompact(grandTotal)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Right Panel: Summary Split Bar + Itemized Breakdown */}
            <div className="lg:col-span-7 space-y-5">
              {/* Two-way Summary Strip */}
              <div className="p-4 rounded-[10px] bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                        style={{ backgroundColor: DEPRECIATION_TOTAL_COLOR }}
                      />
                      <span>
                        감가상각비 합계
                        {includeGpuDepreciation ? ' (4종)' : ' (3종)'}
                      </span>
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-xl font-bold font-mono text-[#172033] tabular-nums">
                        {formatPercentage(depreciationRatio)}
                      </span>
                      <span className="text-xs font-mono text-slate-600 tabular-nums">
                        {formatMetricValue(depreciationTotal)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:border-l sm:border-slate-200 sm:pl-4">
                    <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                        style={{ backgroundColor: REST_ITEMS_COLOR }}
                      />
                      <span>나머지 항목 합계 ({restItemCount}종)</span>
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-xl font-bold font-mono text-emerald-700 tabular-nums">
                        {formatPercentage(restRatio)}
                      </span>
                      <span className="text-xs font-mono text-slate-600 tabular-nums">
                        {formatMetricValue(restTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Proportional Bar */}
                <div
                  className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 flex"
                  aria-hidden="true"
                >
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${(depreciationRatio * 100).toFixed(2)}%`,
                      backgroundColor: DEPRECIATION_TOTAL_COLOR,
                    }}
                  />
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${(restRatio * 100).toFixed(2)}%`,
                      backgroundColor: REST_ITEMS_COLOR,
                    }}
                  />
                </div>
              </div>

              {/* Detailed Legend List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-1">
                  <span>구성 항목</span>
                  <span>금액 및 전체 대비 비중</span>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-[10px] overflow-hidden bg-white">
                  {legendItems.map((item) => {
                    const ratio = grandTotal > 0 ? item.value / grandTotal : 0;
                    const isHighlighted = hoveredKey === item.key;
                    const isDimmed = hoveredKey !== null && !isHighlighted;
                    const isEmptyZero = item.value <= 0;

                    return (
                      <div
                        key={item.key}
                        onMouseEnter={() => {
                          if (!isEmptyZero) setHoveredKey(item.key);
                        }}
                        onMouseLeave={() => setHoveredKey(null)}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs transition-colors ${
                          isEmptyZero
                            ? 'bg-slate-50/50 text-slate-400'
                            : isHighlighted
                            ? 'bg-blue-50/75 text-[#172033] cursor-pointer'
                            : isDimmed
                            ? 'opacity-65 cursor-pointer hover:bg-slate-50'
                            : 'hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-3 h-3 rounded-[3px] shrink-0 border border-black/10 ${
                              isEmptyZero ? 'opacity-35' : ''
                            }`}
                            style={{ backgroundColor: item.color }}
                          />
                          <div className="min-w-0">
                            <div className="font-semibold truncate flex items-center gap-1.5">
                              <span>{item.label}</span>
                              {item.excluded && (
                                <span className="text-[10px] font-medium text-amber-700">
                                  (제외됨)
                                </span>
                              )}
                            </div>
                            {item.group === 'rest' &&
                              topRestPreview.length > 0 && (
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  주요 포함:{' '}
                                  {topRestPreview
                                    .map((r) => r.name)
                                    .join(', ')}
                                  {restItemCount > topRestPreview.length
                                    ? ' 등'
                                    : ''}
                                </div>
                              )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                          <span
                            className={`text-xs ${
                              isEmptyZero ? 'text-slate-400' : 'text-slate-600'
                            }`}
                          >
                            {formatMetricValue(item.value)}
                          </span>
                          <span
                            className={`w-14 text-right text-xs font-bold ${
                              isEmptyZero ? 'text-slate-400' : 'text-[#172033]'
                            }`}
                          >
                            {formatPercentage(ratio)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Note when viewing summary mode showing the 4 included depreciation items */}
                {viewMode === 'summary' && (
                  <p className="text-[11px] text-slate-500 px-1 leading-relaxed">
                    감가상각비 포함 항목:{' '}
                    {depreciationRows
                      .filter((d) => !d.excluded)
                      .map((d) => `${d.label}(${formatKoreanCompact(d.value)})`)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
