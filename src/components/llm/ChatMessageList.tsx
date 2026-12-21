import React from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  RefreshCw,
  Sparkles,
  User,
} from 'lucide-react';
import type { PromptChatMessage } from '../../types';

const QUICK_PROMPTS = [
  '3년치 데이터만 추려서 비용 추이를 분석해줘',
  '전력료와 냉각 비용 중점으로 절감 포인트를 알려줘',
  '감가상각비 제외 실질 운영비(OPEX)만 요약해줘',
  '업로드한 서류들의 주요 비용 항목을 비교해줘',
];

function formatMessageTime(ts: Date | string) {
  const d = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateDivider(ts: Date | string) {
  const d = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(d.getTime())) return '오늘';
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isToday) return '오늘';
  return d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

interface ChatMessageListProps {
  messages: PromptChatMessage[];
  isSending: boolean;
  lastFailedPrompt: string | null;
  appliedMessageId: string | null;
  hasUploadedDocs: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  onSendPrompt: (promptText: string) => void;
  onApplyFromMessage: (msgId: string, promptContent: string, runAnalysis: boolean) => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  isSending,
  lastFailedPrompt,
  appliedMessageId,
  hasUploadedDocs,
  messagesEndRef,
  onSendPrompt,
  onApplyFromMessage,
}) => {
  const getPrecedingUserPrompt = (index: number): string | null => {
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        return messages[i].content;
      }
    }
    return null;
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-100/70 space-y-3">
      {messages.length === 0 ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[10px] font-medium text-slate-400">오늘</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Initial Assistant Welcome Bubble */}
          <div className="flex items-start gap-2">
            <div className="w-7 h-7 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <span className="block text-[11px] font-semibold text-slate-600">
                AI 어시스턴트
              </span>
              <div className="inline-block max-w-[92%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white border border-slate-200 text-xs text-[#172033] leading-relaxed shadow-xs">
                <p className="font-semibold mb-1">
                  무엇을 분석해 드릴까요?
                </p>
                <p className="text-slate-600">
                  서류 업로드, LLM 분석, 비용 분석 결과 어느 화면에서든 원하는 기간이나 비용 항목 조건을 메신저처럼 질문하거나 지시해 주세요.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Reply Prompts */}
          <div className="pl-9 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500">
              빠른 질문 선택
            </p>
            <div className="space-y-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSendPrompt(q)}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 bg-white border border-slate-200 rounded-xl hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer leading-snug shadow-2xs"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {messages.map((msg, idx) => {
            const prevMsg = idx > 0 ? messages[idx - 1] : null;
            const currentDateLabel = formatDateDivider(msg.timestamp);
            const prevDateLabel = prevMsg ? formatDateDivider(prevMsg.timestamp) : null;
            const showDateDivider = idx === 0 || currentDateLabel !== prevDateLabel;
            const isConsecutiveSameRole =
              !showDateDivider && prevMsg?.role === msg.role;
            const timeLabel = formatMessageTime(msg.timestamp);

            const dateDividerEl = showDateDivider ? (
              <div className="flex items-center gap-3 py-1">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-[10px] font-medium text-slate-400">
                  {currentDateLabel}
                </span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>
            ) : null;

            if (msg.role === 'user') {
              return (
                <React.Fragment key={msg.id}>
                  {dateDividerEl}
                  <div
                    className={`flex justify-end items-start gap-2 ${
                      isConsecutiveSameRole ? 'mt-1' : 'mt-3'
                    }`}
                  >
                    <div className="min-w-0 flex-1 flex flex-col items-end">
                      {!isConsecutiveSameRole && (
                        <span className="text-[11px] font-semibold text-slate-600 mb-1 pr-0.5">
                          나
                        </span>
                      )}
                      <div className="flex items-end justify-end gap-1.5 max-w-full">
                        {timeLabel && (
                          <span className="text-[10px] text-slate-400 tabular-nums shrink-0 pb-0.5">
                            {timeLabel}
                          </span>
                        )}
                        <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tr-sm bg-[#2563EB] text-white text-xs leading-relaxed whitespace-pre-wrap break-words shadow-xs">
                          {msg.content}
                        </div>
                      </div>
                    </div>
                    {!isConsecutiveSameRole ? (
                      <div className="w-7 h-7 rounded-full bg-[#172033] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    ) : (
                      <div className="w-7 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                </React.Fragment>
              );
            }

            if (msg.role === 'error') {
              return (
                <React.Fragment key={msg.id}>
                  {dateDividerEl}
                  <div
                    className={`flex items-start gap-2 ${
                      isConsecutiveSameRole ? 'mt-1' : 'mt-3'
                    }`}
                  >
                    {!isConsecutiveSameRole ? (
                      <div className="w-7 h-7 rounded-full bg-red-100 border border-red-200 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertCircle className="w-3.5 h-3.5" />
                      </div>
                    ) : (
                      <div className="w-7 shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0 flex-1">
                      {!isConsecutiveSameRole && (
                        <span className="block text-[11px] font-semibold text-red-700 mb-1">
                          시스템 안내
                        </span>
                      )}
                      <div className="flex items-end gap-1.5 max-w-full">
                        <div className="max-w-[88%] p-3 rounded-2xl rounded-tl-sm bg-red-50 border border-red-200 text-xs text-red-700 space-y-2 shadow-xs">
                          <p className="leading-relaxed break-words">{msg.content}</p>
                          {lastFailedPrompt && (
                            <button
                              type="button"
                              onClick={() => onSendPrompt(lastFailedPrompt)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-red-700 bg-white border border-red-200 rounded-[6px] hover:bg-red-100/50 transition-colors cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>다시 시도</span>
                            </button>
                          )}
                        </div>
                        {timeLabel && (
                          <span className="text-[10px] text-slate-400 tabular-nums shrink-0 pb-0.5">
                            {timeLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </React.Fragment>
              );
            }

            const precedingPrompt = getPrecedingUserPrompt(idx);
            const isApplied = appliedMessageId === msg.id;

            return (
              <React.Fragment key={msg.id}>
                {dateDividerEl}
                <div
                  className={`flex items-start gap-2 ${
                    isConsecutiveSameRole ? 'mt-1' : 'mt-3'
                  }`}
                >
                  {!isConsecutiveSameRole ? (
                    <div className="w-7 h-7 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div className="w-7 shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {!isConsecutiveSameRole && (
                      <span className="block text-[11px] font-semibold text-slate-600 pl-0.5">
                        AI 어시스턴트
                      </span>
                    )}
                    <div className="flex items-end gap-1.5 max-w-full">
                      <div className="max-w-[88%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white border border-slate-200 text-xs text-[#172033] leading-relaxed whitespace-pre-wrap break-words shadow-xs">
                        {msg.content}
                      </div>
                      {timeLabel && (
                        <span className="text-[10px] text-slate-400 tabular-nums shrink-0 pb-0.5">
                          {timeLabel}
                        </span>
                      )}
                    </div>
                    {precedingPrompt && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onApplyFromMessage(msg.id, precedingPrompt, false)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-white border border-slate-200 rounded-[6px] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {isApplied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>반영됨</span>
                            </>
                          ) : (
                            <span>분석 요청사항에 반영</span>
                          )}
                        </button>
                        {hasUploadedDocs && (
                          <button
                            type="button"
                            onClick={() =>
                              onApplyFromMessage(msg.id, precedingPrompt, true)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#2563EB] bg-blue-50 border border-blue-200 rounded-[6px] hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>이 조건으로 재분석</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </React.Fragment>
            );
          })}

          {isSending && (
            <div className="flex items-start gap-2 mt-3">
              <div className="w-7 h-7 rounded-full bg-blue-50 border border-blue-200 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <span className="block text-[11px] font-semibold text-slate-600 pl-0.5">
                  AI 어시스턴트
                </span>
                <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white border border-slate-200 text-xs text-slate-500 shadow-xs">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce"
                      style={{ animationDelay: '0ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce"
                      style={{ animationDelay: '150ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce"
                      style={{ animationDelay: '300ms' }}
                    />
                  </span>
                  <span>응답 작성 중...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  );
};
