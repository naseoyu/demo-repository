import React from 'react';
import {
  UploadCloud,
  FileText,
  Trash2,
  Plus,
  FileCheck,
  Pencil,
  NotebookPen,
} from 'lucide-react';
import type { Be1AnalysisRunState, Be1IntakeCheckState } from '../../services/clientAnalysis';
import type { UploadedDataCenterDoc } from '../../types';
import { formatFileSize } from '../../utils/uploadHelpers';
import { Be1IntakeStepCard } from './Be1IntakeStepCard';

interface DocumentUploadSectionProps {
  uploadedDocs: UploadedDataCenterDoc[];
  totalPages: number;
  totalBytes: number;
  pendingDocTitle: string;
  requestMemo: string;
  isDragging: boolean;
  be1IntakeState: Be1IntakeCheckState;
  be1AnalysisState: Be1AnalysisRunState;
  hasBackendResult: boolean;
  isIntakeStale: boolean;
  onChangePendingDocTitle: (value: string) => void;
  onChangeRequestMemo: (value: string) => void;
  onOpenFilePicker: () => void;
  onClearDocs: () => void;
  onRemoveDoc: (docId: string) => void;
  onUpdateDocTitle: (docId: string, newTitle: string, isCustomTitle?: boolean) => void;
  onCheckIntake: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

export const DocumentUploadSection: React.FC<DocumentUploadSectionProps> = ({
  uploadedDocs,
  totalPages,
  totalBytes,
  pendingDocTitle,
  requestMemo,
  isDragging,
  be1IntakeState,
  be1AnalysisState,
  hasBackendResult,
  isIntakeStale,
  onChangePendingDocTitle,
  onChangeRequestMemo,
  onOpenFilePicker,
  onClearDocs,
  onRemoveDoc,
  onUpdateDocTitle,
  onCheckIntake,
  onDragOver,
  onDragLeave,
  onDrop,
}) => {
  return (
    <div className="card-enterprise p-6 sm:p-7 bg-white mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-bold text-[#172033]">
            표준 입력 양식 업로드 ({uploadedDocs.length}건)
          </h2>
          {uploadedDocs.length > 0 && (
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              총 {uploadedDocs.length}개 양식 ·{' '}
              {formatFileSize(totalBytes)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {uploadedDocs.length >= 2 && (
            <button
              type="button"
              onClick={onClearDocs}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              전체 삭제
            </button>
          )}
          <button
            type="button"
            onClick={onOpenFilePicker}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{uploadedDocs.length ? '양식 교체' : '양식 선택'}</span>
          </button>
        </div>
      </div>

      {/* Document Title Pre-Input & Memo (Optional) */}
      <div className="mb-5 p-3.5 rounded-[10px] bg-slate-50 border border-slate-200 space-y-3.5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="pending-doc-title"
              className="text-xs font-semibold text-[#172033]"
            >
              업로드 할 문서 제목 지정
            </label>
            <span className="text-[11px] text-slate-500">
              미입력 시 자동 제목이 부여됩니다
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              id="pending-doc-title"
              type="text"
              value={pendingDocTitle}
              onChange={(e) => onChangePendingDocTitle(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 text-xs text-[#172033] bg-blue-50/70 border border-blue-200/80 rounded-[8px] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-blue-700/40 transition-colors"
            />
            {pendingDocTitle && (
              <button
                type="button"
                onClick={() => onChangePendingDocTitle('')}
                className="px-2.5 py-2 text-[11px] font-medium text-blue-700 hover:text-[#172033] bg-blue-50/70 border border-blue-200/80 rounded-[8px] cursor-pointer shrink-0 transition-colors"
              >
                지우기
              </button>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200/80">
          <div
            className="bg-amber-50/70 border border-amber-200/70 rounded-[8px] px-2.5 py-2 focus-within:border-amber-400 focus-within:ring-1 focus-within:ring-amber-400 transition-colors"
            title="메모"
          >
            <div className="flex items-start gap-2">
              <label
                htmlFor="upload-request-memo"
                className="shrink-0 mt-0.5 cursor-pointer"
                title="메모"
              >
                <NotebookPen
                  className="w-3.5 h-3.5 text-amber-700"
                  aria-label="메모"
                />
              </label>
              <textarea
                id="upload-request-memo"
                aria-label="메모"
                value={requestMemo}
                onChange={(e) => onChangeRequestMemo(e.target.value)}
                rows={3}
                className="w-full text-xs text-slate-700 bg-transparent resize-y focus:outline-none placeholder:text-amber-700/50 leading-snug"
              />
            </div>
            <div className="flex items-center justify-end gap-2 mt-1">
              <span className="text-[11px] font-mono text-amber-800/60 tabular-nums">
                {requestMemo.length}자
              </span>
              {requestMemo && (
                <button
                  type="button"
                  onClick={() => onChangeRequestMemo('')}
                  className="text-[11px] font-medium text-amber-800/70 hover:text-red-600 cursor-pointer"
                >
                  지우기
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {uploadedDocs.length === 0 ? (
        /* Empty Drag and Drop Zone */
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={onOpenFilePicker}
          className={`relative flex flex-col items-center justify-center p-9 sm:p-11 rounded-[12px] border-2 border-dashed transition-all cursor-pointer ${
            isDragging
              ? 'border-[#2563EB] bg-blue-50/70'
              : 'border-slate-300 hover:border-[#2563EB] bg-slate-50/60 hover:bg-slate-50'
          }`}
        >
          <div className="w-13 h-13 rounded-[12px] bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
            <UploadCloud className="w-6 h-6" />
          </div>

          <h3 className="text-base font-bold text-[#172033] mb-1.5 text-center">
            구축자용 25개 항목 표준 XLSX 한 개를 끌어다 놓거나 선택하세요
          </h3>
          <p className="text-xs text-slate-500 text-center max-w-md mb-5 leading-relaxed">
            표준 양식의 센터 기본설정 5개 행과 비용 25개 항목의 위치·단위를 유지해 주세요. 기존 10행 양식도 지원합니다.
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFilePicker();
            }}
            className="px-5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-[8px] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
          >
            표준 XLSX 선택
          </button>
        </div>
      ) : (
        /* Uploaded Documents List + Compact Append Dropzone */
        <div className="space-y-4">
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-[12px] overflow-hidden bg-white">
            {uploadedDocs.map((doc, idx) => (
              <div
                key={doc.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-[10px] bg-[#172033] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <FileText className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 tabular-nums mb-1">
                      <span className="font-mono font-bold text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-emerald-700">
                        {doc.sourceType === 'preset_sample'
                          ? '표준 샘플'
                          : '표준 XLSX'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-medium ${
                          doc.isCustomTitle
                            ? 'text-[#2563EB]'
                            : 'text-slate-500'
                        }`}
                      >
                        {doc.isCustomTitle ? '제목 직접 지정' : '제목 자동 지정'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>XLSX</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatFileSize(doc.sizeBytes)}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Pencil className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        value={doc.name}
                        aria-label={`${idx + 1}번 문서 제목`}
                        onChange={(e) =>
                          onUpdateDocTitle(doc.id, e.target.value, true)
                        }
                        onBlur={(e) => {
                          const trimmed = e.target.value.trim();
                          if (!trimmed) {
                            const fallback = `AIDC 비용 문서 #${String(
                              idx + 1
                            ).padStart(2, '0')}${
                              doc.originalFileName
                                ? ` (${doc.originalFileName.replace(/\.pdf$/i, '')})`
                                : ''
                            }`;
                            onUpdateDocTitle(doc.id, fallback, false);
                          } else if (trimmed !== doc.name) {
                            onUpdateDocTitle(doc.id, trimmed, true);
                          }
                        }}
                        placeholder="문서 제목을 입력하세요 (비우면 자동 지정)"
                        className="w-full min-w-0 px-2.5 py-1 text-sm font-bold text-[#172033] bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-200 rounded-[7px] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-colors"
                      />
                    </div>

                    <p className="text-[11px] text-slate-500 truncate mt-1">
                      원본 파일: {doc.originalFileName || doc.name}
                      {doc.documentSummary ? ` · ${doc.documentSummary}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onRemoveDoc(doc.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 bg-white border border-red-200 rounded-[8px] hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                    title={`${doc.name} 삭제`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>삭제</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Compact Dropzone to append additional files */}
          <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={onOpenFilePicker}
            className={`p-3.5 rounded-[10px] border border-dashed flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer transition-colors ${
              isDragging
                ? 'border-[#2563EB] bg-blue-50/70'
                : 'border-slate-300 bg-slate-50/70 hover:border-[#2563EB] hover:bg-blue-50/30'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <UploadCloud className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span>
                다른 작성본으로 교체하려면 끌어다 놓거나 <strong>양식 교체</strong>를 누르세요.
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenFilePicker();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2563EB] bg-white border border-blue-200 rounded-[8px] hover:bg-blue-50 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{uploadedDocs.length ? '양식 교체' : '양식 선택'}</span>
            </button>
          </div>

          <div className="p-3 rounded-[10px] bg-blue-50/60 border border-blue-200 text-xs text-[#172033] flex items-center gap-2.5">
            <FileCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
            <p>
              <strong>{uploadedDocs.length}건 서류 첨부됨:</strong> 위 제목을 클릭해 언제든 수정할 수 있습니다.
            </p>
          </div>
        </div>
      )}

      {/* 단계별 LLM 분석 프로세스 (STEP 1만 업로드 화면에 배치, STEP 2·3은 분석 실행 단계) */}
      <Be1IntakeStepCard
        uploadedDocs={uploadedDocs}
        be1IntakeState={be1IntakeState}
        be1AnalysisState={be1AnalysisState}
        hasBackendResult={hasBackendResult}
        isIntakeStale={isIntakeStale}
        onCheckIntake={onCheckIntake}
      />
    </div>
  );
};
