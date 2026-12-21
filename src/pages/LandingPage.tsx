import React from 'react';
import { AuthUser } from '../types';
import { CostCategoryTaxonomy } from '../components/cost/CostCategoryTaxonomy';
import { GpuSystemOverviewSection } from '../components/cost/GpuSystemOverviewSection';
import { GpuSpecGlossaryCard } from '../components/cost/GpuSpecGlossaryCard';
import { LandingHeroSection } from '../components/landing/LandingHeroSection';
import { LandingCtaSection } from '../components/landing/LandingCtaSection';

interface LandingPageProps {
  onStartUpload: () => void;
  authUser: AuthUser | null;
  savedHistoryCount: number;
  isAuthPopupOpen: boolean;
  onOpenAuthPopup: () => void;
  onCloseAuthPopup: () => void;
  onAuthSuccess?: (user: AuthUser) => void;
  onLogout: () => void;
  onViewSavedResults: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartUpload,
  authUser,
  savedHistoryCount,
  isAuthPopupOpen,
  onOpenAuthPopup,
  onCloseAuthPopup,
  onAuthSuccess,
  onLogout,
  onViewSavedResults,
}) => {
  return (
    <div className="w-full">
      {/* Hero Section (서비스 소개) */}
      <LandingHeroSection
        onStartUpload={onStartUpload}
        authUser={authUser}
        savedHistoryCount={savedHistoryCount}
        isAuthPopupOpen={isAuthPopupOpen}
        onOpenAuthPopup={onOpenAuthPopup}
        onCloseAuthPopup={onCloseAuthPopup}
        onAuthSuccess={onAuthSuccess}
        onLogout={onLogout}
        onViewSavedResults={onViewSavedResults}
      />

      {/* 25 Core Cost Taxonomy Overview Section */}
      <section className="py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-8">
          <div className="max-w-3xl mb-12">
            <div className="text-xs font-bold text-[#2563EB] uppercase tracking-wider mb-2">
              Cost Intelligence Framework
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172033] tracking-tight">
              데이터센터 25대 핵심 비용 분석 체계
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              고정비, 사용량 연동 비용, 자산 감가상각비를 엄격히 분류하여 투명하고 오차 없는 재무 모델을 제공합니다.
            </p>
          </div>

          {/* Interactive Cost Taxonomy Component */}
          <CostCategoryTaxonomy />
        </div>
      </section>

      {/* GPU System Hardware Specifications Section */}
      <section className="py-20 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-8">
          <div className="mb-10">
            <div className="text-xs font-bold text-[#2563EB] uppercase tracking-wider mb-2">
              Supported GPU System Architecture
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172033] tracking-tight">
              지원 GPU 시스템 12종 표준 하드웨어 사양
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed break-keep xl:whitespace-nowrap">
              NVIDIA DGX 및 OEM HGX 12종 시스템의 주요 사양, 연산 구성, VRAM, HBM·NVLink 대역폭, 네트워크, 스토리지 구조, TDP, 시스템/랙 IT 전력 및 권장 냉각 방식을 비교 확인할 수 있습니다.
            </p>
          </div>

          <GpuSystemOverviewSection />
          <GpuSpecGlossaryCard />
        </div>
      </section>

      {/* Enterprise Reliability Strip */}
      <LandingCtaSection onStartUpload={onStartUpload} />
    </div>
  );
};
