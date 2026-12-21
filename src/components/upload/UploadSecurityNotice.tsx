import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const UploadSecurityNotice: React.FC = () => {
  return (
    <div className="card-enterprise p-6 mb-8 bg-white text-xs text-slate-600 space-y-2.5">
      <div className="flex items-center gap-2 font-bold text-[#172033] text-sm">
        <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
        <span>파일 업로드 및 개인정보·기밀정보 주의사항</span>
      </div>
      <ul className="space-y-1 text-slate-600 pl-5 list-disc leading-relaxed">
        <li>
          <strong>다중 PDF 교차 분석 지원:</strong> 전력 청구서, 유지보수 계약서, 감가상각 내역서 등 여러 서류를 동시에 올리면 요청 조건에 맞춰 통합 분석합니다.
        </li>
        <li>
          <strong>기밀 정보 보호:</strong> 계좌번호, 담당자 개인 연락처 등 불필요한 식별정보는 마스킹 후 업로드해 주십시오.
        </li>
      </ul>
    </div>
  );
};
