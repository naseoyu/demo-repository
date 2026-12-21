import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
} from 'lucide-react';
import {
  Be1Estimate,
  Be1Preview,
  formatWon,
} from '../../services/clientAnalysis';

const STATUS_TEXT: Record<Be1Estimate['calculation_status'], string> = {
  estimated: '추정 가능',
  partially_estimated: '일부 기간 추정',
  unavailable: '추정 불가',
  not_applicable: '해당 없음',
  policy_excluded: '조건부 항목(추정 미제공)',
};

const PERIOD_NAMES: Record<string, string> = {
  yMinus1: 'Y-1년차',
  y0: 'Y년',
  yPlus1: 'Y+1년',
  yPlus2: 'Y+2년',
  yPlus3: 'Y+3년',
  yPlus4: 'Y+4년',
};

interface EstimateReviewSectionProps {
  preview: Be1Preview;
  selectable: Be1Estimate[];
  others: Be1Estimate[];
  blocking: string[];
  selections: Record<string, boolean>;
  expanded: Record<string, boolean>;
  confirmed: boolean;
  locked: boolean;
  selectedTotal: number;
  onToggleSelection: (estimateId: string, checked: boolean) => void;
  onToggleExpanded: (estimateId: string) => void;
  onChangeConfirmed: (checked: boolean) => void;
}

export const EstimateReviewSection: React.FC<EstimateReviewSectionProps> = ({
  preview,
  selectable,
  others,
  blocking,
  selections,
  expanded,
  confirmed,
  locked,
  selectedTotal,
  onToggleSelection,
  onToggleExpanded,
  onChangeConfirmed,
}) => {
  return (
    <>
      {/* 1. 데이터 확인 */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[#172033]">{preview.simulation ? "1. 가상 센터 모델 계산 확인" : "1. 추출된 데이터 확인"}</h3>
          {blocking.length === 0 ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>완료</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 shrink-0">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>보완 필요</span>
            </span>
          )}
        </div>
        {preview.simulation && <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-800">서류 없이 계산된 가상 비용입니다. 실제 결산값은 없으며 25개 추정 항목이 기본 선택됩니다.</p>}
        <div className="grid sm:grid-cols-2 gap-2">
          {preview.files.map((f) => (
            <div key={f.name} className="p-3 rounded-[10px] border border-slate-200 bg-slate-50 text-[11px] text-slate-600">
              <div className="flex items-center gap-1.5 font-semibold text-[#172033]">
                <FileText className="w-3.5 h-3.5" />
                {f.name}
              </div>
              <div>
                {f.kind.toUpperCase()} · 표 {f.tables_found}개 · 비용 항목 {f.items_found.length}개 · 기간 {f.periods_found.length}개
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(preview.missing_summary).map(([k, v]) => (
            <span key={k} className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] text-slate-600">
              {k} {v}칸
            </span>
          ))}
        </div>
        {preview.warnings.length > 0 && (
          <ul className="text-[11px] text-amber-700 list-disc pl-5">
            {preview.warnings.slice(0, 6).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        )}
        {blocking.length > 0 && (
          <div className="p-3 rounded-[10px] border border-red-200 bg-red-50 text-[11px] text-red-700">
            <b>분석을 시작할 수 없습니다.</b>
            <ul className="list-disc pl-5">
              {blocking.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {preview.gpu_depreciation && <section className="space-y-2 rounded-[10px] border border-slate-200 p-4">
        <h3 className="text-xs font-bold text-[#172033]">GPU 관련 설비 감가상각 전망 (모델 추정)</h3>
        <p className="text-xs text-slate-600">감가상각 {preview.gpu_depreciation.years}년 · 분석 {preview.gpu_depreciation.analysis_months}개월</p>
        <dl className="grid grid-cols-2 gap-3 text-xs">
          {([
            ['초기 투자비', formatWon(preview.gpu_depreciation.capex_krw)],
            ['월 감가상각비', formatWon(preview.gpu_depreciation.monthly_krw)],
            ['누적 감가상각비', formatWon(preview.gpu_depreciation.accumulated_krw)],
            ['미상각 장부가액', formatWon(preview.gpu_depreciation.remaining_book_value_krw)],
            ['잔여 감가상각 기간', preview.gpu_depreciation.remaining_months + '개월'],
          ]).map(([name, value]) => <div key={name}><dt className="text-slate-500">{name}</dt><dd className="font-semibold text-[#172033]">{value}</dd></div>)}
        </dl>
        <p className="text-[11px] text-slate-500">GPU·스토리지·AI 네트워크 기준 추정치. 부채나 추가 청구액이 아니며 총비용에 중복 합산하지 않습니다.</p>
      </section>}
      {/* 2. 누락값 선택 */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[#172033]">2. 추정값 적용 여부</h3>
          {confirmed && blocking.length === 0 ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>완료</span>
            </span>
          ) : (
            <span className="text-xs font-medium text-slate-400 shrink-0">선택 대기</span>
          )}
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          {!preview.simulation && preview.files.some(file => file.kind === 'xlsx')
            ? '단가·비율을 월 금액으로 환산한 값과 공란의 추천값은 선택해야 합계에 포함됩니다. 선택하지 않은 항목은 공란으로 남습니다.'
            : '공란의 추천값을 분석에 포함할지 선택해 주세요.'}
        </p>
        <p className="text-[11px] text-slate-500">{preview.selection_rule}</p>
        {selectable.length === 0 && (
          <p className="text-[11px] text-slate-500">적용할 수 있는 추정값이 없습니다. 실제 값만으로 분석합니다.</p>
        )}
        {selectable.map((e) => (
          <div key={e.estimate_id} className="rounded-[10px] border border-slate-200">
            <label className="flex items-start gap-3 p-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={Boolean(selections[e.estimate_id])}
                disabled={locked}
                onChange={(ev) => onToggleSelection(e.estimate_id, ev.target.checked)}
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#172033]">{e.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-[#2563EB]">
                    {STATUS_TEXT[e.calculation_status]}
                  </span>
                  <span className="text-[10px] text-slate-400">{e.category === 'core' ? '기본 분석 항목' : '조건부 항목'}</span>
                </div>
                <div className="text-xs text-slate-600 tabular-nums">
                  추정 {formatWon(e.estimated_total)} · 단위 KRW(원) · 보완 기간 {e.missing_period_label}
                </div>
                {e.reason && <div className="text-[11px] text-amber-700">{e.reason}</div>}
              </div>
              <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                {selections[e.estimate_id] ? '적용' : '제외'}
              </span>
            </label>
            <button
              type="button"
              onClick={() => onToggleExpanded(e.estimate_id)}
              className="w-full flex items-center gap-1 px-3 pb-2 text-[11px] text-[#2563EB] cursor-pointer"
            >
              {expanded[e.estimate_id] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              추정 근거 {expanded[e.estimate_id] ? '접기' : '보기'}
            </button>
            {expanded[e.estimate_id] && (
              <div className="mx-3 mb-3 p-3 rounded-[8px] bg-slate-50 text-[11px] text-slate-600 space-y-1">
                <div>{e.basis?.summary}</div>
                <div>
                  출처: {e.source.file} · {e.source.block} · {e.source.reference}
                </div>
                <div>
                  입력 조건:{' '}
                  {Object.entries(e.basis?.inputs_used || {})
                    .map(([k, v]) => `${k} ${v}`)
                    .join(' / ')}
                </div>
                {e.assumptions.map((a, i) => (
                  <div key={i}>가정: {a}</div>
                ))}
                <div className="text-slate-400">{e.source.verification}</div>
                <table className="mt-1 w-full tabular-nums">
                  <tbody>
                    {e.missing_periods.map((mp) => (
                      <tr key={mp.period}>
                        <td className="pr-3">{PERIOD_NAMES[mp.period] || mp.period}</td>
                        <td className="text-right">
                          {mp.estimated_value === null ? mp.note || '추정 없음' : formatWon(mp.estimated_value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
        {others.length > 0 && (
          <div className="rounded-[10px] border border-slate-200 p-3 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500">추정값을 제공하지 않는 누락 항목 (분석에서 제외)</div>
            {others.map((e) => (
              <div key={e.estimate_id} className="text-[11px] text-slate-600">
                <b>{e.label}</b> — {STATUS_TEXT[e.calculation_status]}: {e.reason}
              </div>
            ))}
          </div>
        )}
        <label className="flex items-start gap-2 p-3 rounded-[10px] bg-blue-50/60 border border-blue-200 text-xs text-[#172033] cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={confirmed}
            disabled={locked}
            onChange={(ev) => onChangeConfirmed(ev.target.checked)}
          />
          <span>
            선택 내용을 확인했습니다. 적용 {Object.values(selections).filter(Boolean).length}개 항목(추정 합계 {formatWon(selectedTotal)})만
            분석에 포함하고, 체크하지 않은 추정값은 제외합니다.
          </span>
        </label>
      </section>
    </>
  );
};
