import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen,
  GripVertical,
  Bot,
} from 'lucide-react';
import {
  ServicePage,
  UploadedDataCenterDoc,
  CustomAnalysisResult,
  PromptChatMessage,
  AidcProjectSpecs,
} from '../../types';
import { ChatMessageList } from './ChatMessageList';
import { ChatComposer } from './ChatComposer';

interface PromptSidebarProps {
  currentPage: ServicePage;
  uploadedDocs: UploadedDataCenterDoc[];
  analysisTitle?: string;
  analysisRequest: string;
  requestMemo?: string;
  aidcSpecs?: AidcProjectSpecs;
  analysisResult: CustomAnalysisResult | null;
  messages: PromptChatMessage[];
  onAddMessage: (msg: PromptChatMessage) => void;
  onClearMessages: () => void;
  onApplyRequest: (requestText: string, runAnalysis?: boolean) => void;
}

const DEFAULT_SIDEBAR_WIDTH = 360;
const MIN_SIDEBAR_WIDTH = 280;

const getMaxSidebarWidth = () => {
  if (typeof window === 'undefined') return DEFAULT_SIDEBAR_WIDTH;
  return Math.max(MIN_SIDEBAR_WIDTH, Math.floor(window.innerWidth / 3));
};

export const PromptSidebar: React.FC<PromptSidebarProps> = ({
  currentPage,
  uploadedDocs,
  analysisTitle = '',
  analysisRequest,
  requestMemo = '',
  aidcSpecs,
  analysisResult,
  messages,
  onAddMessage,
  onClearMessages,
  onApplyRequest,
}) => {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [appliedMessageId, setAppliedMessageId] = useState<string | null>(null);
  const [maxSidebarWidth, setMaxSidebarWidth] = useState<number>(getMaxSidebarWidth);
  const [sidebarWidth, setSidebarWidth] = useState<number>(() =>
    Math.min(DEFAULT_SIDEBAR_WIDTH, getMaxSidebarWidth())
  );
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ startX: number; startWidth: number } | null>(null);

  useEffect(() => {
    const updateMaxWidth = () => {
      const nextMax = getMaxSidebarWidth();
      setMaxSidebarWidth(nextMax);
      setSidebarWidth((prev) => Math.min(prev, nextMax));
    };
    updateMaxWidth();
    window.addEventListener('resize', updateMaxWidth);
    return () => window.removeEventListener('resize', updateMaxWidth);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStateRef.current) return;
      const delta = e.clientX - dragStateRef.current.startX;
      const dynamicMax = getMaxSidebarWidth();
      const nextWidth = Math.min(
        dynamicMax,
        Math.max(MIN_SIDEBAR_WIDTH, dragStateRef.current.startWidth + delta)
      );
      setSidebarWidth(nextWidth);
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
      setIsResizing(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isResizing]);

  const handleStartResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragStateRef.current = {
      startX: e.clientX,
      startWidth: sidebarWidth,
    };
    setIsResizing(true);
  };

  const handleResizeKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const dynamicMax = getMaxSidebarWidth();
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSidebarWidth((w) => Math.min(dynamicMax, w + 20));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSidebarWidth((w) => Math.max(MIN_SIDEBAR_WIDTH, w - 20));
    }
  };

  const pageLabel =
    currentPage === 'upload'
      ? '서류 업로드'
      : currentPage === 'analysis_loading'
      ? 'LLM 분석'
      : '비용 분석 결과';

  const displayAnalysisTitle =
    analysisTitle.trim() ||
    (uploadedDocs[0]?.name ? `${uploadedDocs[0].name} 분석` : '');

  const hasAidcSpecs = Boolean(
    aidcSpecs &&
      (aidcSpecs.commencementDate ||
        aidcSpecs.usageDuration ||
        aidcSpecs.gpuSystemType ||
        aidcSpecs.gpuSystems?.some((g) => g.gpuSystemType || g.gpuCount) ||
        aidcSpecs.storageCapacity ||
        aidcSpecs.diaBandwidth ||
        aidcSpecs.marginRate)
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isSending) return;

    setLastFailedPrompt(null);
    const userMsg: PromptChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    };
    onAddMessage(userMsg);
    setInput('');
    setIsSending(true);

    try {
      const historyPayload = messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }));

      // OpenAI 채팅은 BE(/v1/chat)에서 호출한다. API 키는 BE 의 be1/.env 에만 있다. 문서 원문은 보내지 않는다.
      const res = await fetch('/v1/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          documents: uploadedDocs.map((d) => ({
            name: d.originalFileName || d.name,
            sizeBytes: d.sizeBytes,
          })),
          analysisRequest,
          requestMemo,
          aidcSpecs,
          analysisResult,
          currentPage: pageLabel,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setLastFailedPrompt(trimmed);
        onAddMessage({
          id: `err-${Date.now()}`,
          role: 'error',
          content: data.error || 'LLM 응답을 가져오는 중 오류가 발생했습니다.',
          timestamp: new Date(),
        });
        return;
      }

      onAddMessage({
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date(),
      });
    } catch (err) {
      setLastFailedPrompt(trimmed);
      onAddMessage({
        id: `err-${Date.now()}`,
        role: 'error',
        content:
          err instanceof Error
            ? `네트워크 오류: ${err.message}`
            : '서버와의 통신에 실패했습니다.',
        timestamp: new Date(),
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt(input);
    }
  };

  const handleApplyFromMessage = (msgId: string, promptContent: string, runAnalysis: boolean) => {
    onApplyRequest(promptContent, runAnalysis);
    setAppliedMessageId(msgId);
    setTimeout(() => setAppliedMessageId(null), 2000);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      {/* Messenger Sidebar Header */}
      <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-8 h-8 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
            <span
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#172033] truncate">
              AI 어시스턴트
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearMessages}
              className="p-2 text-slate-500 hover:text-[#172033] hover:bg-slate-100 rounded-[8px] transition-colors cursor-pointer"
              title="대화 내역 초기화"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 text-slate-500 hover:text-[#172033] hover:bg-slate-100 rounded-[8px] transition-colors cursor-pointer"
            title="프롬프트 창 닫기"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Title & AIDC Specs Strip */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs shrink-0 space-y-1.5">
        <div className="text-[11px] text-slate-600">
          <span className="font-semibold text-[#172033]">분석 제목:</span>{' '}
          {displayAnalysisTitle ? (
            <span className="font-medium text-slate-800">{displayAnalysisTitle}</span>
          ) : (
            <span className="text-slate-400">미입력</span>
          )}
        </div>

        {hasAidcSpecs && aidcSpecs && (
          <div className="pt-1.5 border-t border-slate-200/80 text-[11px] text-slate-600 space-y-0.5">
            <span className="font-semibold text-slate-700 block">AIDC 입력 조건</span>
            <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-slate-500">
              {aidcSpecs.commencementDate && <span>가동: {aidcSpecs.commencementDate}</span>}
              {aidcSpecs.usageDuration && <span>기간: {aidcSpecs.usageDuration}</span>}
              {(() => {
                const activeGpus =
                  aidcSpecs.gpuSystems?.filter((g) => g.gpuSystemType || g.gpuCount) ?? [];
                if (activeGpus.length > 0) {
                  return (
                    <span>
                      GPU:{' '}
                      {activeGpus
                        .map((g) =>
                          `${g.gpuSystemType || '미선택'}${g.gpuCount ? `(${g.gpuCount}개)` : ''}`
                        )
                        .join(', ')}
                    </span>
                  );
                }
                if (aidcSpecs.gpuSystemType) {
                  return (
                    <span>
                      GPU: {aidcSpecs.gpuSystemType}
                      {aidcSpecs.gpuCount ? `(${aidcSpecs.gpuCount}개)` : ''}
                    </span>
                  );
                }
                return null;
              })()}
              {aidcSpecs.storageCapacity && <span>Storage: {aidcSpecs.storageCapacity}</span>}
              {aidcSpecs.diaBandwidth && <span>DIA: {aidcSpecs.diaBandwidth}</span>}
              {aidcSpecs.marginRate && (
                <span>
                  목표 마진율:{' '}
                  {aidcSpecs.marginRate.endsWith('%')
                    ? aidcSpecs.marginRate
                    : `${aidcSpecs.marginRate}%`}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Messenger Conversation Scroll Area */}
      <ChatMessageList
        messages={messages}
        isSending={isSending}
        lastFailedPrompt={lastFailedPrompt}
        appliedMessageId={appliedMessageId}
        hasUploadedDocs={uploadedDocs.length > 0}
        messagesEndRef={messagesEndRef}
        onSendPrompt={sendPrompt}
        onApplyFromMessage={handleApplyFromMessage}
      />

      {/* Messenger Composer Dock */}
      <ChatComposer
        input={input}
        isSending={isSending}
        hasUploadedDocs={uploadedDocs.length > 0}
        onChangeInput={setInput}
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
        onApplyAndRun={(text) => {
          setInput('');
          onApplyRequest(text, true);
        }}
      />
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Left Sidebar (Horizontally Resizable, Fixed Viewport Height) */}
      <aside
        style={{ width: `${sidebarWidth}px`, maxWidth: 'calc(100vw / 3)' }}
        className="hidden lg:flex relative shrink-0 border-r border-slate-200 bg-white h-full z-20 flex-col overflow-hidden"
      >
        {sidebarContent}

        {/* Vertical Drag Handle to Resize Width */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="LLM 프롬프트 창 가로 크기 조절"
          aria-valuemin={MIN_SIDEBAR_WIDTH}
          aria-valuemax={maxSidebarWidth}
          aria-valuenow={sidebarWidth}
          tabIndex={0}
          onPointerDown={handleStartResize}
          onDoubleClick={() =>
            setSidebarWidth(Math.min(DEFAULT_SIDEBAR_WIDTH, getMaxSidebarWidth()))
          }
          onKeyDown={handleResizeKeyDown}
          title="드래그하여 프롬프트 창 가로 크기 조절 (더블클릭 시 기본 크기 복원)"
          className={`group absolute top-0 right-0 bottom-0 w-2 cursor-col-resize z-30 flex items-center justify-center transition-colors focus:outline-none ${
            isResizing ? 'bg-blue-500/20' : 'hover:bg-blue-500/10'
          }`}
        >
          <div
            className={`w-[3px] h-12 rounded-full transition-colors flex items-center justify-center ${
              isResizing
                ? 'bg-[#2563EB]'
                : 'bg-slate-300 group-hover:bg-[#2563EB]'
            }`}
          />
          <GripVertical
            className={`w-3 h-3 absolute pointer-events-none transition-opacity ${
              isResizing
                ? 'opacity-100 text-[#2563EB]'
                : 'opacity-0 group-hover:opacity-100 text-[#2563EB]'
            }`}
          />
        </div>

        {isResizing && (
          <div className="absolute top-3 right-3 z-40 px-2 py-0.5 rounded-[6px] bg-[#172033] text-white text-[10px] font-mono tabular-nums pointer-events-none shadow-sm">
            {sidebarWidth}px
          </div>
        )}
      </aside>

      {/* Mobile / Tablet Floating Launcher & Slide-over Drawer */}
      <div className="lg:hidden">
        {!mobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="fixed bottom-5 left-5 z-40 flex items-center gap-2 px-4 py-3 text-xs font-semibold text-white bg-[#172033] hover:bg-[#2563EB] rounded-[12px] shadow-lg transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
            <span>LLM 프롬프트 창</span>
          </button>
        )}

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative w-full max-w-[360px] h-full bg-white shadow-2xl z-10 flex flex-col">
              {sidebarContent}
            </aside>
          </div>
        )}
      </div>
    </>
  );
};
