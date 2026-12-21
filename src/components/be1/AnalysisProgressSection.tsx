import React from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import type { Be1Progress } from '../../services/clientAnalysis';

interface AnalysisProgressSectionProps {
  isRunning: boolean;
  isDoneWithReport: boolean;
  progress: Be1Progress[];
  messages: string[];
}

export const AnalysisProgressSection: React.FC<AnalysisProgressSectionProps> = ({
  isRunning,
  isDoneWithReport,
  progress,
  messages,
}) => {
  return (
    <section className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-[#172033]">3. 분석 진행 단계</h3>
        {isDoneWithReport ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>완료</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 shrink-0">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>진행 중</span>
          </span>
        )}
      </div>
      {isRunning && progress.length === 0 && (
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>분석 작업을 등록했습니다. 백엔드 응답을 기다리는 중입니다.</span>
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
        </div>
      )}
      {progress.map((p, i) => {
        const isLastRunning = isRunning && i === progress.length - 1 && p.status !== 'completed';
        return (
          <div key={i} className="flex items-center justify-between gap-2 text-xs text-slate-600">
            <span>{p.message}</span>
            {p.status === 'failed' ? (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            ) : isLastRunning ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
          </div>
        );
      })}
      {isRunning &&
        messages.map((m, i) => (
          <div key={`m${i}`} className="text-[11px] text-slate-500 pl-3">
            {m}
          </div>
        ))}
    </section>
  );
};
