import React from 'react';
import { CornerDownLeft, Loader2, Send } from 'lucide-react';

interface ChatComposerProps {
  input: string;
  isSending: boolean;
  hasUploadedDocs: boolean;
  onChangeInput: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onApplyAndRun: (text: string) => void;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  input,
  isSending,
  hasUploadedDocs,
  onChangeInput,
  onSubmit,
  onKeyDown,
  onApplyAndRun,
}) => {
  return (
    <form
      onSubmit={onSubmit}
      className="p-3.5 border-t border-slate-200 bg-white shrink-0 space-y-2"
    >
      <div className="relative">
        <textarea
          value={input}
          onChange={(e) => onChangeInput(e.target.value)}
          onKeyDown={onKeyDown}
          rows={2}
          placeholder="메시지를 입력하세요... (예: 3년치만 분석해줘)"
          className="w-full px-3.5 py-2.5 text-xs text-[#172033] bg-slate-50 border border-slate-200 rounded-xl resize-none focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-slate-400 leading-relaxed"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400 flex items-center gap-1">
          <CornerDownLeft className="w-3 h-3" />
          <span>Enter 전송 · Shift+Enter 줄바꿈</span>
        </span>

        <div className="flex items-center gap-1.5">
          {input.trim() && hasUploadedDocs && (
            <button
              type="button"
              onClick={() => {
                const text = input.trim();
                onApplyAndRun(text);
              }}
              className="px-3 py-1.5 text-[11px] font-semibold text-[#2563EB] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="입력한 프롬프트를 분석 요청사항으로 적용하고 전체 분석을 실행합니다"
            >
              맞춤 분석 실행
            </button>
          )}
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-[8px] transition-colors whitespace-nowrap shrink-0 ${
              input.trim() && !isSending
                ? 'bg-[#2563EB] text-white hover:bg-blue-700 cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {isSending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>전송</span>
          </button>
        </div>
      </div>
    </form>
  );
};
