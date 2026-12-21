import type {
  AidcProjectSpecs,
  CustomAnalysisResult,
  DataCenterId,
  ForecastPeriodKey,
  ForecastPeriodMeta,
  MonthlyElectricityPoint,
  MonthlyElectricitySeries,
} from '../types';
import {
  DEFAULT_FORECAST_25_VALUES,
  FORECAST_25_ITEMS_META,
  FORECAST_PERIOD_KEYS,
  type Forecast25Matrix,
} from '../data/costForecastData';
import { parseDurationToMonths } from '../utils/uploadHelpers';
import type { QuoteResult, UsageQuote } from './clientAnalysis';
import { TENANT_UI_PREVIEW } from './mockTenant';

export interface TenantQuoteSummary {
  dataCenterId?: DataCenterId;
  dataCenterName: string;
  baseCost: number;
  markup: number;
  totalFee: number;
  averageMonthlyFee: number;
  requestedItKw?: number;
  allocatedShare?: number;
  isPreview: boolean;
}

const formatWon = (value: number): string =>
  `${Math.round(value).toLocaleString('ko-KR')}원`;

const formatEokCompact = (value: number): string => {
  if (!Number.isFinite(value) || value === 0) return '0원';
  const eok = value / 100_000_000;
  if (Math.abs(eok) >= 1) {
    return `${eok.toLocaleString('ko-KR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}억 원`;
  }
  return formatWon(value);
};

function addMonthsUtc(dateStr: string, monthsToAdd: number): Date {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const year = match ? Number(match[1]) : 2027;
  const month = match ? Number(match[2]) - 1 : 0;
  return new Date(Date.UTC(year, month + monthsToAdd, 1));
}

function formatIsoDate(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatPeriodEndDate(startDate: Date, months: number): string {
  if (months <= 0) return formatIsoDate(startDate);
  const end = new Date(
    Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() + months, 0)
  );
  return formatIsoDate(end);
}

/**
 * Infer DataCenterId ('A' | 'B') when reloading a persisted tenant history entry
 * from Firestore (where dataCenterId is not stored in aidcSpecs rules).
 */
export function inferTenantCenterId(
  specs?: AidcProjectSpecs | null,
  title?: string,
  appliedScopeLabel?: string
): DataCenterId | undefined {
  if (specs?.dataCenterId === 'A' || specs?.dataCenterId === 'B') {
    return specs.dataCenterId;
  }
  const combined = `${title ?? ''} ${appliedScopeLabel ?? ''} ${specs?.gpuCoolingType ?? ''}`;
  if (/B센터|액체냉각|Direct Liquid Cooling/i.test(combined)) return 'B';
  if (/A센터|공기냉각|Air Cooling/i.test(combined)) return 'A';
  return undefined;
}

export function isTenantAnalysisResult(
  result: CustomAnalysisResult | null | undefined
): boolean {
  return Boolean(result?.modelUsed?.startsWith('tenant'));
}

/**
 * Build 6 forecast periods anchored to the tenant's commencement date and usage duration.
 * Distributes total months sequentially across 12-month buckets (max 60 months / 5 active years).
 */
function buildTenantPeriods(
  commencementDate: string,
  totalMonths: number
): ForecastPeriodMeta[] {
  const safeStart = /^\d{4}-\d{2}-\d{2}$/.test(commencementDate)
    ? commencementDate
    : '2027-01-01';
  const clampedMonths = Math.max(1, Math.min(60, Math.round(totalMonths || 12)));
  const labels = ['1년차', '2년차', '3년차', '4년차', '5년차', '6년차'];

  let remaining = clampedMonths;
  let offset = 0;

  return FORECAST_PERIOD_KEYS.map((key, idx) => {
    const months = Math.min(12, Math.max(0, remaining));
    remaining -= months;
    const startObj = addMonthsUtc(safeStart, offset);
    const startDate = formatIsoDate(startObj);
    const endDate = months > 0 ? formatPeriodEndDate(startObj, months) : '-';
    offset += months;
    return {
      key,
      label: labels[idx],
      startDate,
      endDate,
      months,
    };
  });
}

/**
 * Build a 25-item annual cost forecast matrix allocated from the tenant's quote baseCost.
 * Sums exactly to baseCost across active items and periods.
 * Center A (air cooling) sets liquid-cooling items (#9, #19) strictly to 0.
 */
function buildTenantForecastMatrix(
  usageQuote: UsageQuote,
  specs: AidcProjectSpecs,
  periods: ForecastPeriodMeta[]
): Forecast25Matrix {
  const totalMonths = periods.reduce((sum, p) => sum + p.months, 0);
  const safeBaseCost = Math.max(0, Math.round(usageQuote.baseCost));
  const isAirCooling =
    usageQuote.dataCenterId === 'A' ||
    /Air Cooling|공기냉각/i.test(usageQuote.dataCenterName ?? '') ||
    /Air Cooling|공기냉각/i.test(specs.gpuCoolingType ?? '');

  // Reference baseline annual shares from Y0 (full 12-month reference year)
  const rawWeights: Record<number, number> = {};
  let totalWeight = 0;

  for (const meta of FORECAST_25_ITEMS_META) {
    const num = meta.itemNumber;
    if (isAirCooling && (num === 9 || num === 19)) {
      rawWeights[num] = 0;
      continue;
    }
    const baseRef = DEFAULT_FORECAST_25_VALUES[num]?.y0 ?? 0;
    // Center B (liquid cooling) includes explicit liquid cooling capex & maintenance weights
    let weight = baseRef > 0 ? baseRef : 0;
    if (!isAirCooling && num === 9) weight = 420_000_000;
    if (!isAirCooling && num === 19) weight = 48_000_000;
    // Slightly higher power efficiency for liquid cooling (PUE 1.20 vs 1.45)
    if (!isAirCooling && num === 1) weight = Math.round(weight * 0.86);
    rawWeights[num] = weight;
    totalWeight += weight;
  }

  // Extract explicit DIA estimate when available and keep it bounded within baseCost
  const diaMatch = specs.diaBandwidth?.trim().match(/^(\d+(?:\.\d+)?)\s*(?:Gbps)?$/i);
  const diaGbps = diaMatch ? Number(diaMatch[1]) : 0;
  const targetDiaTotal =
    diaGbps > 0 && totalMonths > 0
      ? Math.min(
          Math.round(safeBaseCost * 0.4),
          Math.round(diaGbps * 1_000_000 * totalMonths)
        )
      : 0;

  const nonDiaWeightTotal = totalWeight - (rawWeights[2] ?? 0);
  const remainingForNonDia = Math.max(0, safeBaseCost - targetDiaTotal);

  const itemTotals: Record<number, number> = {};
  let allocatedSum = 0;

  for (const meta of FORECAST_25_ITEMS_META) {
    const num = meta.itemNumber;
    if (num === 2 && targetDiaTotal > 0) {
      itemTotals[num] = targetDiaTotal;
      allocatedSum += targetDiaTotal;
      continue;
    }
    const weight = rawWeights[num] ?? 0;
    if (weight <= 0 || nonDiaWeightTotal <= 0) {
      itemTotals[num] = 0;
      continue;
    }
    const val = Math.round((remainingForNonDia * weight) / nonDiaWeightTotal);
    itemTotals[num] = val;
    allocatedSum += val;
  }

  // Reconcile any rounding delta into item #1 (전력료) so total matches baseCost exactly
  const delta = safeBaseCost - allocatedSum;
  if (delta !== 0) {
    itemTotals[1] = Math.max(0, (itemTotals[1] ?? 0) + delta);
  }

  // Distribute each item total across active periods proportionally to period.months
  const matrix: Forecast25Matrix = {};
  for (const meta of FORECAST_25_ITEMS_META) {
    const num = meta.itemNumber;
    const row: Record<ForecastPeriodKey, number> = {
      yMinus1: 0,
      y0: 0,
      yPlus1: 0,
      yPlus2: 0,
      yPlus3: 0,
      yPlus4: 0,
    };

    const itemTotal = itemTotals[num] ?? 0;
    if (itemTotal > 0 && totalMonths > 0) {
      let rowAllocated = 0;
      let lastActiveKey: ForecastPeriodKey | null = null;
      for (const p of periods) {
        if (p.months <= 0) continue;
        lastActiveKey = p.key;
        const share = Math.round((itemTotal * p.months) / totalMonths);
        row[p.key] = share;
        rowAllocated += share;
      }
      if (lastActiveKey) {
        const rowDelta = itemTotal - rowAllocated;
        row[lastActiveKey] = Math.max(0, row[lastActiveKey] + rowDelta);
      }
    }
    matrix[num] = row;
  }

  return matrix;
}

/**
 * Reconstruct monthly electricity series from a tenant's forecast25Data
 * so the MonthlyElectricityLineChartCard works both immediately and after Firestore reload.
 */
export function buildTenantMonthlyElectricitySeries(
  forecast25Data: CustomAnalysisResult['forecast25Data'] | undefined,
  sourceLabel = '이용 조건 기반 전력료 산출'
): MonthlyElectricitySeries | undefined {
  if (!forecast25Data?.hasExtractedForecast) return undefined;
  const powerRow = forecast25Data.matrix?.[1];
  if (!powerRow) return undefined;

  const points: MonthlyElectricityPoint[] = [];
  // Deterministic subtle seasonal curve (summer/winter peak) whose average equals 1.0
  const seasonalFactor = [
    1.03, 0.99, 0.95, 0.93, 0.96, 1.04, 1.11, 1.12, 1.01, 0.94, 0.95, 0.97,
  ];

  for (const period of forecast25Data.periods) {
    if (!period.months || period.months <= 0) continue;
    const periodTotal = powerRow[period.key] ?? 0;
    if (periodTotal <= 0) continue;

    const startObj = addMonthsUtc(period.startDate, 0);
    const weights: number[] = [];
    let weightSum = 0;
    for (let m = 0; m < period.months; m++) {
      const cur = new Date(
        Date.UTC(startObj.getUTCFullYear(), startObj.getUTCMonth() + m, 1)
      );
      const w = seasonalFactor[cur.getUTCMonth()] ?? 1;
      weights.push(w);
      weightSum += w;
    }

    let running = 0;
    for (let m = 0; m < period.months; m++) {
      const cur = new Date(
        Date.UTC(startObj.getUTCFullYear(), startObj.getUTCMonth() + m, 1)
      );
      const yyyy = cur.getUTCFullYear();
      const mm = String(cur.getUTCMonth() + 1).padStart(2, '0');
      const isLast = m === period.months - 1;
      const amountKrw = isLast
        ? Math.max(0, periodTotal - running)
        : Math.round((periodTotal * weights[m]) / (weightSum || 1));
      running += amountKrw;

      points.push({
        monthKey: `${yyyy}-${mm}`,
        label: `${yyyy}.${mm}`,
        amountKrw,
        sourceDocName: sourceLabel,
      });
    }
  }

  if (points.length === 0) return undefined;

  return {
    points,
    sourceDocNames: [sourceLabel],
    unitDetected: '원',
    extractionMethod: 'be_result',
  };
}

/**
 * Convert a tenant QuoteResult into the full CustomAnalysisResult structure
 * rendered by DashboardPreviewPage (identical structure to operator dashboard).
 */
export function buildTenantDashboardBundle(quote: QuoteResult): {
  title: string;
  memo: string;
  aidcSpecs: AidcProjectSpecs;
  result: CustomAnalysisResult;
  monthlyElectricity?: MonthlyElectricitySeries;
} {
  const q = quote.result.usageQuote;
  const rawSpecs = quote.aidcSpecs;
  const s: AidcProjectSpecs = {
    ...rawSpecs,
    gpuSystems: rawSpecs.gpuSystems?.map((row, idx) => ({
      id: row.id || `gpu-sys-${idx + 1}`,
      gpuSystemType: row.gpuSystemType ?? rawSpecs.gpuSystemType ?? '',
      gpuCount: row.gpuCount ?? rawSpecs.gpuCount,
    })),
  };
  const centerId = q.dataCenterId ?? s.dataCenterId ?? 'A';
  const centerName =
    q.dataCenterName ||
    (centerId === 'A' ? 'A센터 (공기냉각)' : 'B센터 (액체냉각)');
  const totalMonths = parseDurationToMonths(s.usageDuration) ?? 12;
  const periods = buildTenantPeriods(s.commencementDate, totalMonths);
  const matrix = buildTenantForecastMatrix(q, s, periods);
  const forecast25Data: NonNullable<CustomAnalysisResult['forecast25Data']> = {
    hasExtractedForecast: true,
    periods,
    matrix,
  };

  const powerTotal = FORECAST_PERIOD_KEYS.reduce(
    (sum, k) => sum + (matrix[1]?.[k] ?? 0),
    0
  );
  const gpuDepTotal = FORECAST_PERIOD_KEYS.reduce(
    (sum, k) => sum + (matrix[6]?.[k] ?? 0),
    0
  );
  const diaTotal = FORECAST_PERIOD_KEYS.reduce(
    (sum, k) => sum + (matrix[2]?.[k] ?? 0),
    0
  );
  const sharePct =
    q.allocatedShare != null ? `${(q.allocatedShare * 100).toFixed(2)}%` : '미제공';
  const itKwText =
    q.requestedItKw != null
      ? `${q.requestedItKw.toLocaleString('ko-KR')} kW`
      : '미제공';
  const marginText = s.marginRate
    ? s.marginRate.endsWith('%')
      ? s.marginRate
      : `${s.marginRate}%`
    : '미지정';
  const isPreview = TENANT_UI_PREVIEW;

  const title = `${centerName} · ${s.gpuSystemType} ${s.gpuCount}개 · ${s.usageDuration}`.slice(
    0,
    200
  );
  const memo = [
    `가동 시작일 ${s.commencementDate}`,
    `스토리지 ${s.storageCapacity}`,
    `전용 회선 ${s.diaBandwidth}`,
    `요청 IT 전력 ${itKwText}`,
    isPreview ? 'UI 미리보기(예시)' : '견적 산출',
  ]
    .join(' · ')
    .slice(0, 2000);

  const appliedScopeLabel = `${centerName} · ${s.usageDuration} (${s.commencementDate} 시작)${isPreview ? ' · 미리보기' : ''}`.slice(
    0,
    500
  );

  const executiveSummary = [
    `${centerName} 기준 ${s.gpuSystemType} ${s.gpuCount}개, 스토리지(${s.storageCapacity}), 전용 회선(${s.diaBandwidth}) 조건으로 ${s.usageDuration}(${s.commencementDate} 시작) 예상 이용 요금을 산출했습니다.`,
    `전체 이용 기간 예상 요금은 ${formatWon(q.totalFee)}(월평균 ${formatWon(q.averageMonthlyFee)})이며, 예상 원가 ${formatWon(q.baseCost)}과 공급자 가산액 ${formatWon(q.markup)}(${marginText})으로 구성됩니다.`,
    q.requestedItKw != null
      ? `요청 IT 전력은 ${itKwText}(센터 IT 용량 배분 비중 ${sharePct})이며, 아래 25개 세부·12개 통합 항목 표와 그래프는 예상 원가(${formatWon(q.baseCost)}) 기준의 비율 배분 전망입니다.`
      : `아래 25개 세부·12개 통합 항목 표와 그래프는 예상 원가(${formatWon(q.baseCost)}) 기준의 비율 배분 전망입니다.`,
    isPreview
      ? '※ 현재 값은 UI 미리보기용 예시 데이터이며 실제 백엔드 계약 요금이 아닙니다.'
      : '',
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 5000);

  const keyMetrics = [
    {
      label: '전체 이용 기간 예상 요금',
      value: formatWon(q.totalFee),
      context: `${s.usageDuration} 총액 (${formatEokCompact(q.totalFee)})`,
    },
    {
      label: '월평균 예상 요금',
      value: formatWon(q.averageMonthlyFee),
      context: '전체 기간 기준 월평균 (실제 청구액과 상이 가능)',
    },
    {
      label: '예상 원가 / 공급자 가산액',
      value: formatWon(q.baseCost),
      context: `가산액 ${formatWon(q.markup)} (${marginText}${isPreview ? ' · 예시' : ''})`,
    },
    {
      label: '요청 IT 전력 / 배분 비중',
      value: itKwText,
      context: `센터 IT 용량 대비 ${sharePct}`,
    },
  ];

  const isAirCooling = centerId === 'A';
  const itemInsights = [
    {
      itemNumber: 6,
      focusNote: `배분 원가 중 감가상각비_GPU_System 예상액 ${formatWon(gpuDepTotal)} (전체의 ${q.baseCost > 0 ? ((gpuDepTotal / q.baseCost) * 100).toFixed(1) : '0.0'}%)`,
      priority: 'high',
    },
    {
      itemNumber: 1,
      focusNote: `전력료 예상액 ${formatWon(powerTotal)} (${isAirCooling ? '공기냉각 PUE 1.45 기준' : '액체냉각 PUE 1.20 기준'})`,
      priority: 'high',
    },
    {
      itemNumber: 2,
      focusNote: `전용 회선(${s.diaBandwidth}) 예상액 ${formatWon(diaTotal)}`,
      priority: 'medium',
    },
    {
      itemNumber: 9,
      focusNote: isAirCooling
        ? 'A센터(공기냉각) 선택으로 액체냉각 구축·유지보수 항목은 0원 처리됩니다.'
        : 'B센터(액체냉각) 선택으로 액체냉각 구축 및 유지보수 비용이 반영됩니다.',
      priority: isAirCooling ? 'normal' : 'medium',
    },
  ];

  const recommendations = [
    {
      title: isAirCooling ? '액체냉각 센터(B센터) 비용 비교' : '공기냉각 센터(A센터) 비용 비교',
      impactEstimate: isAirCooling ? '전력 효율 개선' : '냉각 CAPEX 비교',
      actionDetail: isAirCooling
        ? '고발열 GPU 대규모 운영 시 B센터(액체냉각)의 낮은 PUE로 전력료 비중을 줄일 수 있습니다. 조건 변경 후 히스토리 비교를 활용해 보세요.'
        : '중소규모 또는 일반 공랭 지원 GPU 워크로드는 A센터(공기냉각) 구성으로 액체냉각 구축·유지보수 항목 부담을 줄일 수 있습니다.',
    },
    {
      title: '이용 기간·약정 구간 최적화',
      impactEstimate: '월평균 단가 관리',
      actionDetail: `${s.usageDuration} 기준 월평균 예상 요금은 ${formatWon(q.averageMonthlyFee)}입니다. 프로젝트 로드맵에 맞춰 12·24·36개월 시나리오를 저장해 히스토리에서 비교하세요.`,
    },
    {
      title: '스토리지 티어 적정 용량 검토',
      impactEstimate: 'IT 전력·배분 최적화',
      actionDetail: `현재 선택한 스토리지(${s.storageCapacity})는 GPU 전력과 함께 센터 IT 배분 비중에 반영됩니다. 워크로드 I/O 요구량에 맞춰 티어를 조정해 보세요.`,
    },
    {
      title: '전용 회선(DIA) 대역폭 재점검',
      impactEstimate: `예상 ${formatEokCompact(diaTotal)}`,
      actionDetail: `전용 회선 ${s.diaBandwidth} 기준 비용이 월정액으로 반영되었습니다. 데이터 전송 피크량 대비 여유 대역폭을 점검하면 고정비 절감 여지가 있습니다.`,
    },
  ];

  const result: CustomAnalysisResult = {
    appliedScopeLabel,
    executiveSummary,
    keyMetrics,
    highlightedItemNumbers: isAirCooling ? [1, 2, 6, 7] : [1, 2, 6, 7, 9, 19],
    itemInsights,
    documentInsights: [],
    recommendations,
    forecast25Data,
    generatedAt: new Date().toISOString(),
    modelUsed: isPreview ? 'tenant-preview-mock' : 'tenant-be-quote',
  };

  const monthlyElectricity = buildTenantMonthlyElectricitySeries(
    forecast25Data,
    `${centerName} 전력료 전망`
  );

  return { title, memo, aidcSpecs: s, result, monthlyElectricity };
}

/**
 * Derive a compact TenantQuoteSummary from either the live QuoteResult or a persisted history entry.
 */
export function resolveTenantQuoteSummary(
  liveQuote: QuoteResult | null | undefined,
  result: CustomAnalysisResult | null | undefined,
  specs: AidcProjectSpecs,
  title?: string
): TenantQuoteSummary | null {
  if (liveQuote?.result?.usageQuote) {
    const q = liveQuote.result.usageQuote;
    const centerId = q.dataCenterId ?? liveQuote.aidcSpecs.dataCenterId ?? inferTenantCenterId(specs, title, result?.appliedScopeLabel);
    return {
      dataCenterId: centerId,
      dataCenterName: q.dataCenterName || (centerId === 'B' ? 'B센터 (액체냉각)' : 'A센터 (공기냉각)'),
      baseCost: q.baseCost,
      markup: q.markup,
      totalFee: q.totalFee,
      averageMonthlyFee: q.averageMonthlyFee,
      requestedItKw: q.requestedItKw,
      allocatedShare: q.allocatedShare,
      isPreview: TENANT_UI_PREVIEW,
    };
  }

  if (!result || !isTenantAnalysisResult(result)) return null;

  const parseWon = (raw?: string): number => {
    if (!raw) return 0;
    const digits = raw.replace(/[^0-9]/g, '');
    return digits ? Number(digits) : 0;
  };
  const parseFirstWon = (raw?: string): number => {
    if (!raw) return 0;
    const m = raw.match(/([0-9][0-9,]*)\s*원/);
    return m ? Number(m[1].replace(/,/g, '')) : 0;
  };

  const totalMetric = result.keyMetrics?.find((m) => m.label.includes('전체 이용 기간'));
  const monthlyMetric = result.keyMetrics?.find((m) => m.label.includes('월평균'));
  const baseMetric = result.keyMetrics?.find((m) => m.label.includes('예상 원가'));
  const powerMetric = result.keyMetrics?.find((m) => m.label.includes('IT 전력'));

  const totalFee = parseWon(totalMetric?.value);
  const averageMonthlyFee = parseWon(monthlyMetric?.value);
  const baseCost = parseWon(baseMetric?.value);
  const markupFromCtx = parseFirstWon(baseMetric?.context);
  const markup = markupFromCtx || Math.max(0, totalFee - baseCost);
  const kwMatch = powerMetric?.value?.match(/([0-9][0-9,]*)/);
  const requestedItKw = kwMatch ? Number(kwMatch[1].replace(/,/g, '')) : undefined;
  const shareMatch = powerMetric?.context?.match(/([0-9]+(?:\.[0-9]+)?)%/);
  const allocatedShare = shareMatch ? Number(shareMatch[1]) / 100 : undefined;
  const centerId = inferTenantCenterId(specs, title, result.appliedScopeLabel);

  return {
    dataCenterId: centerId,
    dataCenterName: centerId === 'B' ? 'B센터 (액체냉각)' : 'A센터 (공기냉각)',
    baseCost,
    markup,
    totalFee,
    averageMonthlyFee,
    requestedItKw,
    allocatedShare,
    isPreview: result.modelUsed === 'tenant-preview-mock',
  };
}
