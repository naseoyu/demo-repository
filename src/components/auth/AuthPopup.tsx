import React, { useState, useEffect, useRef } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  X,
  LogIn,
  UserPlus,
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Building2,
  Cpu,
  CheckCircle2,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
  ensureUserProfile,
  setPendingRegistrationProfile,
  usernameToAuthEmail,
} from '../../services/firebasePersistence';

import {
  USER_ACCOUNT_TYPE_META,
  type AuthUser,
  type UserAccountType,
} from '../../types';

interface AuthPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess?: (user: AuthUser) => void;
}

type AuthMode = 'login' | 'register';

function mapFirebaseAuthError(err: unknown, mode: AuthMode): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'auth/email-already-in-use') {
    return '이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password'
  ) {
    return '아이디 또는 비밀번호가 올바르지 않습니다.';
  }
  if (code === 'auth/weak-password') {
    return '비밀번호는 6자 이상으로 입력해 주세요.';
  }
  if (code === 'auth/too-many-requests') {
    return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  }
  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/admin-restricted-operation'
  ) {
    return 'Firebase 콘솔의 Authentication > Sign-in method에서 "이메일/비밀번호" 로그인을 먼저 활성화해 주세요.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return mode === 'login'
    ? '로그인에 실패했습니다.'
    : '회원가입에 실패했습니다.';
}

export const AuthPopup: React.FC<AuthPopupProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [accountType, setAccountType] = useState<UserAccountType | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const usernameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setTimeout(() => usernameInputRef.current?.focus(), 40);
    }
  }, [isOpen, mode]);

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

  const handleSwitchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setPasswordConfirm('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'register' && !accountType) {
      setErrorMsg('구축·운영자 가입 또는 GPU·센터 이용자 가입 중 하나를 선택해 주세요.');
      return;
    }

    const trimmedId = username.trim();
    if (trimmedId.length < 2 || trimmedId.length > 30) {
      setErrorMsg('아이디는 2자 이상 30자 이하로 입력해 주세요.');
      return;
    }
    if (!/^[a-zA-Z0-9가-힣._-]+$/.test(trimmedId)) {
      setErrorMsg('아이디는 영문, 숫자, 한글, _, ., - 만 사용할 수 있습니다.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('비밀번호는 6자 이상 입력해 주세요.');
      return;
    }
    if (mode === 'register' && password !== passwordConfirm) {
      setErrorMsg('비밀번호가 일치하지 않습니다.');
      return;
    }

    setIsSubmitting(true);
    try {
      const syntheticEmail = await usernameToAuthEmail(trimmedId);
      let profile: AuthUser;
      if (mode === 'register' && accountType) {
        setPendingRegistrationProfile(syntheticEmail, trimmedId, accountType);
        const cred = await createUserWithEmailAndPassword(
          auth,
          syntheticEmail,
          password
        );
        await updateProfile(cred.user, { displayName: trimmedId });
        profile = await ensureUserProfile(cred.user, trimmedId, accountType);
      } else {
        const cred = await signInWithEmailAndPassword(
          auth,
          syntheticEmail,
          password
        );
        profile = await ensureUserProfile(cred.user, trimmedId);
      }

      setAccountType(null);
      setUsername('');
      setPassword('');
      setPasswordConfirm('');
      setIsSubmitting(false);
      onAuthSuccess?.(profile);
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err, mode));
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={mode === 'login' ? '로그인 팝업' : '회원가입 팝업'}
      className={`fixed top-20 right-4 sm:right-8 lg:absolute lg:top-0 lg:right-8 z-50 w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-[12px] shadow-xl overflow-hidden ${
        mode === 'register' ? 'sm:w-[480px]' : 'sm:w-[360px]'
      }`}
    >
      {/* Header */}
      <div className="px-5 py-4 bg-[#172033] text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {mode === 'login' ? (
            <LogIn className="w-4 h-4 text-blue-400 shrink-0" />
          ) : (
            <UserPlus className="w-4 h-4 text-blue-400 shrink-0" />
          )}
          <div>
            <h3 className="text-sm font-bold leading-tight">
              {mode === 'login' ? '계정 로그인' : '간편 회원가입'}
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              분석 결과를 계정에 영구 저장하고 다시 조회할 수 있습니다
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="로그인 창 닫기"
          className="p-1 text-slate-300 hover:text-white rounded-[6px] hover:bg-slate-700/60 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
        <button
          type="button"
          onClick={() => handleSwitchMode('login')}
          className={`py-2.5 transition-colors cursor-pointer ${
            mode === 'login'
              ? 'bg-white text-[#2563EB] border-b-2 border-[#2563EB]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          로그인
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode('register')}
          className={`py-2.5 transition-colors cursor-pointer ${
            mode === 'register'
              ? 'bg-white text-[#2563EB] border-b-2 border-[#2563EB]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          회원가입
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
        {mode === 'register' && (
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              가입 유형 선택
            </span>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="가입 유형 선택">
              {(['operator', 'tenant'] as const).map((type) => {
                const meta = USER_ACCOUNT_TYPE_META[type];
                const isSelected = accountType === type;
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
                    disabled={isSubmitting}
                    onClick={() => setAccountType(type)}
                    className={`w-full h-full flex flex-col justify-between text-left p-3 rounded-[10px] border transition-all cursor-pointer disabled:opacity-60 ${cardClasses}`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-1.5 mb-2">
                        <div
                          className={`w-6 h-6 rounded-[6px] flex items-center justify-center shrink-0 transition-colors ${iconBoxClasses}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${checkClasses}`}
                        />
                      </div>
                      <div className={`text-xs font-bold leading-snug ${titleColor}`}>
                        {meta.registerTitle}
                      </div>
                      <div className={`text-[11px] font-semibold mt-0.5 leading-snug ${headingColor}`}>
                        {meta.startHeading}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1.5 leading-snug">
                      {meta.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="auth-username"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            아이디
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={usernameInputRef}
              id="auth-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="아이디 입력 (2~30자)"
              autoComplete="username"
              disabled={isSubmitting}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-[8px] text-[#172033] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] transition-colors"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            비밀번호
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호 입력 (6자 이상)"
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
              disabled={isSubmitting}
              className="w-full pl-9 pr-9 py-2 text-xs bg-slate-50 border border-slate-300 rounded-[8px] text-[#172033] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {mode === 'register' && (
          <div>
            <label
              htmlFor="auth-password-confirm"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              비밀번호 확인
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password-confirm"
                type={showPassword ? 'text' : 'password'}
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="비밀번호 다시 입력"
                autoComplete="new-password"
                disabled={isSubmitting}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-[8px] text-[#172033] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] transition-colors"
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-2.5 rounded-[8px] bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="leading-snug">{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className={`w-full py-2.5 px-4 text-xs font-semibold text-white rounded-[8px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed ${
            mode === 'register' && accountType === 'operator'
              ? 'bg-purple-800 hover:bg-purple-900'
              : mode === 'register' && accountType === 'tenant'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-[#2563EB] hover:bg-blue-700'
          }`}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>처리 중...</span>
            </>
          ) : (
            <span>{mode === 'login' ? '로그인' : '회원가입 완료'}</span>
          )}
        </button>

        <div className="pt-1 text-center text-[11px] text-slate-500">
          {mode === 'login' ? (
            <>
              계정이 없으신가요?{' '}
              <button
                type="button"
                onClick={() => handleSwitchMode('register')}
                className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                회원가입하기
              </button>
            </>
          ) : (
            <>
              이미 계정이 있으신가요?{' '}
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                로그인하기
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
};
