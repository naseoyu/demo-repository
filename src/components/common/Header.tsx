import React, { useState, useRef, useEffect } from 'react';
import {
  AnalysisHistoryEntry,
  AuthUser,
  ServicePage,
  UserAccountType,
} from '../../types';
import { Server, ArrowRight } from 'lucide-react';
import { HeaderProfileMenu } from './HeaderProfileMenu';

interface HeaderProps {
  currentPage: ServicePage;
  onNavigate: (page: ServicePage) => void;
  uploadedCount?: number;
  authUser: AuthUser | null;
  guestAccountType?: UserAccountType | null;
  analysisHistory?: AnalysisHistoryEntry[];
  onSelectHistoryEntry?: (entryId: string) => void;
  onViewSavedResults?: () => void;
  onSelectAccountType?: (accountType: UserAccountType) => void;
  onLogout: () => void;
  onOpenAuth?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  authUser,
  guestAccountType = null,
  analysisHistory = [],
  onSelectHistoryEntry,
  onViewSavedResults,
  onSelectAccountType,
  onLogout,
  onOpenAuth,
}) => {
  const isTenant = (authUser ? authUser.accountType : guestAccountType) === 'tenant';
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsProfileMenuOpen(false);
  }, [authUser, currentPage]);

  useEffect(() => {
    if (!isProfileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setIsProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isProfileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-[1600px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark (Single-line) */}
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 text-left group hover:opacity-90 shrink-0 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-[8px] bg-[#172033] flex items-center justify-center text-white group-hover:bg-[#2563EB] transition-colors shrink-0">
            <Server className="w-4 h-4 text-white" />
          </div>
          <span className="text-base font-bold tracking-tight text-[#172033] whitespace-nowrap shrink-0">
            AI Data Center Cost Intelligence
          </span>
        </button>

        {/* Zone 2: Concise Single-Line Navigation */}
        <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2563EB] hover:underline underline-offset-4 cursor-pointer ${
              currentPage === 'landing' ? 'text-[#2563EB] font-bold' : 'text-slate-600'
            }`}
          >
            서비스 소개
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2563EB] hover:underline underline-offset-4 cursor-pointer ${
              currentPage === 'upload' ? 'text-[#2563EB] font-bold' : 'text-slate-600'
            }`}
          >
            {isTenant ? '이용 조건 입력' : '서류 업로드'}
          </button>
          {!isTenant && <button
            type="button"
            onClick={() => onNavigate('analysis_loading')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2563EB] hover:underline underline-offset-4 cursor-pointer ${
              currentPage === 'analysis_loading'
                ? 'text-[#2563EB] font-bold'
                : 'text-slate-600'
            }`}
          >
            LLM 분석
          </button>}
          <button
            type="button"
            onClick={() => onNavigate('dashboard_preview')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2563EB] hover:underline underline-offset-4 cursor-pointer ${
              currentPage === 'dashboard_preview'
                ? 'text-[#2563EB] font-bold'
                : 'text-slate-600'
            }`}
          >
            비용 분석 결과
          </button>
        </nav>

        {/* Zone 3: Primary Action + Compact Top-Right Account Indicator */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="hidden sm:flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {currentPage === 'dashboard_preview' ? (isTenant ? '이용 조건 수정' : '새 서류 업로드') : '분석 시작하기'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1.5 pl-2.5 border-l border-slate-200">
            <HeaderProfileMenu
              profileMenuRef={profileMenuRef}
              isProfileMenuOpen={isProfileMenuOpen}
              onToggleProfileMenu={() => setIsProfileMenuOpen((v) => !v)}
              onCloseProfileMenu={() => setIsProfileMenuOpen(false)}
              authUser={authUser}
              guestAccountType={guestAccountType}
              analysisHistory={analysisHistory}
              onNavigate={onNavigate}
              onSelectHistoryEntry={onSelectHistoryEntry}
              onViewSavedResults={onViewSavedResults}
              onSelectAccountType={onSelectAccountType}
              onLogout={onLogout}
              onOpenAuth={onOpenAuth}
            />
          </div>
        </div>
      </div>
    </header>
  );
};
