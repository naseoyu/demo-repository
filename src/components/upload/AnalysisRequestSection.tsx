import React from 'react';
import { MessageSquareText } from 'lucide-react';

const REQUEST_EXAMPLES = [
  '3년치 데이터만 추려서 비용 추이를 분석해줘',
  '이 문서에서 전력료와 냉각 비용 중점으로 분석해줘',
  '감가상각비를 제외하고 실제 현금 유출 운영비(OPEX) 위주로 정리해줘',
  '업로드한 여러 문서의 전력 단가 및 외주용역비 차이를 비교해줘',
];

interface AnalysisRequestSectionProps {
  analysisRequest: string;
  onChangeAnalysisRequest: (value: string) => void;
  onApplyExample: (example: string) => void;
}

export const AnalysisRequestSection: React.FC<AnalysisRequestSectionProps> = ({
  analysisRequest,
  onChangeAnalysisRequest,
  onApplyExample,
}) => {
  return (
    <div className="card-enterprise p-6 sm:p-8 mb-8 bg-white">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-9 h-9 rounded-[10px] bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
          <MessageSquareText className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#172033]">
            맞춤 분석 요청 사항 입력
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            업로드한 서류에서 어떤 기간이나 비용 항목을 중점적으로 볼지 자유롭게 지시하세요. 좌측 프롬프트 창에서도 언제든 수정·질문할 수 있습니다.
          </p>
        </div>
      </div>

      {/* Free-text Request Input */}
      <div className="mb-4">
        <label
          htmlFor="analysis-request-input"
          className="block text-xs font-semibold text-slate-700 mb-2"
        >
          상세 분석 요청 내용 (프롬프트)
        </label>
        <textarea
          id="analysis-request-input"
          value={analysisRequest}
          onChange={(e) => onChangeAnalysisRequest(e.target.value)}
          rows={3}
          placeholder="예: 업로드한 서류에서 최근 3년치만 추출해 분석하고, 특히 전력료와 냉각 비용 절감 방안을 중점적으로 정리해줘."
          className="w-full px-4 py-3 text-sm text-[#172033] bg-slate-50 border border-slate-200 rounded-[10px] focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-slate-400 leading-relaxed"
        />
      </div>

      {/* Quick Request Examples */}
      <div>
        <span className="block text-[11px] font-semibold text-slate-500 mb-2">
          자주 사용하는 요청 예시 클릭하여 추가
        </span>
        <div className="flex flex-wrap gap-2">
          {REQUEST_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onApplyExample(ex)}
              className="px-3 py-1.5 text-xs text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-[#2563EB] border border-slate-200 hover:border-blue-200 rounded-[8px] transition-colors cursor-pointer text-left"
            >
              + {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
