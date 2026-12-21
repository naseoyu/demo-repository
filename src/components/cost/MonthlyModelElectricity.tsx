import React from 'react';
import { amount, money, type Costs } from '../../utils/analysisCosts';

export function MonthlyModelElectricity({costs,eok}:{costs:Costs;eok:boolean}) {
  const item = costs.items.find(i=>i.item_number===1);
  const keys = costs.periods.map(p=>p.period);
  const monthly = keys.length > 0 && keys.every(k=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k));
  const lookup = new Map(item?.cells.map(c=>[c.period,c]));
  const points = keys.map(key=>{
    const cell = lookup.get(key);
    return {key, ...amount(cell?[cell]:[])};
  });
  const known = points.filter(p=>p.count);
  const max = Math.max(1,...known.map(p=>p.total));
  const x=(i:number)=>85+ (points.length===1?330: i*660/(points.length-1));
  const y=(v:number)=>228-v/max*186;
  const adjacent=(a:string,b:string)=>Number(b.slice(0,4))*12+Number(b.slice(5,7))-Number(a.slice(0,4))*12-Number(a.slice(5,7))===1;
  return <section className="card-enterprise bg-white p-5" aria-label="월별 전력료 추이">
    <h3 className="font-bold text-base">월별 전력료 추이</h3>
    <p className="text-xs text-slate-600 mt-2">백엔드의 1번 전력료 항목 기준. 미입력 또는 미승인 월은 연결하지 않습니다.</p>
    {!monthly||!known.length ? <p className="p-6 text-sm text-slate-500">월별 승인 금액이 없습니다. 월별 분석을 다시 실행하면 그래프가 표시됩니다.</p> : <>
      <div className="flex flex-wrap gap-5 text-sm my-4"><span>합계 <strong>{money(known.reduce((n,p)=>n+p.total,0),eok)}</strong></span><span>평균 <strong>{money(known.reduce((n,p)=>n+p.total,0)/known.length,eok)}</strong></span><span className="text-blue-700">● 입력</span><span className="text-teal-700">● 승인 추정</span></div>
      <div className="overflow-x-auto"><svg viewBox="0 0 770 265" className="w-full min-w-[580px]" role="img" aria-label="월별 전력료 꺾은선 그래프">
        {[0,.25,.5,.75,1].map(t=><g key={t}><line x1="85" x2="745" y1={y(max*t)} y2={y(max*t)} stroke="#e2e8f0"/><text x="79" y={y(max*t)+4} fontSize="10" textAnchor="end" fill="#475569">{eok?(max*t/1e8).toLocaleString('ko-KR',{maximumFractionDigits:3})+'억':Math.round(max*t).toLocaleString('ko-KR')}</text></g>)}
        {points.map((p,i)=>{const prev=points[i-1];return p.count>0&&prev?.count>0&&adjacent(prev.key,p.key)?<line key={p.key} x1={x(i-1)} y1={y(prev.total)} x2={x(i)} y2={y(p.total)} stroke="#2563eb" strokeWidth="2"/>:null})}
        {points.map((p,i)=><g key={p.key}>{p.count>0&&<circle cx={x(i)} cy={y(p.total)} r="3.6" fill={p.estimate>0?'#0d9488':'#2563eb'}><title>{p.key}: {money(p.total,eok)} ({p.estimate>0?'승인 추정':'입력'})</title></circle>}{(i%Math.max(1,Math.ceil(points.length/9))===0||i===points.length-1)&&<text x={x(i)} y="249" fontSize="10" textAnchor="middle" fill="#475569">{p.key}</text>}</g>)}
      </svg></div>
    </>}
  </section>;
}
