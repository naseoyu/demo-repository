import React from 'react';
import { ArrowRight } from 'lucide-react';

interface LandingCtaSectionProps {
  onStartUpload: () => void;
}

export const LandingCtaSection: React.FC<LandingCtaSectionProps> = ({
  onStartUpload,
}) => {
  return (
    <section className="py-16 bg-[#172033] text-white">
      <div className="max-w-[1440px] mx-auto px-8 text-center max-w-4xl">
        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
          데이터센터 운영비 최적화를 지금 시작하세요
        </h2>
        <p className="text-slate-300 text-sm max-w-2xl mx-auto mb-8 leading-relaxed">
          운영 현황 및 비용 관련 PDF 자료를 업로드하면 25대 항목 기반의 분석과 맞춤형 예측을 제공합니다.
        </p>
        <button
          onClick={onStartUpload}
          className="inline-flex items-center gap-2 px-8 py-4 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-600 rounded-[12px] transition-colors shadow-sm cursor-pointer"
        >
          <span>PDF 문서 업로드 화면으로 이동</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
