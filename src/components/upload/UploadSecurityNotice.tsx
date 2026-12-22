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
          <strong>지원 양식</strong> 구축자용 표준 XLSX 파일 한 개만 업로드할 수 있습니다. 기본설정 5행 또는 10행과 비용 25개 항목을 유지해 주세요. PDF와 CSV는 지원하지 않습니다.
        </li>
        <li>
          <strong>기밀 정보 보호:</strong> 계좌번호, 담당자 개인 연락처 등 불필요한 식별정보는 마스킹 후 업로드해 주십시오.
        </li>
      </ul>
    </div>
  );
};
