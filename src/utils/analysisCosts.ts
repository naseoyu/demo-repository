import type { Be1AnalysisReport } from '../types/cost';
import { FORECAST_12_ITEMS_META } from '../data/costForecastData.ts';

export type Costs = NonNullable<Be1AnalysisReport['costs']>;
type Cell = Costs['items'][number]['cells'][number];
export type Amount = { actual: number; estimate: number; total: number; count: number; missing: number; reason: string };
export type Band = '전체' | '10억 초과' | '10억 이하' | '분리 보기';

export function amount(cells: Cell[]): Amount {
  let actual = 0, estimate = 0, count = 0;
  const reasons = new Set<string>();
  for (const cell of cells) {
    if (cell.value == null || !Number.isFinite(cell.value)) {
      reasons.add(cell.origin);
      continue;
    }
    if (cell.origin === 'actual') actual += cell.value;
    else if (cell.origin === 'approved_estimate') estimate += cell.value;
    else { reasons.add(cell.origin); continue; }
    count++;
  }
  return { actual, estimate, count, total: actual + estimate, missing: cells.length - count,
    reason: reasons.size === 1 ? [...reasons][0] : '' };
}

const labels: Record<string, string> = {
  yMinus1: '가동 전', y0: '1년차', yPlus1: '2년차', yPlus2: '3년차', yPlus3: '4년차', yPlus4: '5년차',
};
const monthNumber = (key: string) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;
const isMonth = (key: string) => /^\d{4}-(0[1-9]|1[012])$/.test(key);

export function breakdown(costs: Costs, start: string, annual: boolean, grouped: boolean, includeGPU: boolean) {
  const keys = costs.periods.map(p => p.period);
  const monthly = keys.length > 0 && keys.every(isMonth);
  const anchor = isMonth(start.slice(0, 7)) ? start.slice(0, 7) : keys[0];
  const buckets = new Map<string, string[]>();
  // 시작 전 자료는 별도 집계하고 누락된 달을 생성하지 않는다.
  for (const key of keys) {
    let label = labels[key] ?? key;
    if (annual && monthly) {
      const delta = monthNumber(key) - monthNumber(anchor);
      label = delta < 0 ? '가동 전' : Math.floor(delta / 12) + 1 + '년차';
    }
    if (!buckets.has(label)) buckets.set(label, []);
    buckets.get(label)!.push(key);
  }
  const periods = [...buckets].map(([label, months]) => ({
    label: annual && monthly ? label + ' · ' + months.length + '개월' : label, months,
  }));
  const index = new Map(costs.items.map(item => [item.item_number,
    new Map(item.cells.map(cell => [cell.period,cell]))]));
  const groups = grouped ? FORECAST_12_ITEMS_META : costs.items.map(item => ({
    name: item.label, source25Numbers: [item.item_number],
  }));
  const rows = groups.map(group => {
    const ids = group.source25Numbers.filter(id => includeGPU || id !== 6);
    const cells = periods.map(period => amount(period.months.flatMap(key =>
      ids.map(id => index.get(id)?.get(key) ?? {period:key, value:null, origin:'missing_unavailable'}))));
    const total = cells.reduce((sum, c) => sum + c.total, 0);
    return { name: group.name, cells, total, excluded: !ids.length, hasData: cells.some(c => c.count > 0) };
  });
  const trend = periods.map(({label,months}, i) => {
    const cells = rows.map(row => row.cells[i]);
    const sum = (key: 'actual'|'estimate'|'count') => cells.reduce((n,c) => n + c[key], 0);
    const actual = sum('actual'), estimate = sum('estimate');
    return { label, months, actual, estimate, count: sum('count'), total: actual + estimate };
  });
  const actual = trend.reduce((n,t) => n+t.actual, 0);
  const estimate = trend.reduce((n,t) => n+t.estimate, 0);
  const ranked = rows.filter(row => row.hasData && row.total > 0).sort((a,b) => b.total-a.total);
  return { monthly, anchor, rows, trend, actual, estimate, total: actual + estimate, ranked,
    high: ranked.filter(r => r.total > 1_000_000_000), low: ranked.filter(r => r.total <= 1_000_000_000) };
}

export function money(value: number, eok: boolean) {
  if (!eok) return Math.round(value).toLocaleString('ko-KR') + '원';
  if (value > 0 && value < 10000) return '<0.0001억 원';
  return (value/1e8).toLocaleString('ko-KR', {maximumFractionDigits:4}) + '억 원';
}
