import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const DataIntegrityNotice: React.FC = () => {
  return (
    <div className="mb-8 p-5 rounded-[12px] bg-white border border-slate-200">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-[8px] bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#172033] mb-1">
            기업용 B2B 비용 분류 및 조건부 입력 원칙 준수 안내
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            본 대시보드는 실제 데이터센터 운영비의 오차를 방지하기 위해{' '}
            <strong>고정비, 사용량 연동 비용, 자산 감가상각비, 조건부 입력 비용</strong>을 분리하여 산정합니다.
            입력되지 않은 조건부 비용 항목은 임의로 0원 처리하지 않고{' '}
            <strong className="text-slate-800">[미입력 또는 산정 제외]</strong> 상태로 독립 표시됩니다.
          </p>
        </div>
      </div>
    </div>
  );
};
