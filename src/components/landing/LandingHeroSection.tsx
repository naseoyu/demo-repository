import React from 'react';
import {
  ArrowRight,
  Cpu,
  BarChart3,
  TrendingDown,
  LogIn,
  LogOut,
  History,
  UserCheck,
} from 'lucide-react';
import {
  AuthUser,
  USER_ACCOUNT_TYPE_META,
} from '../../types';
import { AuthPopup } from '../auth/AuthPopup';

interface LandingHeroSectionProps {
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

export const LandingHeroSection: React.FC<LandingHeroSectionProps> = ({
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
    <section className="bg-white border-b border-slate-200 pt-20 pb-20">
      <div className="max-w-[1440px] mx-auto px-8 relative">
        <div className="max-w-3xl">
          {/* Enterprise Domain Label */}
          <div className="flex items-center gap-2 text-xs font-bold text-[#2563EB] uppercase tracking-wider mb-4">
            <span>B2B Enterprise AI Infrastructure FinOps</span>
            <span>·</span>
            <span>25대 표준 운영비 분석 체계</span>
          </div>

          {/* Main Title Required by Prompt */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#172033] leading-[1.15] text-balance">
            Smarter Data Center. <br />
            <span className="text-[#2563EB]">Better Cost Optimization.</span>
          </h1>

          {/* Description Required by Prompt */}
          <p className="mt-6 text-lg sm:text-xl text-slate-600 leading-relaxed text-balance">
            데이터센터 운영 데이터를 분석하고 AI 기반 비용 예측과 최적화 방안을 제공합니다.
          </p>

          {/* Primary Action Buttons + Login/Signup Entry */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onStartUpload}
              className="flex items-center gap-2.5 px-8 py-4 text-base font-semibold text-white bg-[#2563EB] hover:bg-blue-700 active:bg-blue-800 rounded-[12px] shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <span>분석 시작하기</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            {!authUser ? (
              <button
                type="button"
                onClick={() =>
                  isAuthPopupOpen ? onCloseAuthPopup() : onOpenAuthPopup()
                }
                className={`flex items-center gap-2 px-5 py-4 text-sm font-semibold rounded-[12px] border transition-all cursor-pointer ${
                  isAuthPopupOpen
                    ? 'bg-[#172033] text-white border-[#172033]'
                    : 'bg-white text-[#172033] border-slate-300 hover:border-[#2563EB] hover:text-[#2563EB]'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>로그인 / 회원가입</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 px-4 py-3 rounded-[12px] bg-blue-50/70 border border-blue-200/80">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
                  <UserCheck className="w-4 h-4 text-[#2563EB]" />
                  <span>
                    {authUser.username}님
                    {authUser.accountType && (
                      <>
                        <span className="font-medium text-slate-400"> · </span>
                        <span
                          className={`font-semibold ${
                            authUser.accountType === 'operator'
                              ? 'text-purple-800'
                              : 'text-emerald-600'
                          }`}
                        >
                          {USER_ACCOUNT_TYPE_META[authUser.accountType].shortLabel}
                        </span>
                      </>
                    )}
                  </span>
                </div>
                {savedHistoryCount > 0 && (
                  <button
                    type="button"
                    onClick={onViewSavedResults}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-[8px] transition-colors cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>저장된 분석 보기 ({savedHistoryCount}건)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-600 bg-white border border-slate-200 rounded-[8px] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>로그아웃</span>
                </button>
              </div>
            )}
          </div>

          {/* 3 Secondary Explanations Required by Prompt */}
          <div className="mt-12 pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-[8px] bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#172033]">데이터센터 운영비 분석</h4>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  전력료, 전용회선, 용수, 감가상각비 등 25대 기본 비용을 정밀 산정합니다.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-[8px] bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#172033]">AI 기반 비용 예측</h4>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  IT 부하 증설 및 전력 단가 변동에 따른 중장기 운영비 시나리오를 예측합니다.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-[8px] bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <TrendingDown className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#172033]">비용 최적화 및 운영 효율 개선</h4>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  유휴 자원 회수, PUE 개선, 액체냉각 최적화 등 실행 가능한 로드맵을 제안합니다.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right-side compact Login / Signup Popup */}
        {!authUser && (
          <AuthPopup
            isOpen={isAuthPopupOpen}
            onClose={onCloseAuthPopup}
            onAuthSuccess={onAuthSuccess}
          />
        )}
      </div>
    </section>
  );
};
