import React, { useMemo, useState } from 'react';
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


type Row = { item: number; name: string; total: number; color: string };
const pct = (n: number, total: number) => total > 0 ? (100*n/total).toFixed(1)+'%' : '—';
const moneyShort = (n: number, eok: boolean) => eok ? (n/1e8).toLocaleString('ko-KR',{maximumFractionDigits:3})+'억' : Math.round(n).toLocaleString('ko-KR')+'원';
const Section = ({title, description, children}: {title:string;description:string;children:React.ReactNode}) =>
  <section aria-label={title} className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 min-w-0">
    <h4 className="font-bold text-lg text-slate-900">{title}</h4>
    <p className="text-sm text-slate-600 mt-1 mb-5">{description}</p>{children}
  </section>;

// Divide the rectangle by cumulative weight, alternating directions. Area reflects amount exactly.
function TreeTiles({rows,x,y,w,h,total,grand}: {rows:Row[];x:number;y:number;w:number;h:number;total:number;grand:number}): React.ReactNode {
  if (!rows.length || total<=0) return null;
  if (rows.length===1) {
    const r=rows[0], show=w>90&&h>32;
    return <g key={r.item}><title>{r.name}: {money(r.total,false)}</title>
      <rect x={x} y={y} width={Math.max(0,w)} height={Math.max(0,h)} fill={r.color} stroke="white" strokeWidth={2}/>
      {show&&<text x={x+w/2} y={y+h/2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(14,w/4,h/3)} fill="white" fontWeight="bold">{r.item}. {pct(r.total,grand)}</text>}
    </g>;
  }
  let k=1, a=rows[0].total;
  while(k<rows.length-1 && a+rows[k].total/2<total/2){a+=rows[k++].total;}
  const f=a/total;
  if(w>=h) return <><TreeTiles rows={rows.slice(0,k)} x={x} y={y} w={w*f} h={h} total={a} grand={grand}/><TreeTiles rows={rows.slice(k)} x={x+w*f} y={y} w={w*(1-f)} h={h} total={total-a} grand={grand}/></>;
  return <><TreeTiles rows={rows.slice(0,k)} x={x} y={y} w={w} h={h*f} total={a} grand={grand}/><TreeTiles rows={rows.slice(k)} x={x} y={y+h*f} w={w} h={h*(1-f)} total={total-a} grand={grand}/></>;
}

export function AdvancedCostAnalytics({ costs, start, includeGPU, eok }: {costs:Costs;start:string;includeGPU:boolean;eok:boolean}) {
  const view=useMemo(()=>breakdown(costs,start,false,false,includeGPU),[costs,start,includeGPU]);
  const rows=useMemo(()=>view.rows.map((r,i)=>({ ...r,item:costs.items[i].item_number,color:FORECAST_25_ITEMS_META.find(m=>m.itemNumber===costs.items[i].item_number)?.color||'#64748b' })).filter(r=>!r.excluded),[view,costs]);
  const positive=rows.filter(r=>r.total>0).sort((a,b)=>b.total-a.total);
  const total=positive.reduce((s,r)=>s+r.total,0);
  const max=Math.max(1,...positive.map(r=>r.total));
  const [gpu,setGpu]=useState(100);
  const [pue,setPue]=useState(100);
  const [load,setLoad]=useState(100);
  const peakDuration=positive.findIndex((_,i)=>positive.slice(0,i+1).reduce((s,r)=>s+r.total,0)>=total*.8)+1;
  const variableIds=new Set([1,3,4,5]);
  const variable=rows.filter(r=>variableIds.has(r.item)).reduce((s,r)=>s+r.total,0);
  const fixed=rows.filter(r=>!variableIds.has(r.item)).reduce((s,r)=>s+r.total,0);
  const power=rows.find(r=>r.item===1);
  const dep=rows.find(r=>r.item===6);
  const energy=power?.total??0, depreciation=dep?.total??0;
  const knownPower=power?.hasData??false,knownDep=!includeGPU||(dep?.hasData??false);
  const scenarioReady=knownPower&&knownDep&&total>0;
  const other=view.total-energy-depreciation;
  const computed=other+energy*gpu/100*pue/100*load/100+depreciation*gpu/100;
  const scenarios=[{name:'현재 분석',value:view.total},{name:'GPU 시스템 수량',value:other+(energy+depreciation)*gpu/100},
    {name:'PUE 변화',value:other+depreciation+energy*pue/100},{name:'IT 부하율 변화',value:other+depreciation+energy*load/100},{name:'복합 변화',value:computed}];
  const scenarioMax=Math.max(1,...scenarios.map(s=>s.value));
  const fmt=(v:number)=>money(v,eok);
  const heatMax=Math.max(1,...rows.flatMap(r=>r.cells.map(c=>c.total)));
  const known=rows.reduce((acc,r)=>acc+r.cells.reduce((n,c)=>n+c.count,0),0);
  const possible=rows.length*view.trend.length;
  const missing=Math.max(0,possible-known);
  if (!known) return null;
  return <section className="space-y-5 my-7" aria-label="비용 심층 분석">
    <div><h3 className="text-xl font-bold text-slate-900">비용 심층 분석</h3>
      <p className="text-sm text-slate-600 mt-1">확정된 25개 원가 항목 기준 · {includeGPU?'GPU 감가상각 포함':'GPU 감가상각 제외'} · 미입력·제외값은 합산하지 않음</p></div>
    <Section title="파레토 차트" description="비용이 큰 항목부터 정렬한 막대(금액)와 누적 비중(%)입니다.">
      {total>0?<><div className="flex flex-wrap gap-4 text-sm mb-4"><span className="font-semibold text-blue-800">상위 {peakDuration}개 항목이 전체의 80% 이상</span><span className="text-slate-600">금액 막대 / 누적 비중 선</span></div>
      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-[minmax(170px,1fr)_2.5fr_100px] gap-3 text-xs text-slate-500 mb-2"><span>비용 항목</span><span>금액 (최대 항목 = 100%)</span><span className="text-right">누적 비중</span></div>
          <div className="relative">
            {positive.map((r,i)=>{const cum=100*positive.slice(0,i+1).reduce((s,x)=>s+x.total,0)/total;
              return <div key={r.item} className="grid grid-cols-[minmax(170px,1fr)_2.5fr_100px] gap-3 items-center h-14 py-1 text-sm">
              <span className="break-words">{r.item}. {r.name}</span><div className="relative h-7 bg-slate-100 rounded-md overflow-hidden" title={fmt(r.total)}><div className="bg-blue-600 h-full rounded-md" style={{width:100*r.total/max+'%'}}/><span className="absolute inset-0 flex items-center justify-end px-2 text-xs font-semibold text-slate-900 drop-shadow-[0_0_2px_white]">{moneyShort(r.total,eok)}</span></div>
              <div className="flex items-center justify-end"><strong className="text-xs tabular-nums">{cum.toFixed(1)}%</strong></div></div>})}
          <svg className="absolute top-0 right-[43px] pointer-events-none" width="54" height={positive.length*56} aria-hidden="true"><polyline fill="none" stroke="#f97316" strokeWidth={2.5} points={positive.map((_,i)=>`${positive.slice(0,i+1).reduce((n,r)=>n+r.total,0)/total*49+2},${i*56+28}`).join(" ")}/>{positive.map((_,i)=><circle key={i} cx={positive.slice(0,i+1).reduce((n,r)=>n+r.total,0)/total*49+2} cy={i*56+28} r={3} fill="#f97316"/>)}</svg>
          </div>
        </div>
      </div></>:<p>양수 비용이 없습니다.</p>}
    </Section>
    <Section title="비용 구성 트리맵" description="사각형 면적은 전체 기간 양수 비용에 비례합니다. 아래 범례에서 작은 항목도 확인할 수 있습니다.">
      {total>0?<><svg viewBox="0 0 900 300" className="w-full rounded-md" role="img" aria-label="비용 항목별 면적 트리맵">
        <TreeTiles rows={positive} x={0} y={0} w={900} h={300} total={total} grand={total}/>
      </svg><div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2 mt-4 text-xs">{rows.map(r=><div key={r.item} className="flex items-center gap-2 border-b border-slate-100 py-1"><span className="size-3 rounded-sm shrink-0" style={{background:r.color}}/><span className="flex-1">{r.item}. {r.name}</span><span className="font-semibold whitespace-nowrap">{r.hasData?pct(r.total,total):'미집계'}</span></div>)}</div></>:<p>양수 비용이 없습니다.</p>}
    </Section>
    <Section title="월별 비용 히트맵" description="각 월의 비용을 색으로 표현합니다. 회색은 미집계, 흰색은 확정 0원입니다. 셀에 마우스를 올리면 금액이 표시됩니다.">
      {view.monthly?<div className="overflow-auto max-h-[620px]"><table className="border-separate border-spacing-1 text-xs w-full">
      <thead className="sticky top-0 bg-white z-10"><tr><th className="sticky left-0 bg-white text-left min-w-[180px]">항목</th>{view.trend.map(t=><th key={t.label} className="min-w-14 px-1 py-2 whitespace-nowrap">{t.label}</th>)}</tr></thead>
      <tbody>{rows.map(r=><tr key={r.item}><th className="sticky left-0 bg-white font-medium text-left py-1">{r.item}. {r.name}</th>{r.cells.map((c,i)=><td key={i} className="h-8 rounded border border-slate-100 text-center tabular-nums px-1" title={view.trend[i].label+' · '+r.name+' · '+(c.count?fmt(c.total):'미집계')} style={{background:!c.count?'#e2e8f0':c.total===0?'#fff':`rgba(29,78,216,${.1+.9*Math.sqrt(c.total/heatMax)})`,color:c.total/heatMax>.3?'white':'#172033'}}>{c.count?moneyShort(c.total,eok):'—'}</td>)}</tr>)}</tbody></table></div>:<p>월 단위 확정 자료가 없어 히트맵을 제공하지 않습니다.</p>}
      <div className="flex items-center gap-2 text-xs text-slate-600 mt-3"><span>낮음</span><div className="w-36 h-3 rounded" style={{background:'linear-gradient(90deg,#eff6ff,#1d4ed8)'}}/><span>높음 · {fmt(heatMax)}</span></div>
    </Section>
    <Section title="실제 입력액·승인 추정액 비교" description="입력액은 사용자가 제공한 데이터이며 실측·결산으로 확인된 금액이라는 뜻은 아닙니다.">
      <div className="grid sm:grid-cols-3 gap-3 mb-4 text-sm"><div className="bg-blue-50 p-4 rounded-lg"><p>입력 금액</p><strong className="text-lg">{fmt(view.actual)}</strong><p>{pct(view.actual,view.total)}</p></div><div className="bg-teal-50 p-4 rounded-lg"><p>승인 추정액</p><strong className="text-lg">{fmt(view.estimate)}</strong><p>{pct(view.estimate,view.total)}</p></div><div className="bg-slate-50 p-4 rounded-lg"><p>자료 포함률</p><strong className="text-lg">{pct(known,possible)}</strong><p>{known}/{possible}칸 · 미집계 {missing}칸</p></div></div>
      <div className="flex h-8 rounded-md overflow-hidden bg-slate-100"><div className="bg-blue-600" title={fmt(view.actual)} style={{width:view.total>0?100*view.actual/view.total+'%':'0%'}}/><div className="bg-teal-500" title={fmt(view.estimate)} style={{width:view.total>0?100*view.estimate/view.total+'%':'0%'}}/></div>
      <div className="flex gap-5 mt-3 text-sm"><span className="text-blue-700">● 입력액</span><span className="text-teal-700">● 승인 추정액</span></div>
    </Section>
    <Section title="고정비·변동비 비교" description="단기 비용 구조를 위한 분류 가정입니다. 전력·발전기 연료·식수·냉각용수는 변동/활동비, 나머지는 계약·예산 기반 고정성 비용으로 분류합니다. 전력 기본료 등 혼합비는 별도 분리하지 않습니다.">
      <div className="grid sm:grid-cols-2 gap-4"><div className="bg-indigo-50 p-4 rounded-lg"><p className="text-sm">고정성 비용</p><strong className="text-xl">{fmt(fixed)}</strong><p>{pct(fixed,view.total)}</p></div><div className="bg-amber-50 p-4 rounded-lg"><p className="text-sm">변동·활동성 비용</p><strong className="text-xl">{fmt(variable)}</strong><p>{pct(variable,view.total)}</p></div></div>
      <div className="flex h-10 bg-slate-100 rounded-md overflow-hidden mt-4">{view.total>0&&<><div className="bg-indigo-600" style={{width:100*fixed/view.total+'%'}}/><div className="bg-amber-500" style={{width:100*variable/view.total+'%'}}/></>}</div>
    </Section>
    <Section title="시나리오 비교 그래프" description="현재 확인된 금액에 대한 단순 비례 민감도입니다. GPU 시스템 수량은 전력료·GPU 감가상각비, PUE·IT 부하는 전력료에만 비례 적용합니다. 계약전력·설비 용량·요금제 및 기타 원가 재계산은 하지 않으며 확정 비용 또는 절감액이 아닙니다.">
      {scenarioReady?<><div className="grid sm:grid-cols-3 gap-4 mb-5">{([{name:'GPU 시스템 수량',value:gpu,set:setGpu},{name:'PUE',value:pue,set:setPue},{name:'IT 부하율',value:load,set:setLoad}]).map(s=><label key={s.name} className="border border-slate-200 rounded-lg p-3"><span className="text-sm font-medium">{s.name} · 기준 대비 {s.value}%</span><input type="range" min={80} max={120} step={5} value={s.value} onChange={e=>s.set(Number(e.target.value))} className="block w-full mt-3 accent-blue-700" aria-label={s.name}/></label>)}</div>
        <div className="space-y-4">{scenarios.map((s,i)=><div key={s.name}><div className="flex justify-between gap-2 text-sm"><span>{s.name}</span><strong>{fmt(s.value)} · {view.total>0?((s.value/view.total-1)*100).toFixed(1)+'%':'—'}</strong></div><div className="h-7 mt-1 bg-slate-100 rounded overflow-hidden"><div className={'h-full rounded '+(i===0?'bg-slate-500':i===4?'bg-teal-600':'bg-blue-600')} style={{width:100*s.value/scenarioMax+'%'}}/></div></div>)}</div><p className="text-xs text-slate-500 mt-3">실제 입력/추정 기초비용 중 포함된 액수만 사용합니다. 물리적 허용 범위와 냉각 방식별 비용은 별도 재분석이 필요합니다.</p></>:<p>전력료 및 GPU 감가상각비 자료가 없어서 비교하지 않습니다.</p>}
    </Section>
  </section>;
}
