import type {
  ForecastCostItemMeta,
  ForecastCostRow,
  ForecastPeriodKey,
  ForecastPeriodMeta,
} from '../types';

export const FORECAST_PERIOD_KEYS: ForecastPeriodKey[] = [
  'yMinus1',
  'y0',
  'yPlus1',
  'yPlus2',
  'yPlus3',
  'yPlus4',
];

export const DEFAULT_FORECAST_PERIODS: ForecastPeriodMeta[] = [
  {
    key: 'yMinus1',
    label: 'Y-1년차',
    startDate: '2026-01-01',
    endDate: '2026-09-30',
    months: 9,
  },
  {
    key: 'y0',
    label: 'Y년',
    startDate: '2026-10-01',
    endDate: '2027-09-30',
    months: 12,
  },
  {
    key: 'yPlus1',
    label: 'Y+1년',
    startDate: '2027-10-01',
    endDate: '2028-09-30',
    months: 12,
  },
  {
    key: 'yPlus2',
    label: 'Y+2년',
    startDate: '2028-10-01',
    endDate: '2029-09-30',
    months: 12,
  },
  {
    key: 'yPlus3',
    label: 'Y+3년',
    startDate: '2029-10-01',
    endDate: '2030-09-30',
    months: 12,
  },
  {
    key: 'yPlus4',
    label: 'Y+4년',
    startDate: '2030-10-01',
    endDate: '2031-09-30',
    months: 12,
  },
];

export const FORECAST_12_ITEMS_META: Array<{
  itemNumber: number;
  name: string;
  color: string;
  source25Numbers: number[];
}> = [
  { itemNumber: 1, name: '전력료', color: '#2563EB', source25Numbers: [1] },
  { itemNumber: 2, name: '인터넷전용회선서비스', color: '#06B6D4', source25Numbers: [2] },
  { itemNumber: 3, name: '수도광열비', color: '#EC4899', source25Numbers: [3, 4, 5] },
  { itemNumber: 4, name: '감가상각비_GPU_System', color: '#1E293B', source25Numbers: [6] },
  { itemNumber: 5, name: '감가상각비_DC', color: '#F59E0B', source25Numbers: [7, 8, 9] },
  { itemNumber: 6, name: '인건비', color: '#10B981', source25Numbers: [10] },
  { itemNumber: 7, name: '외주용역비', color: '#8B5CF6', source25Numbers: [11, 12] },
  { itemNumber: 8, name: '수선유지비', color: '#EF4444', source25Numbers: [13, 14, 15, 16, 17, 18, 19] },
  { itemNumber: 9, name: '소모품비', color: '#84CC16', source25Numbers: [20, 21] },
  { itemNumber: 10, name: '지급수수료', color: '#F97316', source25Numbers: [22, 23] },
  { itemNumber: 11, name: '보험료', color: '#6366F1', source25Numbers: [24] },
  { itemNumber: 12, name: '세금과공과', color: '#0D9488', source25Numbers: [25] },
];

export const FORECAST_25_ITEMS_META: ForecastCostItemMeta[] = [
  { itemNumber: 1, name: '전력료', group12Number: 1, group12Name: '전력료', color: '#2563EB' },
  { itemNumber: 2, name: '인터넷전용회선서비스', group12Number: 2, group12Name: '인터넷전용회선서비스', color: '#06B6D4' },
  { itemNumber: 3, name: '연료비_발전기', group12Number: 3, group12Name: '수도광열비', color: '#EA580C' },
  { itemNumber: 4, name: '상수도_식수', group12Number: 3, group12Name: '수도광열비', color: '#38BDF8' },
  { itemNumber: 5, name: '공업용수_냉각', group12Number: 3, group12Name: '수도광열비', color: '#0D9488' },
  { itemNumber: 6, name: '감가상각비_GPU_System', group12Number: 4, group12Name: '감가상각비_GPU_System', color: '#1E293B' },
  { itemNumber: 7, name: '감가상각비_DC구축', group12Number: 5, group12Name: '감가상각비_DC', color: '#F59E0B' },
  { itemNumber: 8, name: '감가상각비_Fit-out공사', group12Number: 5, group12Name: '감가상각비_DC', color: '#F97316' },
  { itemNumber: 9, name: '감가상각비_액체냉각구축', group12Number: 5, group12Name: '감가상각비_DC', color: '#0284C7' },
  { itemNumber: 10, name: '인건비_정규직', group12Number: 6, group12Name: '인건비', color: '#10B981' },
  { itemNumber: 11, name: '외주용역비_시설운영', group12Number: 7, group12Name: '외주용역비', color: '#8B5CF6' },
  { itemNumber: 12, name: '외주용역비_NW운영', group12Number: 7, group12Name: '외주용역비', color: '#EC4899' },
  { itemNumber: 13, name: '수선유지비_건물', group12Number: 8, group12Name: '수선유지비', color: '#65A30D' },
  { itemNumber: 14, name: '수선유지비_기타', group12Number: 8, group12Name: '수선유지비', color: '#6366F1' },
  { itemNumber: 15, name: '수선유지비_전원설비', group12Number: 8, group12Name: '수선유지비', color: '#EAB308' },
  { itemNumber: 16, name: '수선유지비_환경설비', group12Number: 8, group12Name: '수선유지비', color: '#14B8A6' },
  { itemNumber: 17, name: '수선유지비_NW설비', group12Number: 8, group12Name: '수선유지비', color: '#A855F7' },
  { itemNumber: 18, name: '수선유지비_제조사유지보수', group12Number: 8, group12Name: '수선유지비', color: '#EF4444' },
  { itemNumber: 19, name: '수선유지비_액체냉각', group12Number: 8, group12Name: '수선유지비', color: '#0891B2' },
  { itemNumber: 20, name: '소모품비_시설운영', group12Number: 9, group12Name: '소모품비', color: '#D946EF' },
  { itemNumber: 21, name: '소모품비_NW운영', group12Number: 9, group12Name: '소모품비', color: '#84CC16' },
  { itemNumber: 22, name: '지급수수료_센터운영', group12Number: 10, group12Name: '지급수수료', color: '#F43F5E' },
  { itemNumber: 23, name: '지급수수료_인증검사', group12Number: 10, group12Name: '지급수수료', color: '#3B82F6' },
  { itemNumber: 24, name: '보험료', group12Number: 11, group12Name: '보험료', color: '#7C3AED' },
  { itemNumber: 25, name: '세금과공과', group12Number: 12, group12Name: '세금과공과', color: '#059669' },
];

export type Forecast25Matrix = Record<number, Record<ForecastPeriodKey, number>>;

export const DEFAULT_FORECAST_25_VALUES: Forecast25Matrix = {
  1: { yMinus1: 69665691, y0: 2149740818, yPlus1: 2207114935, yPlus2: 2265971433, yPlus3: 2326807604, yPlus4: 2390071635 },
  2: { yMinus1: 7000000, y0: 84000000, yPlus1: 84000000, yPlus2: 84000000, yPlus3: 84000000, yPlus4: 84000000 },
  3: { yMinus1: 62442545, y0: 3442778, yPlus1: 3511634, yPlus2: 4701200, yPlus3: 3653504, yPlus4: 3726574 },
  4: { yMinus1: 140339, y0: 286193, yPlus1: 295592, yPlus2: 303622, yPlus3: 312730, yPlus4: 322112 },
  5: { yMinus1: 9901, y0: 18362727, yPlus1: 18960050, yPlus2: 19481018, yPlus3: 20065448, yPlus4: 20667412 },
  6: { yMinus1: 0, y0: 11200000000, yPlus1: 11200000000, yPlus2: 11200000000, yPlus3: 11200000000, yPlus4: 11200000000 },
  7: { yMinus1: 659892188, y0: 1131243750, yPlus1: 1131243750, yPlus2: 1131243750, yPlus3: 1131243750, yPlus4: 1131243750 },
  8: { yMinus1: 0, y0: 86000000, yPlus1: 86000000, yPlus2: 86000000, yPlus3: 86000000, yPlus4: 86000000 },
  9: { yMinus1: 0, y0: 0, yPlus1: 0, yPlus2: 0, yPlus3: 0, yPlus4: 0 },
  10: { yMinus1: 36810327, y0: 134871505, yPlus1: 138917651, yPlus2: 143085180, yPlus3: 147377735, yPlus4: 151799068 },
  11: { yMinus1: 53198876, y0: 81593776, yPlus1: 84041589, yPlus2: 86562837, yPlus3: 89159722, yPlus4: 91834513 },
  12: { yMinus1: 17041818, y0: 26137889, yPlus1: 26922025, yPlus2: 27729686, yPlus3: 28561577, yPlus4: 29418424 },
  13: { yMinus1: 105477, y0: 214119, yPlus1: 218401, yPlus2: 1454036, yPlus3: 2726696, yPlus4: 2781230 },
  14: { yMinus1: 0, y0: 24863778, yPlus1: 25361053, yPlus2: 25868274, yPlus3: 26385640, yPlus4: 26913353 },
  15: { yMinus1: 2531455, y0: 5138853, yPlus1: 5241630, yPlus2: 5346462, yPlus3: 5453392, yPlus4: 5562459 },
  16: { yMinus1: 105477, y0: 214119, yPlus1: 218401, yPlus2: 4476236, yPlus3: 8861761, yPlus4: 9038997 },
  17: { yMinus1: 0, y0: 0, yPlus1: 0, yPlus2: 0, yPlus3: 0, yPlus4: 0 },
  18: { yMinus1: 31188182, y0: 63779832, yPlus1: 65693227, yPlus2: 67664024, yPlus3: 69693944, yPlus4: 71784763 },
  19: { yMinus1: 0, y0: 0, yPlus1: 0, yPlus2: 0, yPlus3: 0, yPlus4: 0 },
  20: { yMinus1: 105477, y0: 816605, yPlus1: 1441448, yPlus2: 1470277, yPlus3: 1499683, yPlus4: 1529676 },
  21: { yMinus1: 75944, y0: 154166, yPlus1: 157249, yPlus2: 160394, yPlus3: 163602, yPlus4: 166874 },
  22: { yMinus1: 3586227, y0: 7280041, yPlus1: 7425642, yPlus2: 7574155, yPlus3: 7725638, yPlus4: 7880151 },
  23: { yMinus1: 3712800, y0: 344278, yPlus1: 351163, yPlus2: 3940053, yPlus3: 365350, yPlus4: 372657 },
  24: { yMinus1: 0, y0: 2355308, yPlus1: 2402414, yPlus2: 2450462, yPlus3: 2499471, yPlus4: 2549461 },
  25: { yMinus1: 626659, y0: 1253318, yPlus1: 1253318, yPlus2: 1253318, yPlus3: 1253318, yPlus4: 1253318 },
};

export function createZeroForecast25Matrix(): Forecast25Matrix {
  const matrix: Forecast25Matrix = {};
  for (const meta of FORECAST_25_ITEMS_META) {
    matrix[meta.itemNumber] = {
      yMinus1: 0,
      y0: 0,
      yPlus1: 0,
      yPlus2: 0,
      yPlus3: 0,
      yPlus4: 0,
    };
  }
  return matrix;
}

export function getTotalMonths(periods: ForecastPeriodMeta[]): number {
  return periods.reduce((sum, p) => sum + (Number.isFinite(p.months) && p.months > 0 ? p.months : 0), 0);
}

export function buildRows25(
  matrix: Forecast25Matrix,
  periods: ForecastPeriodMeta[]
): ForecastCostRow[] {
  const totalMonths = getTotalMonths(periods);
  return FORECAST_25_ITEMS_META.map((meta) => {
    const raw = matrix[meta.itemNumber] ?? {
      yMinus1: 0,
      y0: 0,
      yPlus1: 0,
      yPlus2: 0,
      yPlus3: 0,
      yPlus4: 0,
    };
    const values: Record<ForecastPeriodKey, number> = {
      yMinus1: raw.yMinus1 || 0,
      y0: raw.y0 || 0,
      yPlus1: raw.yPlus1 || 0,
      yPlus2: raw.yPlus2 || 0,
      yPlus3: raw.yPlus3 || 0,
      yPlus4: raw.yPlus4 || 0,
    };
    const total = FORECAST_PERIOD_KEYS.reduce((acc, k) => acc + values[k], 0);
    const monthlyAvg = totalMonths > 0 ? Math.round(total / totalMonths) : 0;
    return {
      itemNumber: meta.itemNumber,
      name: meta.name,
      values,
      total,
      monthlyAvg,
      color: meta.color,
      subLabel: meta.group12Name,
    };
  });
}

export function buildRows12(
  rows25: ForecastCostRow[],
  periods: ForecastPeriodMeta[]
): ForecastCostRow[] {
  const totalMonths = getTotalMonths(periods);
  const row25Map = new Map(rows25.map((r) => [r.itemNumber, r]));

  return FORECAST_12_ITEMS_META.map((group) => {
    const values: Record<ForecastPeriodKey, number> = {
      yMinus1: 0,
      y0: 0,
      yPlus1: 0,
      yPlus2: 0,
      yPlus3: 0,
      yPlus4: 0,
    };

    for (const num of group.source25Numbers) {
      const src = row25Map.get(num);
      if (!src) continue;
      for (const key of FORECAST_PERIOD_KEYS) {
        values[key] += src.values[key];
      }
    }

    const total = FORECAST_PERIOD_KEYS.reduce((acc, k) => acc + values[k], 0);
    const monthlyAvg = totalMonths > 0 ? Math.round(total / totalMonths) : 0;
    return {
      itemNumber: group.itemNumber,
      name: group.name,
      values,
      total,
      monthlyAvg,
      color: group.color,
    };
  });
}

export function computeTotalsRow(
  rows: ForecastCostRow[],
  periods: ForecastPeriodMeta[]
): ForecastCostRow {
  const totalMonths = getTotalMonths(periods);
  const values: Record<ForecastPeriodKey, number> = {
    yMinus1: 0,
    y0: 0,
    yPlus1: 0,
    yPlus2: 0,
    yPlus3: 0,
    yPlus4: 0,
  };

  for (const r of rows) {
    for (const k of FORECAST_PERIOD_KEYS) {
      values[k] += r.values[k];
    }
  }

  const total = FORECAST_PERIOD_KEYS.reduce((acc, k) => acc + values[k], 0);
  const monthlyAvg = totalMonths > 0 ? Math.round(total / totalMonths) : 0;
  return {
    itemNumber: rows.length + 1,
    name: '합계',
    values,
    total,
    monthlyAvg,
    color: '#172033',
    ...(rows.some(r=>r.coverage) ? {coverage:Object.fromEntries(periods.map(p=>[p.key,rows.reduce((a,r)=>{
      const c=r.coverage?.[p.key];
      return c ? {count:a.count+c.count,missing:a.missing+c.missing,actual:a.actual+c.actual,estimate:a.estimate+c.estimate} : a;
    },{count:0,missing:0,actual:0,estimate:0})]))} : {}),
  };
}

export function formatWon(value: number): string {
  if (!value) return '-';
  return Math.round(value).toLocaleString('ko-KR');
}

export function formatEok(value: number, withUnitSuffix = false): string {
  if (!value) return '-';
  const eok = value / 100_000_000;
  const formatted = eok.toLocaleString('ko-KR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return withUnitSuffix ? `${formatted}억` : formatted;
}

export function parseWonInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  if (!cleaned || cleaned === '-') return 0;
  const num = Math.round(Number(cleaned));
  return Number.isFinite(num) && num >= 0 ? num : 0;
}
