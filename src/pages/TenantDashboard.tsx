import { AnalysisCosts } from '../components/cost/AnalysisCosts';
import React, { useEffect, useRef, useState } from 'react';
import { formatWon, listQuotes, loadQuote, type QuoteHistory, type QuoteResult } from '../services/clientAnalysis';

type Props = {
  uid: string | null;
  estimate: { value: QuoteResult; notice: string } | null;
  onSelect: (value: QuoteResult) => void;
  onEdit: () => void;
};

export function TenantDashboard({ uid, estimate, onSelect, onEdit }: Props) {
  const [history, setHistory] = useState<QuoteHistory[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    listQuotes(uid, controller.signal).then(rows => {
      if (!controller.signal.aborted) setHistory(rows);
    }).catch(() => {
      if (!controller.signal.aborted) setError('견적 목록을 불러오지 못했습니다.');
    });
    return () => { controller.abort(); pending.current?.abort(); };
  }, [uid]);

  async function select(id: string) {
    if (!uid) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setError('');
    try {
      const value = await loadQuote(uid, id, controller.signal);
      if (!controller.signal.aborted) onSelect(value);
    } catch {
      if (!controller.signal.aborted) setError('저장된 견적을 열지 못했습니다.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  const q = estimate?.value.result.usageQuote;
  const specs = estimate?.value.aidcSpecs;
  const percentage = (n?: number) => n == null ? '—' : (100 * n).toLocaleString('ko-KR', {maximumFractionDigits: 3}) + '%';
  const currency = (n: number) => formatWon(n);
  return <section className="mx-auto max-w-6xl px-5 py-8 lg:p-10 space-y-6">
    <header className="flex flex-wrap justify-between gap-4 items-center">
      <div><p className="text-sm text-blue-700 font-semibold">이용자 · 비용 분석 결과</p>
        <h1 className="mt-1 text-2xl font-bold">GPU·데이터센터 이용 요금</h1></div>
      <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg px-5 py-3" onClick={onEdit}>새 견적 계산</button>
    </header>
    {q && specs ? <>
      <section className="bg-[#152947] text-white rounded-2xl p-6 sm:p-8">
        <p className="text-sm text-blue-100">{q.dataCenterName || '이용 요금'} · {specs.commencementDate}부터 {q.usageMonths}개월</p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>예상 총액<strong className="block mt-2 text-3xl tabular-nums">{currency(q.totalFee)}</strong></div>
          <div>월평균 이용 요금<strong className="block mt-2 text-2xl text-blue-100 tabular-nums">{currency(q.averageMonthlyFee)}</strong></div>
        </div>
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-bold text-lg">요금 구성</h2>
          <div className="flex h-3 rounded-full overflow-hidden my-6 bg-slate-100" aria-hidden="true">
            {q.totalFee > 0 && <><div className="bg-blue-600" style={{flex:q.baseCost}}/><div className="bg-teal-500" style={{flex:q.markup}}/></>}
          </div>
          <dl className="space-y-4 tabular-nums">
            <div className="flex justify-between gap-2"><dt className="text-blue-700">기준 원가</dt><dd>{currency(q.baseCost)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-teal-700">마진 금액</dt><dd>{currency(q.markup)}</dd></div>
          </dl>
          <p className="mt-5 border-t pt-4 text-sm text-slate-600">전체 기간의 원가에 {q.marginRate}%를 가산한 견적입니다. 월평균은 기간 총액을 {q.usageMonths}개월로 나눈 값으로, 실제 월별 청구액과 다를 수 있습니다.</p>
        </section>
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-bold text-lg">견적 조건</h2>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            {[
              ['GPU System', specs.gpuSystemType + ' × ' + specs.gpuCount],
              ['시스템 단위', q.systemUnit], ['스토리지', specs.storageCapacity], ['전용 회선', specs.diaBandwidth],
              ['요청 IT 전력', q.requestedItKw == null ? '—' : q.requestedItKw.toLocaleString('ko-KR') + ' kW'],
              ['센터 배분 비중', percentage(q.allocatedShare)],
              ['적용 환율', q.fxKrwPerUsd?.toLocaleString('ko-KR') + '원/USD'], ['가동률', percentage(q.utilization)],
            ].map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2"><dt className="text-slate-500 shrink-0">{label}</dt><dd className="text-right font-medium">{value}</dd></div>)}
          </dl>
        </section>
      </div>
      {/* 견적 API는 기간 합계만 제공한다. 월별 가상 값은 생성하지 않는다. */}
      {q.costItems?.length === 25 && <AnalysisCosts tenant key={JSON.stringify(specs)} start={specs.commencementDate} costs={{
        periods: [{period:'사용 기간', actual:q.baseCost, approved_estimate:0, total:q.baseCost, included_items:25}],
        items: q.costItems.map((item,i) => ({item_number:i+1, label:item.label,
          cells:[{period:'사용 기간',value:item.amount,origin:'actual'}]})),
      }}/>}
      <p role="status" className="text-sm text-slate-600">{estimate.notice}</p>
    </> : <p className="rounded-xl bg-white p-6">새 견적을 계산하거나 저장된 결과를 선택하세요.</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {uid && history.length > 0 && <section className="bg-white rounded-xl border border-slate-200 p-6">
      <h2 className="font-bold mb-3">최근 견적 이력</h2>
      {history.map(row => <button key={row.historyId} disabled={loading} onClick={() => select(row.historyId)}
        className="flex w-full flex-wrap justify-between gap-3 py-3 text-left border-t text-sm hover:text-blue-700">
        <span>{row.title}</span><span>{new Date(row.createdAt).toLocaleDateString('ko-KR')} · 결과 보기</span>
      </button>)}
    </section>}
  </section>;
}
