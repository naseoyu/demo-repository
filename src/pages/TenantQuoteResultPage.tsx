import React from 'react';
import { ArrowLeft, Calculator, Server } from 'lucide-react';
import type { QuoteResult } from '../services/clientAnalysis';
import { TENANT_UI_PREVIEW } from '../services/mockTenant';

const won = (value: number) => `${Math.round(value).toLocaleString('ko-KR')}원`;

export function TenantQuoteResultPage({ data, warning, onEdit }: {
  data: QuoteResult | null; warning?: string; onEdit: () => void;
}) {
  if (!data) return <div className="w-full min-h-full bg-slate-50 p-6 lg:p-10">
    <h1 className="text-2xl font-bold text-[#172033]">비용 분석 결과</h1>
    <div className="card-enterprise mt-6 p-8 text-center">
      <Calculator className="mx-auto mb-3 w-8 h-8 text-slate-400" />
      <p className="font-semibold">아직 계산된 이용 요금이 없습니다.</p>
      <button onClick={onEdit} className="mt-4 px-5 py-3 bg-blue-600 text-white rounded-xl text-sm">이용 조건 입력</button>
    </div>
  </div>;
  const q = data.result.usageQuote;
  const s = data.aidcSpecs;
  const markupRatio = q.totalFee > 0 ? Math.max(0, Math.min(100, q.markup / q.totalFee * 100)) : 0;
  return <div className="w-full min-h-full bg-slate-50 py-10 px-6 lg:px-10">
    <div className="max-w-[1100px] mx-auto space-y-6">
      <button onClick={onEdit} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"><ArrowLeft className="w-4 h-4"/> 이용 조건 수정</button>
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#172033]">비용 분석 결과</h1>
        <p className="text-sm text-slate-600 mt-2">선택한 데이터센터와 GPU 이용 조건에 따른 예상 요금입니다.</p>
      </div>
      {TENANT_UI_PREVIEW && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>UI 미리보기 (Mock)</strong> · 예시 견적 · 실제 BE 계산 결과가 아닙니다. 공급자 가산율은 미리보기용 설정값이며 실제 요금이 아닙니다.</p>}
      {warning && <p role="alert" className="text-sm text-amber-800">{warning}</p>}
      <section className="grid gap-4 sm:grid-cols-2" aria-label="예상 이용 요금">
        <div className="rounded-xl bg-blue-600 text-white p-6"><p className="text-sm text-blue-100">전체 이용 기간 예상 요금</p><p className="text-2xl lg:text-3xl break-words font-bold mt-3 tabular-nums">{won(q.totalFee)}</p><p className="text-xs text-blue-100 mt-2">{s.usageDuration} 기준</p></div>
        <div className="card-enterprise p-6"><p className="text-sm text-slate-600">월평균 예상 요금</p><p className="text-2xl lg:text-3xl break-words font-bold text-[#172033] mt-3 tabular-nums">{won(q.averageMonthlyFee)}</p><p className="text-xs text-slate-500 mt-2">전체 이용 기간 기준의 평균 (월별 청구액 아님)</p></div>
      </section>
      <section className="card-enterprise p-6">
        <h2 className="font-bold flex items-center gap-2"><Server className="w-5 h-5 text-blue-600"/> 선택한 이용 조건</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 text-sm">
          {[
            ['데이터센터', q.dataCenterName || `${s.dataCenterId}센터`],
            ['가동 시작일', s.commencementDate], ['사용 기간', s.usageDuration],
            ['GPU 시스템', s.gpuSystemType], ['GPU 시스템 수량', s.gpuCount],
            ['스토리지 등급', s.storageCapacity], ['전용 회선', s.diaBandwidth],
            ['요청 IT 전력', q.requestedItKw == null ? '미제공' : `${q.requestedItKw.toLocaleString('ko-KR')} kW`],
            ['센터 IT 배분 비중', q.allocatedShare == null ? '미제공' : `${(q.allocatedShare * 100).toFixed(3)}%`],
          ].map(([label,value]) => <div key={label} className="border-b border-slate-100 pb-3"><dt className="text-xs text-slate-500">{label}</dt><dd className="font-semibold mt-1 break-words">{value}</dd></div>)}
        </dl>
      </section>
      <section className="card-enterprise p-6">
        <h2 className="font-bold">예상 요금 구성</h2>
        <p className="text-xs text-slate-500 mt-1">{TENANT_UI_PREVIEW ? '공급자가 설정한 예시 원가 가산액이 예상 요금에 반영됩니다.' : '현재 연동된 기존 견적 정책의 원가 가산액이 반영됩니다.'}</p>
        <div className="mt-5 flex w-full h-4 rounded-full overflow-hidden bg-slate-100" role="img" aria-label={`원가 ${won(q.baseCost)}, 공급자 가산액 ${won(q.markup)}`}>
          <div className="bg-blue-600" style={{width:`${100-markupRatio}%`}}/><div className="bg-slate-400" style={{width:`${markupRatio}%`}}/>
        </div>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-slate-600"><span className="inline-block w-2 h-2 rounded-full bg-blue-600 mr-2"/>예상 원가</dt><dd className="font-semibold tabular-nums">{won(q.baseCost)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-slate-600"><span className="inline-block w-2 h-2 rounded-full bg-slate-400 mr-2"/>공급자 가산액{TENANT_UI_PREVIEW ? ' (예시)' : ''}</dt><dd className="font-semibold tabular-nums">{won(q.markup)}</dd></div>
          <div className="flex justify-between gap-3 border-t border-slate-200 pt-3"><dt className="font-bold">예상 총 이용 요금</dt><dd className="font-bold text-blue-700 tabular-nums">{won(q.totalFee)}</dd></div>
        </dl>
      </section>
      <button onClick={onEdit} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">이용 조건 수정 및 다시 계산</button>
    </div>
  </div>;
}
