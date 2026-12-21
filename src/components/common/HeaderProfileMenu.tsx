import React from 'react';
import {
  ArrowRight,
  User,
  LogOut,
  ChevronDown,
  History,
  FileText,
  PlusCircle,
  Building2,
  Cpu,
} from 'lucide-react';
import {
  AnalysisHistoryEntry,
  AuthUser,
  ServicePage,
  USER_ACCOUNT_TYPE_META,
  UserAccountType,
} from '../../types';

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

interface HeaderProfileMenuProps {
  profileMenuRef: React.RefObject<HTMLDivElement | null>;
  isProfileMenuOpen: boolean;
  onToggleProfileMenu: () => void;
  onCloseProfileMenu: () => void;
  authUser: AuthUser | null;
  guestAccountType: UserAccountType | null;
  analysisHistory: AnalysisHistoryEntry[];
  onNavigate: (page: ServicePage) => void;
  onSelectHistoryEntry?: (entryId: string) => void;
  onViewSavedResults?: () => void;
  onSelectAccountType?: (accountType: UserAccountType) => void;
  onLogout: () => void;
  onOpenAuth?: () => void;
}

export const HeaderProfileMenu: React.FC<HeaderProfileMenuProps> = ({
  profileMenuRef,
  isProfileMenuOpen,
  onToggleProfileMenu,
  onCloseProfileMenu,
  authUser,
  guestAccountType,
  analysisHistory,
  onNavigate,
  onSelectHistoryEntry,
  onViewSavedResults,
  onSelectAccountType,
  onLogout,
  onOpenAuth,
}) => {
  if (!authUser) {
    return (
      <button
        type="button"
        onClick={() => {
          if (onOpenAuth) {
            onOpenAuth();
          } else {
            onNavigate('landing');
          }
        }}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-xs font-medium text-slate-600 transition-colors whitespace-nowrap cursor-pointer"
        title="로그인 또는 회원가입하기"
      >
        <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <span>
          Guest님
          {guestAccountType && (
            <>
              <span className="font-normal text-slate-400"> · </span>
              <span
                className={`font-semibold ${
                  guestAccountType === 'operator'
                    ? 'text-purple-800'
                    : 'text-emerald-600'
                }`}
              >
                {USER_ACCOUNT_TYPE_META[guestAccountType].shortLabel}
              </span>
            </>
          )}
        </span>
      </button>
    );
  }

  const typeMeta = authUser.accountType
    ? USER_ACCOUNT_TYPE_META[authUser.accountType]
    : null;
  const RoleIcon =
    authUser.accountType === 'operator'
      ? Building2
      : authUser.accountType === 'tenant'
        ? Cpu
        : User;

  return (
    <div ref={profileMenuRef} className="relative flex items-center gap-1.5">
      <button
        type="button"
        onClick={onToggleProfileMenu}
        aria-expanded={isProfileMenuOpen}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          isProfileMenuOpen
            ? 'bg-[#2563EB] text-white border-[#2563EB]'
            : 'bg-blue-50/80 hover:bg-blue-100/80 border-blue-200/80 text-[#172033]'
        }`}
        title="내 프로필 및 저장된 비용 분석 결과 보기"
      >
        <RoleIcon
          className={`w-3.5 h-3.5 shrink-0 ${
            isProfileMenuOpen
              ? 'text-white'
              : authUser.accountType === 'tenant'
                ? 'text-emerald-600'
                : 'text-[#2563EB]'
          }`}
        />
        <span className="max-w-[110px] truncate">{authUser.username}님</span>
        {typeMeta && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
            <span
              className={
                isProfileMenuOpen ? 'text-blue-200' : 'text-slate-400'
              }
            >
              ·
            </span>
            <span
              className={
                isProfileMenuOpen
                  ? authUser.accountType === 'operator'
                    ? 'text-purple-200'
                    : 'text-emerald-200'
                  : authUser.accountType === 'operator'
                    ? 'text-purple-800'
                    : 'text-emerald-600'
              }
            >
              {typeMeta.shortLabel}
            </span>
          </span>
        )}
        <ChevronDown
          className={`w-3 h-3 shrink-0 transition-transform ${
            isProfileMenuOpen ? 'rotate-180 text-white' : 'text-slate-500'
          }`}
        />
      </button>

      <button
        type="button"
        onClick={onLogout}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-600 bg-white hover:bg-red-50/70 border border-slate-200 hover:border-red-200 rounded-[8px] transition-colors whitespace-nowrap cursor-pointer"
        title="로그아웃"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>로그아웃</span>
      </button>

      {/* Profile Dropdown: Saved Cost Analysis Results */}
      {isProfileMenuOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-[12px] shadow-xl overflow-hidden z-50">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#172033] truncate">
                {authUser.username}님
                {typeMeta && (
                  <>
                    <span className="font-medium text-slate-400"> · </span>
                    <span
                      className={`font-semibold ${
                        authUser.accountType === 'operator'
                          ? 'text-purple-800'
                          : 'text-emerald-600'
                      }`}
                    >
                      {typeMeta.shortLabel}
                    </span>
                  </>
                )}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {typeMeta ? `${typeMeta.startHeading} · ` : ''}
                저장된 분석 {analysisHistory.length}건
              </div>
            </div>
            <History className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          </div>

          {!authUser.accountType && onSelectAccountType && (
            <div className="px-4 py-2.5 bg-blue-50/50 border-b border-slate-200 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-700">
                계정 이용 유형을 선택해 주세요
              </div>
              <div className="flex flex-col gap-1.5">
                {(['operator', 'tenant'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onSelectAccountType(t)}
                    className="w-full text-left px-2.5 py-1.5 text-[11px] font-semibold text-[#172033] bg-white hover:bg-blue-50 border border-slate-200 hover:border-[#2563EB] rounded-[6px] transition-colors cursor-pointer"
                  >
                    {USER_ACCOUNT_TYPE_META[t].shortLabel}
                  </button>
                ))}
              </div>
            </div>
          )}

          {analysisHistory.length === 0 ? (
            <div className="p-4 text-center space-y-2.5">
              <p className="text-xs text-slate-500">
                아직 저장된 비용 분석 결과가 없습니다.
              </p>
              <button
                type="button"
                onClick={() => {
                  onCloseProfileMenu();
                  onNavigate('upload');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-[8px] transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>새 분석 시작하기</span>
              </button>
            </div>
          ) : (
            <>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {[...analysisHistory].reverse().map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onCloseProfileMenu();
                      onSelectHistoryEntry?.(entry.id);
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-blue-50/60 transition-colors flex items-start gap-2.5 cursor-pointer"
                  >
                    <span className="px-1.5 py-0.5 rounded-[5px] bg-[#172033] text-white font-mono text-[10px] font-bold tabular-nums shrink-0 mt-0.5">
                      {String(entry.sequenceNumber).padStart(3, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#172033] truncate">
                        {entry.title}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {entry.documents.length > 0
                            ? `${entry.documents.length}건`
                            : entry.result?.modelUsed?.startsWith('tenant')
                              ? '이용 견적'
                              : '0건'}
                        </span>
                        {entry.createdAt && (
                          <span>{formatShortDate(entry.createdAt)}</span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="p-2.5 bg-slate-50 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    onCloseProfileMenu();
                    if (onViewSavedResults) {
                      onViewSavedResults();
                    } else {
                      onNavigate('dashboard_preview');
                    }
                  }}
                  className="w-full py-2 px-3 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-[8px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>비용 분석 결과 대시보드로 이동</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
