import type { Be1AnalysisReport, ForecastCostRow, ForecastPeriodKey, ForecastCoverage, ConfirmedAnnualForecast } from '../types/cost';
import { FORECAST_12_ITEMS_META, FORECAST_25_ITEMS_META, FORECAST_PERIOD_KEYS, computeTotalsRow } from '../data/costForecastData.ts';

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


// Older saved reports contain the same confirmed monthly cells, but not the new BE annual payload.
export function annualForecast(costs: Costs, start: string, grouped: boolean, includeGPU: boolean) {
  let forecast: ConfirmedAnnualForecast | null | undefined = costs.annualForecast;
  if (!forecast) {
    const anchor = start.slice(0,7);
    const keys = costs.periods.map(p=>p.period);
    if (!isMonth(anchor) || !keys.length || !keys.every(isMonth)) return null;
    const buckets = new Map<ForecastPeriodKey,string[]>();
    for (const key of keys) {
      const delta = monthNumber(key) - monthNumber(anchor);
      const n = Math.floor(delta/12);
      const k = (delta < 0 ? 'yMinus1' : n === 0 ? 'y0' : 'yPlus'+n) as ForecastPeriodKey;
      if (!FORECAST_PERIOD_KEYS.includes(k)) return null;
      if (!buckets.has(k)) buckets.set(k,[]);
      buckets.get(k)!.push(key);
    }
    const periods = [...buckets].map(([key, months]) => {
      const sorted = [...months].sort(), first = sorted[0], last = sorted[sorted.length-1];
      const days = new Date(Date.UTC(Number(last.slice(0,4)), Number(last.slice(5,7)), 0)).getUTCDate();
      const label = key === 'yMinus1'?'Y-1년차':key === 'y0'?'Y년':key.replace('yPlus','Y+')+'년';
      return {key,label,startDate:first+'-01',endDate:last+'-'+days,months:months.length,source_periods:months};
    });
    forecast = {periods,items:costs.items.map(item=>({
      item_number:item.item_number,label:item.label,cells:periods.map(p=>{
        const a=amount(p.source_periods.map(key=>item.cells.find(c=>c.period===key) ??
          {period:key,value:null,origin:'missing_unavailable'}));
        return {period:p.key,actual:a.actual,approved_estimate:a.estimate,total:a.count?a.total:null,
          included_months:a.count,missing_months:a.missing};
      }),
    }))};
  }
  const {periods,items}=forecast;
  if (!periods.length) return null;
  const groups = grouped ? FORECAST_12_ITEMS_META : items.map(item => ({
    itemNumber:item.item_number,name:item.label,
    color:FORECAST_25_ITEMS_META.find(m=>m.itemNumber===item.item_number)?.color ?? '#64748b',
    source25Numbers:[item.item_number],
  }));
  const byId=new Map(items.map(item=>[item.item_number,item]));
  const rows:ForecastCostRow[]=groups.flatMap(g=>{
    const ids=g.source25Numbers.filter(n=>includeGPU||n!==6);
    if (!ids.length) return [];
    const values=Object.fromEntries(FORECAST_PERIOD_KEYS.map(k=>[k,0])) as ForecastCostRow['values'];
    const coverage:ForecastCostRow['coverage']={};
    for (const p of periods) {
      const a:ForecastCoverage={count:0,missing:0,actual:0,estimate:0};
      for(const id of ids) {
        const c=byId.get(id)?.cells.find(c=>c.period===p.key);
        if(!c) { a.missing+=p.months; continue; }
        a.count+=c.included_months; a.missing+=c.missing_months;
        a.actual+=c.actual; a.estimate+=c.approved_estimate;
      }
      coverage[p.key]=a;
      values[p.key]=a.actual+a.estimate;
    }
    const total=periods.reduce((n,p)=>n+values[p.key],0);
    const months=periods.reduce((n,p)=>n+p.months,0);
    return [{itemNumber:g.itemNumber,name:g.name,color:g.color,values,total,monthlyAvg:months?Math.round(total/months):0,coverage}];
  });
  return {periods,rows,totalsRow:computeTotalsRow(rows,periods)};
}
