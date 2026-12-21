import React from 'react';
import {
  RotateCcw,
  Download,
  FilePlus2,
  History,
  GitCompareArrows,
} from 'lucide-react';
import type { UploadedDataCenterDoc } from '../../types';

interface DashboardTopBarProps {
  activeSeqLabel: string | null;
  uploadedDocs: UploadedDataCenterDoc[];
  appliedScope: string;
  showAdditionalPanel: boolean;
  historyCount: number;
  isTenant?: boolean;
  tenantCenterLabel?: string;
  virtualCenterLabel?: string;
  onToggleAdditionalPanel: () => void;
  onScrollToHistory: () => void;
  onOpenCompare?: () => void;
  onDownloadReport: () => void;
  onEditRequest: () => void;
  onNewAnalysis: () => void;
}

export const DashboardTopBar: React.FC<DashboardTopBarProps> = ({
  activeSeqLabel,
  uploadedDocs,
  appliedScope,
  showAdditionalPanel,
  historyCount,
  isTenant = false,
  tenantCenterLabel,
  virtualCenterLabel,
  onToggleAdditionalPanel,
  onScrollToHistory,
  onOpenCompare,
  onDownloadReport,
  onEditRequest,
  onNewAnalysis,
}) => {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#2563EB] mb-1">
          <span>AI Data Center Cost Intelligence</span>
          <span aria-hidden="true">/</span>
          <span className="text-slate-500">
            {isTenant ? '이용 요금 분석 결과 대시보드' : '운영비 분석 결과 대시보드'}
          </span>
          {activeSeqLabel && (
            <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[#172033] text-white rounded-[5px] tabular-nums">
              #{activeSeqLabel}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold text-[#172033] tracking-tight text-balance">
          데이터센터 맞춤 비용 분석 및 예측 결과
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5 tabular-nums">
          {(isTenant || virtualCenterLabel) ? (
            <>
              <span>
                산출 기준 <strong className="text-slate-800">{virtualCenterLabel || tenantCenterLabel || '가상 데이터센터'}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>적용 조건: {appliedScope}</span>
            </>
          ) : (
            <>
              <span>
                분석 서류 <strong className="text-slate-800">{uploadedDocs.length}건</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-700 truncate max-w-[320px]">
                {uploadedDocs.map((d) => d.name).join(', ')}
              </span>
              <span aria-hidden="true">·</span>
              <span>적용 조건: {appliedScope}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {!isTenant && (
          <button
            type="button"
            onClick={onToggleAdditionalPanel}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
              showAdditionalPanel
                ? 'bg-[#172033] text-white'
                : 'bg-[#2563EB] text-white hover:bg-blue-700'
            }`}
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>입력 양식 변경 · 다시 분석</span>
          </button>
        )}

        {historyCount >= 2 && onOpenCompare && (
          <button
            type="button"
            onClick={onOpenCompare}
            className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#2563EB] bg-blue-50 border border-blue-200 rounded-[8px] hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>비용 비교</span>
          </button>
        )}

        <button
          type="button"
          onClick={onScrollToHistory}
          className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#172033] bg-white border border-slate-300 rounded-[8px] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer whitespace-nowrap tabular-nums"
        >
          <History className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>히스토리 ({historyCount})</span>
        </button>

        <button
          type="button"
          onClick={onDownloadReport}
          className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>보고서 다운로드</span>
        </button>

        <button
          type="button"
          onClick={onEditRequest}
          className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{isTenant ? '이용 조건 수정' : '서류·요청 수정'}</span>
        </button>

        <button
          type="button"
          onClick={onNewAnalysis}
          className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
            isTenant
              ? 'bg-[#2563EB] text-white hover:bg-blue-700'
              : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'
          }`}
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isTenant ? 'text-white' : 'text-slate-500'}`} />
          <span>{isTenant ? '새 견적 분석' : '새 분석'}</span>
        </button>
      </div>
    </div>
  );
};
