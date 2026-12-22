import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import type { Be1AnalysisRunState, Be1IntakeCheckState } from '../../services/clientAnalysis';
import type { UploadedDataCenterDoc } from '../../types';

interface Be1IntakeStepCardProps {
  uploadedDocs: UploadedDataCenterDoc[];
  be1IntakeState: Be1IntakeCheckState;
  be1AnalysisState: Be1AnalysisRunState;
  hasBackendResult: boolean;
  isIntakeStale: boolean;
  onCheckIntake: () => void;
}

export const Be1IntakeStepCard: React.FC<Be1IntakeStepCardProps> = ({
  uploadedDocs,
  be1IntakeState,
  be1AnalysisState,
  hasBackendResult,
  isIntakeStale,
  onCheckIntake,
}) => {
  const hasDocs = uploadedDocs.length > 0;
  const hasFileContent = uploadedDocs.some((d) => Boolean(d.base64Data));
  const step1Phase:
    | 'waiting_upload'
    | 'unverified'
    | 'stale'
    | 'checking'
    | 'verified'
    | 'blocked'
    | 'error' = !hasDocs
    ? 'waiting_upload'
    : be1IntakeState.status === 'checking'
      ? 'checking'
      : isIntakeStale
        ? 'stale'
        : be1IntakeState.status === 'idle'
          ? 'unverified'
          : be1IntakeState.status;

  const preview = be1IntakeState.preview;
  const presentItemsCount = preview
    ? preview.items.filter((it) => it.present_in_files).length
    : 0;
  const blockingReasons = preview?.analysis_readiness?.blocking_reasons ?? [];

  const step23Running = be1AnalysisState.state === 'running';
  const step23Done =
    be1AnalysisState.state === 'completed' &&
    hasBackendResult &&
    !isIntakeStale;

  return (
    <div className="mt-6 pt-5 border-t border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-xs font-bold text-[#172033]">
          단계별 LLM 분석 프로세스
        </h3>
        <span
          className={`text-[11px] ${
            step23Done || step23Running
              ? 'text-emerald-600 font-semibold'
              : 'text-slate-400'
          }`}
        >
          {step23Running
            ? `STEP 2·3 실행 중 (${be1AnalysisState.message || be1AnalysisState.stage || '진행 중'})`
            : step23Done
              ? 'STEP 2·3 분석 완료'
              : 'STEP 2·3은 분석 실행 단계에서 이어집니다'}
        </span>
      </div>

      {/* STEP 1 */}
      <div
        className={`rounded-[12px] border p-4 sm:p-5 transition-colors ${
          step1Phase === 'verified'
            ? 'border-emerald-200 bg-emerald-50/30'
            : step1Phase === 'error'
              ? 'border-red-200 bg-red-50/30'
              : step1Phase === 'blocked' || step1Phase === 'stale'
                ? 'border-amber-200 bg-amber-50/30'
                : 'border-slate-200 bg-slate-50/40'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 tabular-nums transition-colors ${
              step1Phase === 'verified' || step1Phase === 'checking'
                ? 'bg-emerald-100 text-emerald-700'
                : step1Phase === 'error'
                  ? 'bg-red-100 text-red-600'
                  : step1Phase === 'blocked' || step1Phase === 'stale'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-slate-200/80 text-slate-500'
            }`}
          >
            1
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="text-sm font-bold text-[#172033]">
                  STEP 1. 문서 읽기 및 AIDC 운영 데이터 확인
                </span>
                <span
                  className={`text-xs font-medium ${
                    step1Phase === 'verified' || step1Phase === 'checking'
                      ? 'text-emerald-700'
                      : step1Phase === 'error'
                        ? 'text-red-600'
                        : step1Phase === 'blocked' ||
                            step1Phase === 'stale' ||
                            step1Phase === 'unverified'
                          ? 'text-amber-700'
                          : 'text-slate-400'
                  }`}
                >
                  ·{' '}
                  {step1Phase === 'waiting_upload'
                    ? '문서 업로드 대기'
                    : step1Phase === 'checking'
                      ? '백엔드에서 문서 확인 중...'
                      : step1Phase === 'verified'
                        ? `${presentItemsCount}개 항목 · ${preview?.analysis_readiness.actual_value_count ?? 0}건 값 확인`
                        : step1Phase === 'blocked'
                          ? '분석 조건 보완 필요'
                          : step1Phase === 'error'
                            ? '백엔드 확인 실패'
                            : step1Phase === 'stale'
                              ? '입력 조건 변경됨'
                              : hasFileContent
                                ? '백엔드 확인 대기'
                                : '원본 파일 업로드 필요'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {hasDocs && !be1IntakeState.pendingInputs && step1Phase !== 'checking' && (
                  <button
                    type="button"
                    onClick={onCheckIntake}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] rounded-[7px] transition-colors cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>
                      {step1Phase === 'verified' ? '다시 확인' : '백엔드 확인'}
                    </span>
                  </button>
                )}
                {step1Phase === 'verified' ? (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"
                    title="백엔드 문서 확인 완료"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>완료</span>
                  </span>
                ) : step1Phase === 'checking' ? (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600"
                    title="백엔드 문서 확인 중"
                  >
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    <span>확인 중</span>
                  </span>
                ) : step1Phase === 'error' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <span>실패</span>
                  </span>
                ) : step1Phase === 'blocked' || step1Phase === 'stale' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>{step1Phase === 'stale' ? '재확인 필요' : '보완 필요'}</span>
                  </span>
                ) : (
                  <span className="text-xs font-medium text-slate-400">
                    대기
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {be1IntakeState.pendingInputs
                ? `${be1IntakeState.pendingInputs.join(', ')} 항목을 입력하면 서류를 자동으로 확인합니다.`
                : '표준 XLSX의 비용 항목 25개를 읽고 입력 금액과 추정이 필요한 항목을 구분합니다.'}
            </p>

            {step1Phase === 'error' && be1IntakeState.errorMessage && (
              <div className="mt-3 p-2.5 rounded-[8px] bg-white border border-red-200 text-[11px] text-red-700 space-y-1">
                <div className="font-semibold">
                  {be1IntakeState.errorMessage}
                </div>
                {be1IntakeState.errorDetails.map((d, idx) => (
                  <div key={idx} className="text-red-600">
                    {d}
                  </div>
                ))}
              </div>
            )}

            {step1Phase === 'blocked' && blockingReasons.length > 0 && (
              <div className="mt-3 p-2.5 rounded-[8px] bg-white border border-amber-200 text-[11px] text-amber-800 space-y-1">
                <div className="font-semibold">
                  백엔드에서 다음 사유로 분석 진행이 보류되었습니다:
                </div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {blockingReasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}

            {(step1Phase === 'verified' || step1Phase === 'blocked') && preview && (
              <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 font-mono">
                    intake: {preview.intake_id.slice(0, 8)}
                  </span>
                  {Object.entries(preview.missing_summary).map(([label, count]) => (
                    <span
                      key={label}
                      className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 tabular-nums"
                    >
                      {label} {count}칸
                    </span>
                  ))}
                </div>
                {preview.items.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {preview.items.map((item) => (
                      <span
                        key={item.item_number}
                        className={`px-2 py-0.5 rounded-[6px] text-[11px] border ${
                          item.present_in_files
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        {item.item_number}. {item.label}
                        {item.present_in_files ? ' (확인)' : ' (누락)'}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
