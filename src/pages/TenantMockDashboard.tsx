import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, CheckCircle2 } from 'lucide-react';
import {
  UploadedDataCenterDoc,
  CustomAnalysisResult,
  AnalysisTimeframe,
  AnalysisFocusArea,
  AidcProjectSpecs,
  AnalysisHistoryEntry,
  AdditionalAnalysisPayload,
} from '../types';
import { AdditionalAnalysisPanel } from '../components/cost/AdditionalAnalysisPanel';
import { AnalysisHistoryPanel } from '../components/cost/AnalysisHistoryPanel';
import { CostForecastSection } from '../components/cost/CostForecastSection';
import { ReportBlocks } from '../components/be1/ReportBlocks';
import { DashboardTopBar } from '../components/dashboard/DashboardTopBar';
import { AidcSpecsSummaryCard } from '../components/dashboard/AidcSpecsSummaryCard';
import { AnalysisResultSummary } from '../components/dashboard/AnalysisResultSummary';
import { DataIntegrityNotice } from '../components/dashboard/DataIntegrityNotice';
import type { QuoteResult } from '../services/clientAnalysis';
import {
  buildTenantMonthlyElectricitySeries,
  isTenantAnalysisResult,
  resolveTenantQuoteSummary,
} from '../services/tenantDashboardBuilder';

interface DashboardPreviewPageProps {
  uploadedDocs: UploadedDataCenterDoc[];
  analysisTitle?: string;
  analysisRequest: string;
  requestMemo?: string;
  timeframe: AnalysisTimeframe;
  focusArea: AnalysisFocusArea;
  aidcSpecs: AidcProjectSpecs;
  analysisResult: CustomAnalysisResult | null;
  analysisHistory: AnalysisHistoryEntry[];
  activeHistoryId: string | null;
  isTenant?: boolean;
  tenantQuote?: QuoteResult | null;
  tenantQuoteWarning?: string;
  onSelectHistoryEntry: (entryId: string) => void;
  onDeleteHistoryEntry: (entryId: string) => void;
  onStartAdditionalAnalysis: (payload: AdditionalAnalysisPayload) => void;
  onNewAnalysis: () => void;
  onEditRequest: () => void;
}

const TIMEFRAME_LABELS: Record<AnalysisTimeframe, string> = {
  all: '전체 기간',
  '1y': '1년치 기준',
  '3y': '3년치 집중',
  '5y': '5년 장기',
};

const FOCUS_LABELS: Record<AnalysisFocusArea, string> = {
  all: '25대 항목 전체',
  power: '전력료·냉각 중점',
  depreciation: '자산 감가상각 중점',
  opex_only: '실질 OPEX 중심',
  maintenance: '수선유지·외주 중점',
};

const won = (value: number) => `${Math.round(value).toLocaleString('ko-KR')}원`;

export const TenantMockDashboard: React.FC<DashboardPreviewPageProps> = ({
  uploadedDocs,
  analysisTitle = '',
  analysisRequest: _analysisRequest,
  requestMemo: _requestMemo = '',
  timeframe,
  focusArea,
  aidcSpecs,
  analysisResult,
  analysisHistory,
  activeHistoryId,
  isTenant = false,
  tenantQuote = null,
  tenantQuoteWarning,
  onSelectHistoryEntry,
  onDeleteHistoryEntry,
  onStartAdditionalAnalysis,
  onNewAnalysis,
  onEditRequest,
}) => {
  const [downloadNotice, setDownloadNotice] = useState(false);
  const [showAdditionalPanel, setShowAdditionalPanel] = useState(false);
  const [compareRequestKey, setCompareRequestKey] = useState(0);

  const handleDownloadReport = () => {
    if (!analysisResult) return;
    const content = ['UI 미리보기 (Mock) — 실제 백엔드 계산 결과가 아닙니다.', analysisTitle, analysisResult.executiveSummary].join('\n\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', content], {type: 'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'AIDC-preview.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadNotice(true);
    setTimeout(() => setDownloadNotice(false), 3000);
  };

  const scrollToHistory = () => {
    const el = document.getElementById('analysis-history-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenCompare = () => {
    setCompareRequestKey((k) => k + 1);
    setTimeout(scrollToHistory, 30);
  };

  const activeEntry = analysisHistory.find((h) => h.id === activeHistoryId);
  const activeSeqLabel = activeEntry
    ? String(activeEntry.sequenceNumber).padStart(3, '0')
    : null;
  const nextSequenceNumber =
    analysisHistory.length > 0
      ? Math.max(...analysisHistory.map((e) => e.sequenceNumber)) + 1
      : 1;

  const isTenantView = isTenant || isTenantAnalysisResult(analysisResult);
  const tenantSummary = useMemo(
    () =>
      isTenantView
        ? resolveTenantQuoteSummary(
            tenantQuote,
            analysisResult,
            aidcSpecs,
            activeEntry?.title || analysisTitle
          )
        : null,
    [isTenantView, tenantQuote, analysisResult, aidcSpecs, activeEntry?.title, analysisTitle]
  );

  const effectiveMonthlyElectricity = useMemo(() => {
    if (analysisResult?.monthlyElectricity?.points?.length) {
      return analysisResult.monthlyElectricity;
    }
    if (isTenantView && analysisResult?.forecast25Data?.hasExtractedForecast) {
      return buildTenantMonthlyElectricitySeries(
        analysisResult.forecast25Data,
        `${tenantSummary?.dataCenterName ?? '가상 데이터센터'} 전력료 전망`
      );
    }
    return undefined;
  }, [analysisResult, isTenantView, tenantSummary?.dataCenterName]);

  const primaryDocName = isTenantView
    ? (tenantSummary?.dataCenterName || '가상_데이터센터_견적').replace(/\s+/g, '_')
    : uploadedDocs[0]?.name || 'DataCenter_Cost_Report.pdf';
  const appliedScope =
    analysisResult?.appliedScopeLabel ||
    (isTenantView
      ? aidcSpecs.usageDuration
        ? `${aidcSpecs.usageDuration}${aidcSpecs.commencementDate ? ` (${aidcSpecs.commencementDate} 시작)` : ''}`
        : '이용 조건 미입력'
      : `${TIMEFRAME_LABELS[timeframe]} · ${FOCUS_LABELS[focusArea]}`);

  const markupRatio =
    tenantSummary && tenantSummary.totalFee > 0
      ? Math.max(
          0,
          Math.min(100, (tenantSummary.markup / tenantSummary.totalFee) * 100)
        )
      : 0;

  return (
    <div className="w-full min-h-full bg-slate-50 py-10 px-6 lg:px-10">
      <div className="max-w-[1280px] mx-auto">
        {/* Top Control Bar */}
        <DashboardTopBar
          activeSeqLabel={activeSeqLabel}
          uploadedDocs={uploadedDocs}
          appliedScope={appliedScope}
          showAdditionalPanel={showAdditionalPanel}
          historyCount={analysisHistory.length}
          isTenant={isTenantView}
          tenantCenterLabel={tenantSummary?.dataCenterName}
          onToggleAdditionalPanel={() => setShowAdditionalPanel((v) => !v)}
          onScrollToHistory={scrollToHistory}
          onOpenCompare={handleOpenCompare}
          onDownloadReport={handleDownloadReport}
          onEditRequest={onEditRequest}
          onNewAnalysis={onNewAnalysis}
        />

        {/* Inline Additional Document Upload & Re-Analysis Panel (Operator only) */}
        {!isTenantView && showAdditionalPanel && (
          <AdditionalAnalysisPanel
            existingDocs={uploadedDocs}
            nextSequenceNumber={nextSequenceNumber}
            onCancel={() => setShowAdditionalPanel(false)}
            onSubmit={(payload) => {
              setShowAdditionalPanel(false);
              onStartAdditionalAnalysis(payload);
            }}
          />
        )}

        {/* Analysis History & Comparison Section (001, 002...) */}
        <AnalysisHistoryPanel
          history={analysisHistory}
          activeHistoryId={activeHistoryId}
          compareRequestKey={compareRequestKey}
          onSelectEntry={onSelectHistoryEntry}
          onDeleteEntry={onDeleteHistoryEntry}
        />

        {/* Download Toast Notification */}
        {downloadNotice && (
          <div className="fixed bottom-6 right-6 z-50 p-4 rounded-[12px] bg-[#172033] text-white border border-slate-700 shadow-xl flex items-center gap-3 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <p className="font-bold text-slate-100">보고서 내보내기 준비 완료</p>
              <p className="text-slate-400">
                AIDC-preview.txt 생성 완료
              </p>
            </div>
          </div>
        )}

        {/* Tenant Preview / Warning Notices */}
        {isTenantView && tenantSummary?.isPreview && (
          <div
            role="status"
            className="mb-6 rounded-[12px] border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 leading-relaxed"
          >
            <strong className="font-bold">UI 미리보기 (Mock)</strong> · 예시 견적 및 비율 배분 전망이며 실제 백엔드 계산 결과가 아닙니다. 공급자 가산율은 미리보기용 설정값입니다.
          </div>
        )}
        {isTenantView && tenantQuoteWarning && (
          <div
            role="alert"
            className="mb-6 rounded-[12px] border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900"
          >
            {tenantQuoteWarning}
          </div>
        )}

        {/* AIDC Specs Summary (shown only when specs are entered) */}
        <AidcSpecsSummaryCard aidcSpecs={aidcSpecs} />

        {/* Tenant Quote Breakdown Card (baseCost + markup = totalFee) */}
        {isTenantView && tenantSummary && (
          <section className="card-enterprise p-6 sm:p-7 mb-8 bg-white space-y-5" aria-label="예상 이용 요금 구성">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[12px] bg-[#2563EB] text-white p-5">
                <p className="text-xs text-blue-100">전체 이용 기간 예상 요금</p>
                <p className="text-2xl lg:text-3xl font-bold font-mono mt-2 tabular-nums break-words">
                  {won(tenantSummary.totalFee)}
                </p>
                <p className="text-[11px] text-blue-100 mt-1.5">
                  {aidcSpecs.usageDuration || '선택 기간'} 기준 · 예상 원가 + 공급자 가산액
                </p>
              </div>
              <div className="rounded-[12px] bg-slate-50 border border-slate-200 p-5">
                <p className="text-xs text-slate-600">월평균 예상 요금</p>
                <p className="text-2xl lg:text-3xl font-bold font-mono text-[#172033] mt-2 tabular-nums break-words">
                  {won(tenantSummary.averageMonthlyFee)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  전체 이용 기간 평균 (월별 실제 청구액과 상이 가능)
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#172033] mb-2">
                <span>예상 요금 구성 비율</span>
                <span className="font-mono text-slate-500 tabular-nums">
                  원가 {(100 - markupRatio).toFixed(1)}% · 가산액 {markupRatio.toFixed(1)}%
                </span>
              </div>
              <div
                className="flex w-full h-3.5 rounded-full overflow-hidden bg-slate-100"
                role="img"
                aria-label={`원가 ${won(tenantSummary.baseCost)}, 공급자 가산액 ${won(tenantSummary.markup)}`}
              >
                <div className="bg-[#2563EB]" style={{ width: `${100 - markupRatio}%` }} />
                <div className="bg-slate-400" style={{ width: `${markupRatio}%` }} />
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-xs">
                <div className="p-3 rounded-[8px] bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                  <dt className="text-slate-600 flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#2563EB]" />
                    <span>예상 원가</span>
                  </dt>
                  <dd className="font-mono font-bold text-[#172033] tabular-nums">
                    {won(tenantSummary.baseCost)}
                  </dd>
                </div>
                <div className="p-3 rounded-[8px] bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                  <dt className="text-slate-600 flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-slate-400" />
                    <span>공급자 가산액{tenantSummary.isPreview ? ' (예시)' : ''}</span>
                  </dt>
                  <dd className="font-mono font-bold text-[#172033] tabular-nums">
                    {won(tenantSummary.markup)}
                  </dd>
                </div>
                <div className="p-3 rounded-[8px] bg-blue-50/70 border border-blue-200/80 flex items-center justify-between gap-2">
                  <dt className="font-semibold text-[#172033]">예상 총 이용 요금</dt>
                  <dd className="font-mono font-bold text-[#2563EB] tabular-nums">
                    {won(tenantSummary.totalFee)}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        )}

        {/* 분석 결과 요약 */}
        <AnalysisResultSummary analysisResult={analysisResult} isTenant={isTenantView} />

        {/* Empty-state CTA for tenants before calculating their first quote */}
        {isTenantView && !analysisResult && (
          <div className="card-enterprise p-8 mb-8 bg-white text-center space-y-4">
            <div className="w-11 h-11 rounded-[10px] bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto">
              <Calculator className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#172033]">
                이용 조건을 입력하고 예상 비용 대시보드를 생성하세요
              </h3>
              <p className="text-xs text-slate-500">
                가상 데이터센터와 GPU 사양, 사용 기간, 스토리지, 전용 회선을 입력하면 25개 항목 기반 분석 대시보드와 히스토리가 자동 저장됩니다.
              </p>
            </div>
            <button
              type="button"
              onClick={onEditRequest}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-[8px] transition-colors cursor-pointer"
            >
              <span>이용 조건 입력하러 가기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* [BE1 연동] Agent 자연어 리포트 (실제 값 / 승인 추정값 구분) */}
        {analysisResult?.be1Report && (
          <div className="card-enterprise p-6 sm:p-8 mb-8 bg-white">
            <h3 className="text-base font-bold text-[#172033] mb-4">{analysisResult.be1Report.title}</h3>
            <ReportBlocks blocks={analysisResult.be1Report.blocks} />
          </div>
        )}

        {/* 25-Item & 12-Item Annual Cost Forecast Tables & Bar Charts (Won / Eok) */}
        {(!isTenantView || analysisResult?.forecast25Data?.hasExtractedForecast) && (
          <CostForecastSection
            extractedForecast={analysisResult?.forecast25Data}
            uploadedDocs={uploadedDocs}
            be1Report={analysisResult?.be1Report}
            monthlyElectricity={effectiveMonthlyElectricity}
            isTenant={isTenantView}
            syncKey={`${activeHistoryId ?? 'none'}-${analysisResult?.generatedAt ?? ''}`}
          />
        )}

        {/* Notice of Strict Data Integrity Policy */}
        <DataIntegrityNotice />
      </div>
    </div>
  );
};
