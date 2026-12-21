import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  X,
} from 'lucide-react';
import { USER_ACCOUNT_TYPE_META, type UserAccountType } from '../../types';

interface GuestRoleSelectionModalProps {
  isOpen: boolean;
  initialType?: UserAccountType | null;
  onClose: () => void;
  onConfirm: (accountType: UserAccountType) => void;
}

export const GuestRoleSelectionModal: React.FC<GuestRoleSelectionModalProps> = ({
  isOpen,
  initialType = null,
  onClose,
  onConfirm,
}) => {
  const [selectedType, setSelectedType] = useState<UserAccountType | null>(
    initialType
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedType(initialType ?? null);
    }
  }, [isOpen, initialType]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="게스트 가입 유형 선택"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] bg-white rounded-[14px] shadow-xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#172033]">
              가입 유형 선택
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              분석 목적에 맞는 유형을 선택하면 해당 입력 화면으로 이동합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <span className="block text-xs font-semibold text-slate-700 mb-2.5">
            가입 유형 선택
          </span>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            role="radiogroup"
            aria-label="가입 유형 선택"
          >
            {(['operator', 'tenant'] as const).map((type) => {
              const meta = USER_ACCOUNT_TYPE_META[type];
              const isSelected = selectedType === type;
              const isOperatorCard = type === 'operator';
              const Icon = isOperatorCard ? Building2 : Cpu;

              const cardClasses = isOperatorCard
                ? isSelected
                  ? 'border-purple-800 bg-purple-50/70 ring-1 ring-purple-800'
                  : 'border-purple-300/80 bg-white hover:border-purple-500 hover:bg-purple-50/30'
                : isSelected
                  ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600'
                  : 'border-emerald-200/80 bg-white hover:border-emerald-400 hover:bg-emerald-50/30';

              const iconBoxClasses = isOperatorCard
                ? isSelected
                  ? 'bg-purple-800 text-white'
                  : 'bg-purple-100 text-purple-800'
                : isSelected
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-100 text-emerald-600';

              const checkClasses = isSelected
                ? isOperatorCard
                  ? 'text-purple-800'
                  : 'text-emerald-600'
                : 'text-slate-300';

              const titleColor = isOperatorCard ? 'text-purple-900' : 'text-emerald-700';
              const headingColor = isOperatorCard ? 'text-purple-800' : 'text-emerald-600';

              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedType(type)}
                  className={`w-full h-full flex flex-col justify-between text-left p-4 rounded-[12px] border transition-all cursor-pointer ${cardClasses}`}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div
                        className={`w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 transition-colors ${iconBoxClasses}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <CheckCircle2 className={`w-4 h-4 shrink-0 ${checkClasses}`} />
                    </div>
                    <div className={`text-sm font-bold leading-snug ${titleColor}`}>
                      {meta.registerTitle}
                    </div>
                    <div className={`text-xs font-semibold mt-1 leading-snug ${headingColor}`}>
                      {meta.startHeading}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {meta.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-[8px] transition-colors cursor-pointer"
          >
            취소
          </button>
          <button
            type="button"
            disabled={!selectedType}
            onClick={() => {
              if (selectedType) onConfirm(selectedType);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-[8px] transition-colors cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed ${
              selectedType === 'operator'
                ? 'bg-purple-800 hover:bg-purple-900'
                : selectedType === 'tenant'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#2563EB]'
            }`}
          >
            <span>{selectedType === 'tenant' ? '이용 요금 견적으로 이동' : '서류 업로드로 이동'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
