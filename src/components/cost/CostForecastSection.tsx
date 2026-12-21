import React, { useState, useEffect, useMemo } from 'react';
import {
  Table2,
  Pencil,
  Check,
  Layers,
} from 'lucide-react';
import {
  Be1AnalysisReport,
  CustomAnalysisResult,
  ForecastPeriodKey,
  ForecastPeriodMeta,
  ForecastUnitMode,
  MonthlyElectricitySeries,
  UploadedDataCenterDoc,
} from '../../types';
import {
  DEFAULT_FORECAST_25_VALUES,
  DEFAULT_FORECAST_PERIODS,
  FORECAST_25_ITEMS_META,
  Forecast25Matrix,
  buildRows12,
  buildRows25,
  computeTotalsRow,
  formatEok,
  formatWon,
  getTotalMonths,
} from '../../data/costForecastData';
import { ForecastTableCard } from './ForecastTableCard';
import { ForecastBarChartCard } from './ForecastBarChartCard';
import { DepreciationRatioPieChartCard } from './DepreciationRatioPieChartCard';
import { MonthlyElectricityLineChartCard } from './MonthlyElectricityLineChartCard';

const MATRIX_STORAGE_KEY = 'aidc_forecast_25_matrix_v1';
const PERIODS_STORAGE_KEY = 'aidc_forecast_periods_v1';

function loadSavedMatrix(): Forecast25Matrix {
  try {
    const raw = window.localStorage.getItem(MATRIX_STORAGE_KEY);
    if (!raw) return DEFAULT_FORECAST_25_VALUES;
    const parsed = JSON.parse(raw) as Forecast25Matrix;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_FORECAST_25_VALUES;
    return parsed;
  } catch {
    return DEFAULT_FORECAST_25_VALUES;
  }
}

function loadSavedPeriods(): ForecastPeriodMeta[] {
  try {
    const raw = window.localStorage.getItem(PERIODS_STORAGE_KEY);
    if (!raw) return DEFAULT_FORECAST_PERIODS;
    const parsed = JSON.parse(raw) as ForecastPeriodMeta[];
    if (!Array.isArray(parsed) || parsed.length !== 6) {
      return DEFAULT_FORECAST_PERIODS;
    }
    return parsed;
  } catch {
    return DEFAULT_FORECAST_PERIODS;
  }
}

interface CostForecastSectionProps {
  extractedForecast?: CustomAnalysisResult['forecast25Data'];
  uploadedDocs?: UploadedDataCenterDoc[];
  be1Report?: Be1AnalysisReport;
  monthlyElectricity?: MonthlyElectricitySeries;
  syncKey?: string;
  isTenant?: boolean;
}

export const CostForecastSection: React.FC<CostForecastSectionProps> = ({
  extractedForecast,
  uploadedDocs = [],
  be1Report,
  monthlyElectricity,
  syncKey = 'default',
  isTenant = false,
}) => {
  const [matrix25, setMatrix25] = useState<Forecast25Matrix>(() =>
    extractedForecast?.hasExtractedForecast
      ? extractedForecast.matrix
      : loadSavedMatrix()
  );
  const [periods, setPeriods] = useState<ForecastPeriodMeta[]>(() =>
    extractedForecast?.hasExtractedForecast &&
    extractedForecast.periods.length === 6
      ? extractedForecast.periods
      : loadSavedPeriods()
  );
  const [dataSource, setDataSource] = useState<
    'extracted' | 'edited' | 'sample'
  >(() =>
    extractedForecast?.hasExtractedForecast ? 'extracted' : 'sample'
  );
  const lastAppliedSyncKeyRef = React.useRef<string>(
    extractedForecast?.hasExtractedForecast ? syncKey : ''
  );
  const [granularityMode, setGranularityMode] = useState<'25' | '12'>('25');
  const [unitMode, setUnitMode] = useState<ForecastUnitMode>('won');
  const [includeGpuDepreciation, setIncludeGpuDepreciation] =
    useState<boolean>(true);
  const [showAllUnitsTogether, setShowAllUnitsTogether] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);

  useEffect(() => {
    if (
      extractedForecast?.hasExtractedForecast &&
      syncKey !== lastAppliedSyncKeyRef.current
    ) {
      lastAppliedSyncKeyRef.current = syncKey;
      setMatrix25(extractedForecast.matrix);
      if (extractedForecast.periods.length === 6) {
        setPeriods(extractedForecast.periods);
      }
      setDataSource('extracted');
    }
  }, [extractedForecast, syncKey]);

  useEffect(() => {
    if (isTenant) return;
    try {
      window.localStorage.setItem(MATRIX_STORAGE_KEY, JSON.stringify(matrix25));
    } catch {
      // Ignore storage quota errors
    }
  }, [matrix25, isTenant]);

  useEffect(() => {
    if (isTenant) return;
    try {
      window.localStorage.setItem(PERIODS_STORAGE_KEY, JSON.stringify(periods));
    } catch {
      // Ignore storage quota errors
    }
  }, [periods, isTenant]);

  const rows25 = useMemo(() => buildRows25(matrix25, periods), [matrix25, periods]);
  const rows12 = useMemo(() => buildRows12(rows25, periods), [rows25, periods]);

  const displayRows25 = useMemo(
    () =>
      includeGpuDepreciation
        ? rows25
        : rows25.filter((r) => r.name !== '감가상각비_GPU_System'),
    [rows25, includeGpuDepreciation]
  );
  const displayTotals25 = useMemo(
    () => computeTotalsRow(displayRows25, periods),
    [displayRows25, periods]
  );

  const displayRows12 = useMemo(
    () =>
      includeGpuDepreciation
        ? rows12
        : rows12.filter((r) => r.name !== '감가상각비_GPU_System'),
    [rows12, includeGpuDepreciation]
  );
  const displayTotals12 = useMemo(
    () => computeTotalsRow(displayRows12, periods),
    [displayRows12, periods]
  );

  const totalMonths = getTotalMonths(periods);
  const chartYAxisUnit = includeGpuDepreciation
    ? 5_000_000_000
    : 1_000_000_000;
  const chartMinYAxisSteps = includeGpuDepreciation ? 4 : 3;

  const handleCellChange = (
    itemNumber: number,
    periodKey: ForecastPeriodKey,
    value: number
  ) => {
    setDataSource('edited');
    setMatrix25((prev) => ({
      ...prev,
      [itemNumber]: {
        ...(prev[itemNumber] ?? {
          yMinus1: 0,
          y0: 0,
          yPlus1: 0,
          yPlus2: 0,
          yPlus3: 0,
          yPlus4: 0,
        }),
        [periodKey]: value,
      },
    }));
  };

  const handlePeriodChange = (
    periodKey: ForecastPeriodKey,
    field: 'startDate' | 'endDate' | 'months',
    value: string | number
  ) => {
    setDataSource('edited');
    setPeriods((prev) =>
      prev.map((p) => (p.key === periodKey ? { ...p, [field]: value } : p))
    );
  };

  const handleToggleEditMode = () => {
    if (!isEditMode) {
      if (!showAllUnitsTogether) {
        if (granularityMode !== '25') setGranularityMode('25');
        if (unitMode !== 'won') setUnitMode('won');
      }
      if (!includeGpuDepreciation) {
        setIncludeGpuDepreciation(true);
      }
    }
    setIsEditMode((v) => !v);
  };

  const show25 = showAllUnitsTogether || granularityMode === '25';
  const show12 = showAllUnitsTogether || granularityMode === '12';
  const showWon = showAllUnitsTogether || unitMode === 'won';
  const showEok = showAllUnitsTogether || unitMode === 'eok';

  return (
    <section className="mb-10 space-y-8">
      {/* Control Toolbar Card */}
      <div className="card-enterprise p-5 sm:p-6 bg-white">
        <div className="flex flex-col gap-4">
          {/* Section Title + Summary Metrics */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-semibold text-[#2563EB]">
                25개 세부 항목 · 12개 통합 항목 연동
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">총 {totalMonths}개월 전망</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  dataSource === 'extracted'
                    ? 'text-emerald-700'
                    : dataSource === 'edited'
                    ? 'text-amber-700'
                    : 'text-slate-600'
                }`}
              >
                {dataSource === 'extracted'
                  ? isTenant
                    ? '이용 조건 기반 예상 원가 배분 데이터'
                    : '업로드 문서 추출 데이터 반영'
                  : dataSource === 'edited'
                  ? '사용자 직접 입력 데이터 반영'
                  : '기본 기준 예시 데이터 표시 중'}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#172033] flex items-center gap-2">
              <Table2 className="w-5 h-5 text-[#2563EB] shrink-0" />
              <span>년차별 데이터센터 운영 비용 전망 및 시각화</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              25가지 세부 비용 항목을 입력하면 <strong>12개 통합 항목</strong>으로 자동 합산되며,{' '}
              <strong>원/억 단위</strong> 및 <strong>감가상각비_GPU_System 포함/제외</strong> 버튼으로 표와 그래프(포함 0~200억 · 50억 단위 / 제외 10억 단위)를 전환해 확인할 수 있습니다.
            </p>
          </div>

          {/* Interactive 25/12, Won/Eok & GPU Depreciation Switches + View All */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* ON/OFF Granularity Switch: 25개 항목 <-> 12개 항목 */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-[10px] bg-slate-50 border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setShowAllUnitsTogether(false);
                  setGranularityMode('25');
                }}
                className={`text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  !showAllUnitsTogether && granularityMode === '25'
                    ? 'text-[#2563EB]'
                    : 'text-slate-500 hover:text-[#172033]'
                }`}
              >
                25개 항목
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={granularityMode === '12'}
                aria-label="항목 수 전환 스위치 (25개 항목 / 12개 항목)"
                onClick={() => {
                  setShowAllUnitsTogether(false);
                  setGranularityMode((prev) => (prev === '25' ? '12' : '25'));
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  granularityMode === '12' && !showAllUnitsTogether
                    ? 'bg-[#2563EB]'
                    : 'bg-[#172033]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    granularityMode === '12' && !showAllUnitsTogether
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAllUnitsTogether(false);
                  setGranularityMode('12');
                }}
                className={`text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  !showAllUnitsTogether && granularityMode === '12'
                    ? 'text-[#2563EB]'
                    : 'text-slate-500 hover:text-[#172033]'
                }`}
              >
                12개 항목
              </button>
            </div>

            {/* ON/OFF Unit Switch: 원 단위 <-> 억 단위 */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-[10px] bg-slate-50 border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setShowAllUnitsTogether(false);
                  setUnitMode('won');
                }}
                className={`text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  !showAllUnitsTogether && unitMode === 'won'
                    ? 'text-[#2563EB]'
                    : 'text-slate-500 hover:text-[#172033]'
                }`}
              >
                원 단위
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={unitMode === 'eok'}
                aria-label="단위 전환 스위치 (원 단위 / 억 단위)"
                onClick={() => {
                  setShowAllUnitsTogether(false);
                  setUnitMode((prev) => (prev === 'won' ? 'eok' : 'won'));
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  unitMode === 'eok' && !showAllUnitsTogether
                    ? 'bg-[#2563EB]'
                    : 'bg-[#172033]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    unitMode === 'eok' && !showAllUnitsTogether
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAllUnitsTogether(false);
                  setUnitMode('eok');
                }}
                className={`text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  !showAllUnitsTogether && unitMode === 'eok'
                    ? 'text-[#2563EB]'
                    : 'text-slate-500 hover:text-[#172033]'
                }`}
              >
                억 단위
              </button>
            </div>

            {/* ON/OFF GPU System Depreciation Switch: 감가상각비_GPU_System 포함 <-> 제외 */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-[10px] bg-slate-50 border border-slate-200">
              <button
                type="button"
                onClick={() => setIncludeGpuDepreciation(true)}
                className={`text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  includeGpuDepreciation
                    ? 'text-[#2563EB]'
                    : 'text-slate-500 hover:text-[#172033]'
                }`}
              >
                감가상각비_GPU_System 포함
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={!includeGpuDepreciation}
                aria-label="감가상각비_GPU_System 포함 또는 제외 전환 스위치"
                onClick={() => {
                  if (includeGpuDepreciation && isEditMode) {
                    setIsEditMode(false);
                  }
                  setIncludeGpuDepreciation((prev) => !prev);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  !includeGpuDepreciation ? 'bg-[#2563EB]' : 'bg-[#172033]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    !includeGpuDepreciation ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isEditMode) setIsEditMode(false);
                  setIncludeGpuDepreciation(false);
                }}
                className={`text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  !includeGpuDepreciation
                    ? 'text-[#2563EB]'
                    : 'text-slate-500 hover:text-[#172033]'
                }`}
              >
                제외
              </button>
            </div>

            {/* Toggle All 4 Tables + 4 Charts simultaneously */}
            <button
              type="button"
              onClick={() => setShowAllUnitsTogether((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[8px] border transition-colors cursor-pointer whitespace-nowrap ${
                showAllUnitsTogether
                  ? 'bg-[#172033] text-white border-[#172033]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#2563EB] hover:text-[#2563EB]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>
                {showAllUnitsTogether ? '4종 모두 보는 중' : '4종 전체 동시 보기'}
              </span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip & 25-Item Data Input Actions */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tabular-nums">
            <div>
              <span className="text-slate-500 mr-1.5">
                총 운영 비용 합계({totalMonths}개월
                {includeGpuDepreciation ? '' : ' · 감가상각비_GPU_System 제외'}):
              </span>
              <strong className="font-mono text-[#172033] text-sm">
                {unitMode === 'eok' && !showAllUnitsTogether
                  ? `${formatEok(displayTotals25.total)} 억 원`
                  : `${formatWon(displayTotals25.total)} 원`}
              </strong>
            </div>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
            <div>
              <span className="text-slate-500 mr-1.5">월평균 비용:</span>
              <strong className="font-mono text-[#2563EB] text-sm">
                {unitMode === 'eok' && !showAllUnitsTogether
                  ? `${formatEok(displayTotals25.monthlyAvg)} 억 원`
                  : `${formatWon(displayTotals25.monthlyAvg)} 원`}
              </strong>
            </div>
          </div>

          {/* 25-Item Editing Control */}
          {!isTenant && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleEditMode}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[8px] border transition-colors cursor-pointer whitespace-nowrap ${
                  isEditMode
                    ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#2563EB] text-white border-[#2563EB] hover:bg-blue-700'
                }`}
              >
                {isEditMode ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>25개 항목 입력 완료</span>
                  </>
                ) : (
                  <>
                    <Pencil className="w-3.5 h-3.5" />
                    <span>25개 항목 직접 입력·수정</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Depreciation (4 items) vs Remaining Items Ratio Pie Chart */}
      <DepreciationRatioPieChartCard
        rows25={rows25}
        periods={periods}
        unitMode={showAllUnitsTogether ? 'won' : unitMode}
        includeGpuDepreciation={includeGpuDepreciation}
      />

      {/* ===================================================================== */}
      {/* PART A: 25개 세부 항목 비용 전망 (표 + 막대그래프)                       */}
      {/* ===================================================================== */}
      {show25 && (
        <div className="space-y-5">
          <div className="px-1">
            <h3 className="text-base font-bold text-[#172033]">
              {show12 ? '01. ' : ''}년차별 데이터센터 운영 비용 전망
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {FORECAST_25_ITEMS_META.length}개 세부 원가 항목별 연차 전망 및 합계·월평균
            </p>
          </div>

          {showWon && (
            <div className="space-y-5">
              <ForecastTableCard
                badgeText={`표 1 · ${displayRows25.length}개 세부 항목 (원 단위${includeGpuDepreciation ? '' : ' · 감가상각비_GPU_System 제외'})`}
                title={`년차별 데이터센터 운영 비용 전망 (${includeGpuDepreciation ? '감가상각비_GPU_System 포함' : '감가상각비_GPU_System 제외'})`}
                unitMode="won"
                periods={periods}
                rows={displayRows25}
                totalsRow={displayTotals25}
                isEditable={isEditMode}
                onCellChange={handleCellChange}
                onPeriodChange={handlePeriodChange}
              />

              <ForecastBarChartCard
                badgeText={`막대그래프 1 · ${displayRows25.length}개 세부 항목 (원 단위)`}
                title={`25개 세부 항목별 데이터센터 운영 비용 막대그래프 (${includeGpuDepreciation ? '감가상각비_GPU_System 포함' : '감가상각비_GPU_System 제외'})`}
                unitMode="won"
                periods={periods}
                rows={displayRows25}
                totalsRow={displayTotals25}
                yAxisUnit={chartYAxisUnit}
                minYAxisSteps={chartMinYAxisSteps}
              />
            </div>
          )}

          {showEok && (
            <div className="space-y-5">
              <ForecastTableCard
                badgeText={`표 2 · ${displayRows25.length}개 세부 항목 (억 단위${includeGpuDepreciation ? '' : ' · 감가상각비_GPU_System 제외'})`}
                title={`년차별 데이터센터 운영 비용 전망 (${includeGpuDepreciation ? '감가상각비_GPU_System 포함' : '감가상각비_GPU_System 제외'})`}
                unitMode="eok"
                periods={periods}
                rows={displayRows25}
                totalsRow={displayTotals25}
              />

              <ForecastBarChartCard
                badgeText={`막대그래프 2 · ${displayRows25.length}개 세부 항목 (억 단위)`}
                title={`25개 세부 항목별 데이터센터 운영 비용 막대그래프 (${includeGpuDepreciation ? '감가상각비_GPU_System 포함' : '감가상각비_GPU_System 제외'})`}
                unitMode="eok"
                periods={periods}
                rows={displayRows25}
                totalsRow={displayTotals25}
                yAxisUnit={chartYAxisUnit}
                minYAxisSteps={chartMinYAxisSteps}
              />
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* PART B: 12개 통합 항목 비용 전망 (25개 항목에서 자동 집계, 표 + 막대그래프) */}
      {/* ===================================================================== */}
      {show12 && (
        <div className={`space-y-5 ${show25 ? 'pt-4 border-t border-slate-200' : ''}`}>
          <div className="px-1">
            <h3 className="text-base font-bold text-[#172033]">
              {show25 ? '02. ' : ''}12개 통합 항목 운영 비용 전망
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              25개 세부 항목을 12개 주요 원가 계정(수도광열비, 감가상각비_DC, 외주용역비, 수선유지비, 소모품비, 지급수수료 등)으로 자동 통합 집계합니다.
            </p>
          </div>

          {showWon && (
            <div className="space-y-5">
              <ForecastTableCard
                badgeText={`표 3 · ${displayRows12.length}개 통합 항목 (원 단위${includeGpuDepreciation ? '' : ' · 감가상각비_GPU_System 제외'})`}
                title={`년차별 데이터센터 운영 비용 전망 (12개 통합 항목 · ${includeGpuDepreciation ? '감가상각비_GPU_System 포함' : '감가상각비_GPU_System 제외'})`}
                unitMode="won"
                periods={periods}
                rows={displayRows12}
                totalsRow={displayTotals12}
              />

              <ForecastBarChartCard
                badgeText={`막대그래프 3 · ${displayRows12.length}개 통합 항목 (원 단위)`}
                title={`12개 통합 항목별 데이터센터 운영 비용 막대그래프 (${includeGpuDepreciation ? '감가상각비_GPU_System 포함' : '감가상각비_GPU_System 제외'})`}
                unitMode="won"
                periods={periods}
                rows={displayRows12}
                totalsRow={displayTotals12}
                yAxisUnit={chartYAxisUnit}
                minYAxisSteps={chartMinYAxisSteps}
              />
            </div>
          )}

          {showEok && (
            <div className="space-y-5">
              <ForecastTableCard
                badgeText={`표 4 · ${displayRows12.length}개 통합 항목 (억 단위${includeGpuDepreciation ? '' : ' · 감가상각비_GPU_System 제외'})`}
                title={`년차별 데이터센터 운영 비용 전망 (12개 통합 항목 · ${includeGpuDepreciation ? '감가상각비_GPU_System 포함' : '감가상각비_GPU_System 제외'})`}
                unitMode="eok"
                periods={periods}
                rows={displayRows12}
                totalsRow={displayTotals12}
              />

              <ForecastBarChartCard
                badgeText={`막대그래프 4 · ${displayRows12.length}개 통합 항목 (억 단위)`}
                title={`12개 통합 항목별 데이터센터 운영 비용 막대그래프 (${includeGpuDepreciation ? '감가상각비_GPU_System 포함' : '감가상각비_GPU_System 제외'})`}
                unitMode="eok"
                periods={periods}
                rows={displayRows12}
                totalsRow={displayTotals12}
                yAxisUnit={chartYAxisUnit}
                minYAxisSteps={chartMinYAxisSteps}
              />
            </div>
          )}
        </div>
      )}

      {/* Monthly Electricity Cost Line Chart (referenced from uploaded documents) */}
      <MonthlyElectricityLineChartCard
        uploadedDocs={uploadedDocs}
        be1Report={be1Report}
        initialSeries={monthlyElectricity}
        unitMode={showAllUnitsTogether ? 'won' : unitMode}
        syncKey={syncKey}
      />
    </section>
  );
};
