/**
 * [BE1 연동] 데이터 확인 → 누락값(추정값) 선택 → 분석 진행 → 리포트
 *
 * 규칙
 * - 추정값 체크박스는 모두 해제 상태로 시작한다(자동 적용 금지). 체크하지 않은 항목은 분석에서 제외된다.
 * - 추정할 수 없는 항목은 금액 없이 사유만 표시한다.
 * - '선택 확인' 체크 후에만 분석을 시작하며, 분석 중에는 선택을 바꿀 수 없다.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  PlayCircle,
  X,
} from 'lucide-react';
import type { AidcProjectSpecs, CustomAnalysisResult, UploadedDataCenterDoc } from '../../types';
import {
  Be1AnalysisRunState,
  Be1Preview,
  Be1Progress,
  Be1RequestError,
  confirmSelections,
  followAnalysis,
  formatWon,
  isSelectable,
  requestPreview,
} from '../../services/clientAnalysis';
import { ReportBlocks } from './ReportBlocks';
import { EstimateReviewSection } from './EstimateReviewSection';
import { AnalysisProgressSection } from './AnalysisProgressSection';

export { ReportBlocks };

type Step = 'extracting' | 'review' | 'running' | 'done' | 'error';

interface Props {
  open: boolean;
  docs: UploadedDataCenterDoc[];
  specs: AidcProjectSpecs;
  analysisTitle: string;
  verifiedPreview?: Be1Preview | null;
  onPreviewResolved?: (preview: Be1Preview) => void;
  onPreviewError?: (message: string, details: string[]) => void;
  onAnalysisStateChange?: (state: Be1AnalysisRunState) => void;
  onClose: () => void;
  onCompleted: (result: CustomAnalysisResult) => void;
}

function toDashboardResult(saved: any): CustomAnalysisResult {
  const r = saved.result;
  const m = r.metrics || {};
  const applied: string[] = (r.metadata?.estimates_applied || []).map((e: any) => e.label);
  return {
    appliedScopeLabel: `BE1 Agent · ${(r.metadata?.periods || []).length}개 기간 · 추정값 ${applied.length}개 항목 반영`,
    executiveSummary: r.summary,
    keyMetrics: [
      { label: '포함 비용 합계', value: formatWon(Number(m.total_included_krw)), context: '실제 값 + 사용자가 승인한 추정값' },
      { label: '실제 값 합계', value: formatWon(Number(m.total_actual_krw)), context: '업로드 파일에서 확인된 금액' },
      { label: '승인 추정값 비중', value: `${m.estimate_share_pct ?? '-'}%`, context: '기준 Excel 모델 계산값 (실제 결산 아님)' },
      { label: '데이터 완전성', value: `${m.completeness_pct ?? '-'}%`, context: '적용 대상 칸 중 값이 포함된 비율' },
    ],
    highlightedItemNumbers: [],
    itemInsights: [],
    documentInsights: (r.metadata?.files || []).map((f: any) => ({
      documentName: f.name,
      detectedFocus: `${String(f.kind).toUpperCase()} 업로드`,
      keyFindings: `${Math.round((f.size_bytes || 0) / 1024)}KB, SHA-256 ${String(f.sha256 || '').slice(0, 12)}…`,
    })),
    recommendations: (r.recommendations || []).map((x: any) => ({
      title: x.title,
      impactEstimate: '절감액 미산출(근거 데이터 없음)',
      actionDetail: `${x.details?.reason ?? ''} ${x.details?.action ?? ''}`.trim(),
    })),
    generatedAt: r.metadata?.generated_at,
    modelUsed: r.provider,
    be1Report: {
      analysisId: saved.id,
      title: r.report.title,
      blocks: r.report.blocks,
      summary: r.summary,
      metrics: m,
      estimatesApplied: applied,
      // 원본 파일 경로 등 불필요한 메타데이터는 이력에 복사하지 않는다.
      ...(r.metadata?.cost_structure?.per_period?.length && r.metadata?.items?.length ? {
        costs: {
          scopeTotals: r.metadata.cost_structure.scope_totals,
          annualForecast: r.metadata.annual_forecast,
          periods: r.metadata.cost_structure.per_period,
          items: r.metadata.items.map(({item_number, label, cells}: any) => ({
            item_number, label, cells: cells.map(({period, value, origin}: any) => ({period, value, origin})),
          })),
        },
      } : {}),
    },
  };
}

export const MissingCostSelectionModal: React.FC<Props> = ({
  open,
  docs,
  specs,
  analysisTitle,
  verifiedPreview = null,
  onPreviewResolved,
  onPreviewError,
  onAnalysisStateChange,
  onClose,
  onCompleted,
}) => {
  const [step, setStep] = useState<Step>('extracting');
  const [preview, setPreview] = useState<Be1Preview | null>(null);
  const [selections, setSelections] = useState<Record<string, boolean>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<{ message: string; details: string[] } | null>(null);
  const [progress, setProgress] = useState<Be1Progress[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [result, setResult] = useState<CustomAnalysisResult | null>(null);
  const cancelRef = useRef<() => void>(() => undefined);

  const applyPreview = (p: Be1Preview) => {
    setPreview(p);
    // 실제 서류 추정값은 제외로 시작하고, 가상 시뮬레이션은 선택된 모델값을 기본 표시한다. 확정은 사용자 동의 후에만.
    setSelections(Object.fromEntries(p.estimates.filter(isSelectable).map((e) => [e.estimate_id, Boolean(p.simulation)])));
    setStep('review');
  };

  const load = async (signal?: AbortSignal) => {
    setStep('extracting');
    setError(null);
    setConfirmed(false);
    try {
      const p = await requestPreview(docs, specs, analysisTitle, signal);
      applyPreview(p);
      onPreviewResolved?.(p);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const body = err instanceof Be1RequestError ? err.body : null;
      const msg = body?.error || (err instanceof Error ? err.message : '분석 서버와 연결할 수 없습니다.');
      const details = body?.details || [];
      setError({ message: msg, details });
      onPreviewError?.(msg, details);
      setStep('error');
    }
  };

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setProgress([]);
    setMessages([]);
    setResult(null);
    setError(null);
    setConfirmed(false);
    if (verifiedPreview) {
      applyPreview(verifiedPreview);
    } else {
      setPreview(null);
      void load(controller.signal);
    }
    return () => {
      controller.abort();
      cancelRef.current();
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectable = useMemo(() => (preview?.estimates || []).filter(isSelectable), [preview]);
  const others = useMemo(() => (preview?.estimates || []).filter((e) => !isSelectable(e)), [preview]);
  const blocking = preview?.analysis_readiness.blocking_reasons || [];
  const locked = step !== 'review';
  const selectedTotal = selectable
    .filter((e) => selections[e.estimate_id])
    .reduce((s, e) => s + (e.estimated_total || 0), 0);

  const startAnalysis = async () => {
    if (!preview || !confirmed || blocking.length > 0) return;
    setStep('running');
    setProgress([]);
    setMessages([]);
    setError(null);
    try {
      const c = await confirmSelections(preview.intake_id, selections, analysisTitle || undefined);
      onAnalysisStateChange?.({
        state: 'running',
        runId: c.analysis.id,
        stage: c.analysis.state || 'queued',
        message: '백엔드 분석 작업이 등록되었습니다.',
      });
      const follower = followAnalysis(
        c.analysis.id,
        (p) => {
          setProgress((prev) => [...prev, p]);
          onAnalysisStateChange?.({
            state: 'running',
            runId: c.analysis.id,
            stage: p.stage,
            message: p.message,
          });
        },
        (t) => setMessages((prev) => [...prev, t]),
        () => {
          setProgress([]);
        }
      );
      cancelRef.current = follower.cancel;
      const saved = await follower.promise;
      const converted = toDashboardResult(saved);
      setResult(converted);
      onAnalysisStateChange?.({
        state: 'completed',
        runId: c.analysis.id,
        stage: 'completed',
        message: '백엔드 분석이 완료되었습니다.',
      });
      setStep('done');
    } catch (err) {
      const body = err instanceof Be1RequestError ? err.body : null;
      const errMsg = body?.error || (err instanceof Error ? err.message : '분석 요청에 실패했습니다.');
      setError({
        message: errMsg,
        details: body?.details || [],
      });
      onAnalysisStateChange?.({
        state: 'failed',
        runId: null,
        stage: 'failed',
        message: errMsg,
      });
      setStep(body ? 'review' : 'error');
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="bg-white w-full max-w-4xl max-h-[92vh] rounded-[14px] shadow-xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-[#172033]">
              {step === 'done' ? '분석 리포트' : step === 'running' ? '분석 진행 중' : '데이터 확인 및 누락 항목 선택'}
            </h2>
            <p className="text-[11px] text-slate-500">파일 업로드 → 데이터 확인 → 누락값 선택 → 분석 → 보고서</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={step === 'running'}
            className="p-1.5 rounded-[8px] text-slate-500 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {step === 'extracting' && (
            <div className="flex items-center justify-between gap-3 text-sm text-slate-600">
              <span>업로드한 파일에서 비용 항목을 추출하고 누락 항목을 확인하고 있습니다.</span>
              <Loader2 className="w-5 h-5 animate-spin text-emerald-600 shrink-0" />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-[10px] border border-red-200 bg-red-50 text-xs text-red-700 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4" />
                {error.message}
              </div>
              {error.details.map((d, i) => (
                <div key={i} className="pl-6">
                  {d}
                </div>
              ))}
            </div>
          )}

          {preview && (step === 'review' || step === 'running') && (
            <EstimateReviewSection
              preview={preview}
              selectable={selectable}
              others={others}
              blocking={blocking}
              selections={selections}
              expanded={expanded}
              confirmed={confirmed}
              locked={locked}
              selectedTotal={selectedTotal}
              onToggleSelection={(estimateId, checked) =>
                setSelections((s) => ({ ...s, [estimateId]: checked }))
              }
              onToggleExpanded={(estimateId) =>
                setExpanded((x) => ({ ...x, [estimateId]: !x[estimateId] }))
              }
              onChangeConfirmed={setConfirmed}
            />
          )}

          {(step === 'running' || (step === 'done' && result?.be1Report)) && (
            <AnalysisProgressSection
              isRunning={step === 'running'}
              isDoneWithReport={Boolean(step === 'done' && result?.be1Report)}
              progress={progress}
              messages={messages}
            />
          )}

          {step === 'done' && result?.be1Report && (
            <>
              <div className="grid sm:grid-cols-3 gap-2">
                {[
                  { title: 'STEP 1. 데이터 확인', done: Boolean(preview && blocking.length === 0) },
                  { title: 'STEP 2. 누락 항목 및 분석', done: Boolean(confirmed && blocking.length === 0) },
                  { title: 'STEP 3. 리포트 생성', done: Boolean(result?.be1Report) },
                ].map((s) => (
                  <div
                    key={s.title}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] border text-xs font-semibold ${
                      s.done
                        ? 'border-emerald-200 bg-emerald-50/40 text-[#172033]'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <span className="truncate">{s.title}</span>
                    {s.done && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </div>
                ))}
              </div>
              <ReportBlocks blocks={result.be1Report.blocks} />
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-6 py-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={step === 'running'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-[10px] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 이전 단계로 돌아가기
          </button>
          {step === 'error' && (
            <button
              type="button"
              onClick={() => void load()}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-[10px] cursor-pointer"
            >
              다시 시도
            </button>
          )}
          {step === 'review' && (
            <button
              type="button"
              onClick={() => void startAnalysis()}
              disabled={!confirmed || blocking.length > 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-[10px] disabled:bg-slate-300 cursor-pointer disabled:cursor-not-allowed"
            >
              <PlayCircle className="w-4 h-4" /> 분석 진행
            </button>
          )}
          {step === 'done' && result && (
            <button
              type="button"
              onClick={() => onCompleted(result)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-[10px] cursor-pointer"
            >
              대시보드로 이동
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MissingCostSelectionModal;
