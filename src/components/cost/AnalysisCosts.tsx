import React, { useMemo, useState } from 'react';
import { AdvancedCostAnalytics } from './AdvancedCostAnalytics';
import { DepreciationRatioPieChartCard } from './DepreciationRatioPieChartCard';
import { MonthlyModelElectricity } from './MonthlyModelElectricity';
import { FORECAST_25_ITEMS_META } from '../../data/costForecastData';
import { ForecastBarChartCard } from './ForecastBarChartCard';
import { ForecastTableCard } from './ForecastTableCard';
import { annualForecast, breakdown, money, type Amount, type Band, type Costs } from '../../utils/analysisCosts';

function Choices<T extends string>({label, options, value, choose}: {
  label: string; options: readonly T[]; value: T; choose: (value: T) => void;
}) {
  return <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 bg-slate-100 rounded-lg p-1">
    {options.map(option => <button type="button" key={option} aria-pressed={value === option}
      onClick={() => choose(option)} className={'px-3 py-1.5 text-xs font-semibold rounded-md ' +
        (value === option ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-600 hover:bg-white')}>
      {option}
    </button>)}
  </div>;
}

const reasons: Record<string,string> = {
  excluded_estimate: '제외', missing_unavailable: '미입력', not_applicable: '해당 없음',
};
function CellAmount({cell, eok}: {cell: Amount; eok: boolean}) {
  if (!cell.count) return <span className="text-slate-500">{reasons[cell.reason] || '집계 없음'}</span>;
  return <span title={'입력 ' + money(cell.actual,false) + ' · 승인 추정 ' + money(cell.estimate,false)}>
    {cell.missing > 0 && <small className="text-amber-700">일부 </small>}
    {cell.estimate > 0 && !cell.actual ? <span className="text-teal-700">추정 {money(cell.total,eok)}</span> :
      <>{money(cell.total,eok)}{cell.estimate > 0 && <small className="block text-teal-700">추정 {money(cell.estimate,eok)} 포함</small>}</>}
  </span>;
}

type Ranking = ReturnType<typeof breakdown>['ranked'];
function RankingChart({title, rows, eok}: {title: string; rows: Ranking; eok: boolean}) {
  const max = rows[0]?.total || 1;
  return <section className="rounded-xl border border-slate-200 p-4 min-w-0">
    <h4 className="font-semibold mb-4">{title} · {rows.length}개</h4>
    {!rows.length && <p className="text-slate-500 text-sm">해당 금액 구간에 항목이 없습니다.</p>}
    <ol className="space-y-3 text-sm">
      {rows.map(row => <li key={row.name} title={money(row.total,false)}>
        <div className="flex flex-wrap justify-between gap-x-2 mb-1"><span>{row.name}</span>
          <span className="font-medium tabular-nums">{money(row.total,eok)}</span></div>
        <div className="bg-slate-100 rounded-full h-4 overflow-hidden">
          <div className="h-full rounded-full bg-indigo-500" style={{width:100*row.total/max+'%'}}/>
        </div>
      </li>)}
    </ol>
  </section>;
}

export function AnalysisCosts({costs, start, tenant = false}: {costs: Costs; start: string; tenant?: boolean}) {
  const [grouped, setGrouped] = useState(false);
  const [annual, setAnnual] = useState(false);
  const [allForecastViews, setAllForecastViews] = useState(false);
  const [includeGPU, setGPU] = useState(true);
  const [eok, setEok] = useState(true);
  const [band, setBand] = useState<Band>('전체');
  const view = useMemo(() => breakdown(costs,start,annual,grouped,includeGPU), [costs,start,annual,grouped,includeGPU]);
  const forecasts = useMemo(() => tenant ? [] : [annualForecast(costs,start,false,includeGPU),annualForecast(costs,start,true,includeGPU)], [costs,start,includeGPU,tenant]);
  const forecast = forecasts[grouped?1:0];
  const pieView = useMemo(() => breakdown(costs,start,true,false,includeGPU), [costs,start,includeGPU]);
  const piePeriods = pieView.trend.map((p,i) => ({key:String(i), label:p.label, months:pieView.monthly?p.months.length:0}));
  const pieRows = pieView.rows.map((r,i) => ({
    itemNumber: costs.items[i].item_number, name:r.name, total:r.total,
    color:FORECAST_25_ITEMS_META.find(m=>m.itemNumber===costs.items[i].item_number)?.color || '#64748b',
    values:Object.fromEntries(r.cells.map((c,j)=>[String(j),c.total])),
  }));
  const max = Math.max(1,...view.trend.map(p => p.total));
  const fmt = (n: number) => money(n,eok);
  const hasData = view.trend.some(p => p.count);
  return <section className="card-enterprise bg-white p-5 sm:p-7 mb-8 min-w-0" aria-label="비용 분석 상세">
    <h2 className="text-lg font-bold">{tenant ? '사용 기간 원가 상세' : '기간별 비용 분석'}</h2>
    <p className="text-sm my-3 text-slate-600">{tenant
      ? '가동 이전 비용과 가산액은 제외합니다. 발전기 안전검사는 3년마다, 무부하운전은 매년 반영합니다.'
      : '입력 금액과 승인한 추정액만 합산합니다. 일부 표시는 미입력 또는 제외된 칸이 포함된 소계입니다.'}</p>
    <div className="flex flex-wrap items-center gap-3 mb-4">
      <Choices label="비용 항목" options={['25개 항목','12개 통합 항목']} value={grouped?'12개 통합 항목':'25개 항목'} choose={v=>setGrouped(v==='12개 통합 항목')}/>
      <Choices label="금액 단위" options={['원 단위','억 단위']} value={eok?'억 단위':'원 단위'} choose={v=>setEok(v==='억 단위')}/>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" className="accent-blue-700 size-4" checked={includeGPU} onChange={e=>setGPU(e.target.checked)}/>
        GPU 시스템 감가상각비 포함
      </label>
    </div>
    {!includeGPU && <p className="text-sm text-amber-800 bg-amber-50 rounded-lg px-4 py-3 mb-4">
      GPU 감가상각비를 뺀 비교용 금액입니다. 기존 {tenant?'견적':'보고서'}과 저장된 이력은 유지됩니다.
    </p>}
    <div aria-live="polite" className={'grid gap-3 mb-4 ' + (tenant?'':'sm:grid-cols-3')}>
      {(tenant ? ['total'] as const : ['actual','estimate','total'] as const).map(key =>
        <div className="bg-slate-50 rounded-xl p-4" key={key}>
          <p className="text-sm text-slate-600">{key==='actual'?'입력 금액':key==='estimate'?'승인 추정액':
            !includeGPU?'GPU 감가상각 제외 합계':tenant?'원가 합계':'분석 기간 합계'}</p>
          <strong className="text-lg" title={money(view[key],false)}>{hasData?fmt(view[key]):'집계 없음'}</strong>
        </div>)}
    </div>
    {includeGPU && costs.scopeTotals && <section className="p-4 bg-blue-50 rounded-xl mb-5">
      <h3 className="font-semibold">비용 범위별 구성</h3>
      <dl className="grid sm:grid-cols-3 gap-3 my-3">
        {Object.entries(costs.scopeTotals).map(([label, amount]) =>
          <div key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="font-semibold">{fmt(amount)}</dd></div>)}
      </dl>
      <p className="text-xs text-slate-600">분석 기간 합계에 포함된 금액입니다. 센터 전체 입력액에 GPU 배분율을 다시 적용하지 않습니다.</p>
    </section>}
    {!tenant && forecast && <section className="space-y-5 my-6" aria-label="연차별 비용 전망">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-lg">연차별 운영 비용 전망</h3>
          <button type="button" aria-pressed={allForecastViews} onClick={()=>setAllForecastViews(v=>!v)}
            className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50">
            {allForecastViews?'선택한 항목·단위만 보기':'4종 전체 동시 보기'}
          </button>
        </div>
        <p className="text-sm text-slate-600 mt-2">가동 시점(Y년)부터 12개월 단위로 합산한 입력 금액 및 승인 모델 추정액입니다. 선택한 분석 기간 내에서만 표시하며, 가동 전 비용은 Y-1로 분리합니다. 미입력·제외 칸은 합계에서 제외됩니다. 별도 시계열 예측 결과와는 구분됩니다.</p>
      </div>
      {(allForecastViews ? forecasts.flatMap((f,i)=>[{f,i,unit:'won' as const},{f,i,unit:'eok' as const}])
        : [{f:forecast,i:grouped?1:0,unit:eok?'eok' as const:'won' as const}]).map(({f,i,unit})=>f &&
          <div className="space-y-5" key={i+unit}>
            <ForecastBarChartCard badgeText={`${i?'12개 통합 항목':'25개 비용 항목'} · ${unit==='eok'?'억 단위':'원 단위'}`} title="연차별 비용 전망 · 누적 막대그래프"
              unitMode={unit} {...f} adaptiveAxis/>
            <ForecastTableCard badgeText={`${i?'12개 통합 항목':'25개 비용 항목'} · ${unit==='eok'?'억 단위':'원 단위'}`} title="연차별 운영 비용 전망표"
              unitMode={unit} {...f}/>
          </div>
        )}
    </section>}
    {!tenant && <>
      <div className="flex flex-wrap gap-3 items-center justify-between mt-6">
        <h3 className="font-semibold">기간별 비용 추이</h3>
        {view.monthly && <Choices label="기간 구분" options={['월별','연차별']} value={annual?'연차별':'월별'} choose={v=>setAnnual(v==='연차별')}/>}
      </div>
      {view.monthly && annual && <p className="text-sm text-slate-600 mt-2">{view.anchor}부터 12개월 단위로 묶고, 자료가 있는 달만 합산합니다.</p>}
      <div className="flex gap-5 my-3 text-sm"><span className="text-blue-700">■ 입력 금액</span><span className="text-teal-700">■ 승인 추정액</span></div>
      <div className="max-h-96 overflow-auto" aria-label="기간별 합계" role="region">
        {view.trend.map(p => <div key={p.label} className="grid sm:grid-cols-[9rem_1fr_11rem] items-center gap-2 py-2 text-sm">
          <span title={p.months.join(', ')}>{p.label}</span>
          <div className="flex rounded overflow-hidden h-4 bg-slate-100">
            <div className="bg-blue-600" style={{width:100*p.actual/max+'%'}} title={money(p.actual,false)}/>
            <div className="bg-teal-500" style={{width:100*p.estimate/max+'%'}} title={money(p.estimate,false)}/>
          </div>
          <strong className="sm:text-right">{p.count ? fmt(p.total) : '집계 없음'}</strong>
        </div>)}
      </div>
    </>}
    {!tenant && <div className="space-y-5 mt-6">
      <p className="text-xs text-slate-600">아래 차트는 입력 금액과 승인 추정액을 합산하며, 미입력·미승인 금액은 제외합니다.</p>
      <DepreciationRatioPieChartCard rows25={pieRows} periods={piePeriods} unitMode={eok?'eok':'won'} includeGpuDepreciation={includeGPU}/>
      <MonthlyModelElectricity costs={costs} eok={eok}/>
    </div>}
    {!tenant && <AdvancedCostAnalytics costs={costs} start={start} includeGPU={includeGPU} eok={eok}/>}
    <div className="flex flex-wrap items-center justify-between gap-3 mt-7">
      <h3 className="font-semibold">항목별 비용 순위</h3>
      <Choices label="금액 구간" options={['전체','10억 초과','10억 이하','분리 보기']} value={band} choose={setBand}/>
    </div>
    <p className="text-xs text-slate-600 my-3">전체 기간 합계가 양수인 항목을 표시합니다. 분리 보기에서는 구간별 최대 금액을 기준으로 막대 길이를 조정합니다.</p>
    <div className={band==='분리 보기'?'grid lg:grid-cols-2 gap-4':''}>
      {band==='전체' && <RankingChart title="전체" rows={view.ranked} eok={eok}/>}
      {(band==='10억 초과'||band==='분리 보기') && <RankingChart title="10억 초과" rows={view.high} eok={eok}/>}
      {(band==='10억 이하'||band==='분리 보기') && <RankingChart title="10억 이하" rows={view.low} eok={eok}/>}
    </div>
    <div className="overflow-auto max-h-[32rem] mt-6">
      <table className="w-full text-sm whitespace-nowrap text-right tabular-nums">
        <caption className="text-left font-semibold py-3">비용 항목별 상세 내역 · {eok?'억 원':'원'}</caption>
        <thead className="sticky top-0 z-10 bg-slate-100"><tr><th className="p-3 text-left sticky left-0 bg-slate-100">항목</th>
          <th className="p-3">합계</th>
          {!tenant && view.trend.map(p => <th className="p-3" key={p.label}>{p.label}</th>)}</tr></thead>
        <tbody>{view.rows.map(row => <tr className="border-b hover:bg-slate-50" key={row.name}>
          <th className="p-3 text-left font-medium sticky left-0 bg-white">{row.name}</th>
          <td className="p-3 font-medium">{row.excluded?'제외':row.hasData?fmt(row.total):'—'}</td>
          {!tenant && row.cells.map((c,i) => <td key={view.trend[i].label} className="p-3">
            {row.excluded?'제외':<CellAmount cell={c} eok={eok}/>}
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}
