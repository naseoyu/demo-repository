import React from 'react';
import { AlertCircle, FileText, TrendingDown } from 'lucide-react';
import type { CustomAnalysisResult } from '../../types';

interface AnalysisResultSummaryProps {
  analysisResult: CustomAnalysisResult | null;
  isTenant?: boolean;
}

export const AnalysisResultSummary: React.FC<AnalysisResultSummaryProps> = ({
  analysisResult,
  isTenant = false,
}) => {
  if (!analysisResult) {
    return (
      /* 분석 결과가 없을 때 안내 (가상 결과를 만들지 않음) */
      <div className="mb-8 p-5 rounded-[12px] bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="font-bold">분석 결과 없음:</strong>{' '}
          {isTenant
            ? '아직 계산된 이용 요금 분석 결과가 없습니다. 이용 조건 입력 화면에서 센터·GPU·기간 등을 선택한 뒤 요금을 계산하면 결과와 히스토리가 이곳에 표시됩니다.'
            : '아직 완료된 분석이 없습니다. 업로드 화면에서 파일을 올리고 누락 항목 선택을 마친 뒤 분석을 실행하면 결과가 표시됩니다.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 mb-10">
      {/* Executive Summary + Key Metrics */}
      <div className="card-enterprise p-6 sm:p-7 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-base font-bold text-[#172033]">
            요청 기반 AI 핵심 분석 요약
          </h2>
          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
            {analysisResult.appliedScopeLabel}
          </span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed mb-6">
          {analysisResult.executiveSummary}
        </p>

        {analysisResult.keyMetrics?.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-slate-100">
            {analysisResult.keyMetrics.map((metric, idx) => (
              <div
                key={idx}
                className="p-4 rounded-[10px] bg-slate-50 border border-slate-200"
              >
                <div className="text-xs font-medium text-slate-500 mb-1">
                  {metric.label}
                </div>
                <div className="text-lg font-bold text-[#172033] font-mono tabular-nums">
                  {metric.value}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  {metric.context}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Multi-Document Cross-Analysis Breakdown */}
      {analysisResult.documentInsights?.length > 0 && (
        <div className="card-enterprise p-6 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#172033]">
              업로드 서류별 추출 및 교차 분석 ({analysisResult.documentInsights.length}건)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">문서명</th>
                  <th className="py-2.5 px-4 font-semibold">식별된 주요 영역</th>
                  <th className="py-2.5 pl-4 font-semibold">핵심 분석 내용</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysisResult.documentInsights.map((docIns, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-mono font-semibold text-[#172033] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                        <span>{docIns.documentName}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                      {docIns.detectedFocus}
                    </td>
                    <td className="py-3 pl-4 text-slate-600 leading-relaxed">
                      {docIns.keyFindings}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tailored Cost Optimization Recommendations */}
      {analysisResult.recommendations?.length > 0 && (
        <div className="card-enterprise p-6 bg-white">
          <div className="flex items-center gap-2 mb-4">
            <TrendingDown className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#172033]">
              요청 조건 맞춤형 비용 최적화 제안
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analysisResult.recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="p-4 rounded-[10px] bg-slate-50 border border-slate-200 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#172033]">
                    {String(idx + 1).padStart(2, '0')}. {rec.title}
                  </h3>
                  <span className="text-xs font-mono font-bold text-emerald-700 shrink-0 tabular-nums">
                    {rec.impactEstimate}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {rec.actionDetail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
