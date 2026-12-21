import { TenantDashboard } from './pages/TenantDashboard';
import { TenantMockDashboard } from './pages/TenantMockDashboard';
import { TENANT_UI_PREVIEW } from './services/mockTenant';
import { buildTenantDashboardBundle } from './services/tenantDashboardBuilder';
import type { QuoteResult } from './services/clientAnalysis';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  ServicePage,
  UploadedDataCenterDoc,
  PresetSampleDoc,
  AnalysisTimeframe,
  AnalysisFocusArea,
  CustomAnalysisResult,
  PromptChatMessage,
  AidcProjectSpecs,
  AnalysisHistoryEntry,
  AdditionalAnalysisPayload,
  AuthUser,
  UserAccountType,
} from './types';
import { SAMPLE_DATA_CENTER_PRESETS } from './data/costTaxonomyData';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { PromptSidebar } from './components/llm/PromptSidebar';
import { LandingPage } from './pages/LandingPage';
import { UploadPage } from './pages/UploadPage';
import { DashboardPreviewPage } from './pages/DashboardPreviewPage';
import { auth } from './firebase';
// 분석은 BE(BE1 Agent + 기준 Excel 모델)가 수행한다. 업로드 → 누락값 선택 → 분석 → 보고서는 이 모달에서 진행
import { MissingCostSelectionModal } from './components/be1/MissingCostSelectionModal';
import { GuestRoleSelectionModal } from './components/auth/GuestRoleSelectionModal';
import {
  deleteHistoryEntryFromFirestore,
  ensureUserProfile,
  saveHistoryEntryToFirestore,
  setUserAccountTypeOnce,
  subscribeUserHistories,
} from './services/firebasePersistence';
import {
  Be1AnalysisRunState,
  Be1IntakeCheckState,
  Be1Preview,
  Be1RequestError,
  computeIntakeSignature,
  requestPreview,
} from './services/clientAnalysis';

const INITIAL_AIDC_SPECS: AidcProjectSpecs = {
  commencementDate: '',
  usageDuration: '',
  gpuSystemType: '',
  storageCapacity: '',
  diaBandwidth: '',
};

const HISTORY_STORAGE_KEY = 'aidc_cost_analysis_history_v1';

function normalizeHistoryEntries(rawList: unknown): AnalysisHistoryEntry[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((entry, idx) => ({
    ...entry,
    sequenceNumber:
      typeof entry.sequenceNumber === 'number' ? entry.sequenceNumber : idx + 1,
    documents: Array.isArray(entry.documents)
      ? entry.documents.map((doc: UploadedDataCenterDoc) => ({
          ...doc,
          uploadedAt: doc.uploadedAt ? new Date(doc.uploadedAt) : new Date(),
        }))
      : [],
  }));
}

function getEntrySignature(entry: AnalysisHistoryEntry): string {
  const docKey = entry.documents.map((d) => `${d.id}:${d.name}`).join(',');
  return `${entry.id}|${entry.title}|${entry.memo}|${entry.result?.generatedAt ?? 'none'}|${docKey}`;
}

const INITIAL_BE1_INTAKE_STATE: Be1IntakeCheckState = {
  status: 'idle',
  signature: null,
  preview: null,
  errorMessage: null,
  errorDetails: [],
  checkedAt: null,
};

const INITIAL_BE1_ANALYSIS_STATE: Be1AnalysisRunState = {
  state: 'idle',
  runId: null,
  stage: null,
  message: null,
};

function loadInitialHistory(): AnalysisHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    return normalizeHistoryEntries(JSON.parse(raw));
  } catch {
    return [];
  }
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<ServicePage>('landing');
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDataCenterDoc[]>([]);
  const [analysisTitle, setAnalysisTitle] = useState<string>('');
  const [analysisRequest, setAnalysisRequest] = useState<string>('');
  const [requestMemo, setRequestMemo] = useState<string>('');
  const [timeframe, setTimeframe] = useState<AnalysisTimeframe>('all');
  const [focusArea, setFocusArea] = useState<AnalysisFocusArea>('all');
  const [aidcSpecs, setAidcSpecs] = useState<AidcProjectSpecs>(INITIAL_AIDC_SPECS);
  const [analysisResult, setAnalysisResult] =
    useState<CustomAnalysisResult | null>(null);
  const [analysisRunKey, setAnalysisRunKey] = useState<number>(() => Date.now());
  const [isAdditionalRun, setIsAdditionalRun] = useState<boolean>(false);
  const [addedDocCount, setAddedDocCount] = useState<number>(0);
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisHistoryEntry[]>(
    loadInitialHistory
  );
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(() => {
    const loaded = loadInitialHistory();
    return loaded.length > 0 ? loaded[loaded.length - 1].id : null;
  });
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [firestoreFatalError, setFirestoreFatalError] = useState<Error | null>(null);
  const [isAuthPopupOpen, setIsAuthPopupOpen] = useState<boolean>(false);
  const [guestAccountType, setGuestAccountType] =
    useState<UserAccountType | null>(null);
  const [isGuestRoleModalOpen, setIsGuestRoleModalOpen] =
    useState<boolean>(false);
  const [pendingGuestPreset, setPendingGuestPreset] =
    useState<PresetSampleDoc | null>(null);
  const [chatMessages, setChatMessages] = useState<PromptChatMessage[]>([]);
  const [isBe1ModalOpen, setIsBe1ModalOpen] = useState<boolean>(false);
  const [be1IntakeState, setBe1IntakeState] = useState<Be1IntakeCheckState>(
    INITIAL_BE1_INTAKE_STATE
  );
  const [be1AnalysisState, setBe1AnalysisState] = useState<Be1AnalysisRunState>(
    INITIAL_BE1_ANALYSIS_STATE
  );
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastSyncedRunKeyRef = useRef<number | null>(null);
  const syncedEntrySignaturesRef = useRef<Map<string, string>>(new Map());
  const prevAuthUidRef = useRef<string | null>(null);
  const intakeAbortRef = useRef<AbortController | null>(null);
  const lastAutoDocKeyRef = useRef<string>('');

  useEffect(() => {
    const matched = analysisHistory.find((e) => e.runKey === analysisRunKey);
    if (matched && lastSyncedRunKeyRef.current !== analysisRunKey) {
      lastSyncedRunKeyRef.current = analysisRunKey;
      setActiveHistoryId(matched.id);
    }
  }, [analysisHistory, analysisRunKey]);

  useEffect(() => {
    if (!isAuthReady) return;

    if (authUser) {
      for (const entry of analysisHistory) {
        const sig = getEntrySignature(entry);
        if (syncedEntrySignaturesRef.current.get(entry.id) === sig) {
          continue;
        }
        syncedEntrySignaturesRef.current.set(entry.id, sig);
        void saveHistoryEntryToFirestore(authUser.id, entry).catch((err) => {
          syncedEntrySignaturesRef.current.delete(entry.id);
          if (err instanceof Error) {
            setFirestoreFatalError(err);
          }
        });
      }
      return;
    }

    try {
      const compactHistory = analysisHistory.map((entry) => ({
        ...entry,
        documents: entry.documents.map(({ base64Data: _omit, ...rest }) => rest),
      }));
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(compactHistory.slice(-30))
      );
    } catch {
      // Ignore storage quota errors safely
    }
  }, [analysisHistory, authUser, isAuthReady]);

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getDefaultDocs = (): UploadedDataCenterDoc[] => {
    const preset = SAMPLE_DATA_CENTER_PRESETS[0];
    return [
      {
        id: preset.id,
        name: preset.name,
        sizeBytes: preset.fileSizeBytes,
        uploadedAt: new Date(),
        pageCount: preset.pageCount,
        sourceType: 'preset_sample',
        documentSummary: preset.summary,
      },
    ];
  };

  const handleNavigate = (page: ServicePage) => {
    if (page === 'dashboard_preview') {
      // 결과 탭 진입만으로 샘플 서류나 분석 이력을 만들지 않는다.
      if (effectiveAccountType === 'operator' && !analysisResult) {
        const latest = [...analysisHistory].reverse().find(e => e.result?.be1Report);
        if (latest) handleSelectHistoryEntry(latest.id);
      }
    } else if (page === 'upload') {
      if (!authUser && !guestAccountType) {
        setPendingGuestPreset(null);
        setIsGuestRoleModalOpen(true);
        return;
      }
    } else if (page === 'analysis_loading') {
      // 별도 로딩 페이지 없이 업로드 화면의 분석 모달에서 진행한다
      if (!authUser && !guestAccountType) {
        setPendingGuestPreset(null);
        setIsGuestRoleModalOpen(true);
        return;
      }
      setCurrentPage('upload');
      if (effectiveAccountType === 'operator' && (uploadedDocs.length > 0 || aidcSpecs.dataCenterId)) setIsBe1ModalOpen(true);
      scrollToTop();
      return;
    }
    setCurrentPage(page);
    scrollToTop();
  };

  const applyPresetAndGoUpload = useCallback((preset: PresetSampleDoc) => {
    const doc: UploadedDataCenterDoc = {
      id: preset.id,
      name: preset.name,
      sizeBytes: preset.fileSizeBytes,
      uploadedAt: new Date(),
      pageCount: preset.pageCount,
      sourceType: 'preset_sample',
      documentSummary: preset.summary,
    };
    setUploadedDocs((prev) => {
      if (prev.some((d) => d.id === doc.id)) return prev;
      return [...prev, doc];
    });
    setCurrentPage('upload');
    scrollToTop();
  }, []);

  const handleStartUpload = () => {
    if (!authUser && !guestAccountType) {
      setPendingGuestPreset(null);
      setIsGuestRoleModalOpen(true);
      return;
    }
    setCurrentPage('upload');
    scrollToTop();
  };

  const handleSelectPreset = (preset: PresetSampleDoc) => {
    if (!authUser && !guestAccountType) {
      setPendingGuestPreset(preset);
      setIsGuestRoleModalOpen(true);
      return;
    }
    applyPresetAndGoUpload(preset);
  };

  const handleConfirmGuestRole = (selectedType: UserAccountType) => {
    setGuestAccountType(selectedType);
    setIsGuestRoleModalOpen(false);
    if (pendingGuestPreset) {
      const preset = pendingGuestPreset;
      setPendingGuestPreset(null);
      applyPresetAndGoUpload(preset);
      return;
    }
    setCurrentPage('upload');
    scrollToTop();
  };

  const handleAddDocs = (docs: UploadedDataCenterDoc[]) => {
    setUploadedDocs((prev) => [...prev, ...docs]);
  };

  const handleRemoveDoc = (docId: string) => {
    setUploadedDocs((prev) => prev.filter((d) => d.id !== docId));
  };

  const handleUpdateDocTitle = (
    docId: string,
    newTitle: string,
    isCustomTitle = true
  ) => {
    setUploadedDocs((prev) =>
      prev.map((d) =>
        d.id === docId
          ? {
              ...d,
              name: newTitle,
              isCustomTitle,
            }
          : d
      )
    );
  };

  const handleClearDocs = () => {
    setUploadedDocs([]);
  };

  const syncAnalysisRequestToChat = useCallback(
    (requestText: string, runKey: number) => {
      const trimmed = requestText.trim();
      const syncId = `req-sync-${runKey}`;

      setChatMessages((prev) => {
        const existingIdx = prev.findIndex((m) => m.id === syncId);

        if (!trimmed) {
          if (existingIdx === -1) return prev;
          return prev.filter((m) => m.id !== syncId);
        }

        if (existingIdx >= 0) {
          if (prev[existingIdx].content === trimmed) return prev;
          const next = [...prev];
          next[existingIdx] = {
            ...next[existingIdx],
            content: trimmed,
            timestamp: new Date(),
          };
          return next;
        }

        const lastUserMsg = [...prev].reverse().find((m) => m.role === 'user');
        if (lastUserMsg && lastUserMsg.content.trim() === trimmed) {
          return prev;
        }

        return [
          ...prev,
          {
            id: syncId,
            role: 'user',
            content: trimmed,
            timestamp: new Date(),
          },
        ];
      });
    },
    []
  );

  const handleChangeAnalysisRequest = useCallback(
    (value: string) => {
      setAnalysisRequest(value);
      syncAnalysisRequestToChat(value, analysisRunKey);
    },
    [analysisRunKey, syncAnalysisRequestToChat]
  );

  const handleStartAnalysis = () => {
    if (uploadedDocs.length === 0 && !aidcSpecs.dataCenterId) return;
    const nextRunKey = Math.max(analysisRunKey + 1, Date.now());
    setIsAdditionalRun(false);
    setAddedDocCount(0);
    setAnalysisRunKey(nextRunKey);
    if (analysisRequest.trim()) {
      syncAnalysisRequestToChat(analysisRequest, nextRunKey);
    }
    // 데이터 확인 → 누락값 선택 → 분석 → 보고서 (모달). 선택 확정 전에는 분석을 시작하지 않는다.
    setIsBe1ModalOpen(true);
  };

  const handleBe1Completed = (result: CustomAnalysisResult) => {
    handleAnalysisComplete(result);
    setIsBe1ModalOpen(false);
    setCurrentPage('dashboard_preview');
    scrollToTop();
  };

  const handleStartAdditionalAnalysis = (payload: AdditionalAnalysisPayload) => {
    const baseDocs = aidcSpecs.dataCenterId ? [] : uploadedDocs.length > 0 ? uploadedDocs : getDefaultDocs();
    const mergedDocs = payload.includeExistingDocs
      ? [
          ...baseDocs,
          ...payload.newDocs.filter(
            (nd) => !baseDocs.some((existing) => existing.id === nd.id)
          ),
        ]
      : [...payload.newDocs];

    if (mergedDocs.length === 0) return;
    setAidcSpecs(prev => ({...prev, dataCenterId: undefined}));

    // Ensure the initial/baseline analysis is recorded in history before launching the additional run
    const hasBaselineInHistory = analysisHistory.some(
      (e) => e.id === activeHistoryId || e.runKey === analysisRunKey
    );
    if (!hasBaselineInHistory) {
      setAnalysisHistory((prev) => {
        if (prev.some((e) => e.runKey === analysisRunKey)) return prev;
        const baseSeq =
          prev.length > 0 ? Math.max(...prev.map((e) => e.sequenceNumber)) + 1 : 1;
        const baseSeqLabel = String(baseSeq).padStart(3, '0');
        const baseTitle =
          analysisTitle.trim() ||
          (baseDocs[0]?.name
            ? `${baseDocs[0].name} 분석`
            : `데이터센터 비용 분석 #${baseSeqLabel}`);
        const baselineEntry: AnalysisHistoryEntry = {
          id: `hist-${analysisRunKey}-${baseSeq}`,
          runKey: analysisRunKey,
          sequenceNumber: baseSeq,
          title: baseTitle,
          memo: requestMemo.trim(),
          analysisRequest: analysisRequest.trim(),
          timeframe,
          focusArea,
          aidcSpecs: { ...aidcSpecs },
          documents: baseDocs.map((d) => ({ ...d })),
          result: analysisResult,
          createdAt: new Date().toISOString(),
          isAdditional: false,
        };
        return [...prev, baselineEntry];
      });
    }

    const nextSeqNum =
      (analysisHistory[analysisHistory.length - 1]?.sequenceNumber ??
        analysisHistory.length) +
      (hasBaselineInHistory ? 1 : 2);
    const nextTitle =
      payload.title.trim() ||
      `추가 비용 분석 #${String(nextSeqNum).padStart(3, '0')}`;
    const nextMemo = payload.memo.trim();
    const nextRequest =
      payload.request.trim() ||
      nextMemo ||
      analysisRequest.trim() ||
      '추가 업로드한 서류를 기존 분석 내역과 통합하여 비용 변화 및 최적화 방안을 분석해줘';

    const nextRunKey = Math.max(analysisRunKey + 1, Date.now());
    setUploadedDocs(mergedDocs);
    setAnalysisTitle(nextTitle);
    setRequestMemo(nextMemo);
    setAnalysisRequest(nextRequest);
    setIsAdditionalRun(true);
    setAddedDocCount(payload.newDocs.length);
    setAnalysisRunKey(nextRunKey);
    syncAnalysisRequestToChat(nextRequest, nextRunKey);
    setIsBe1ModalOpen(true); // 추가 서류도 같은 누락값 확인·선택 절차를 거친다
  };

  const handleAnalysisComplete = useCallback(
    (result: CustomAnalysisResult | null) => {
      setAnalysisResult(result);

      const snapshotDocs = aidcSpecs.dataCenterId ? [] : uploadedDocs.length > 0 ? uploadedDocs : getDefaultDocs();

      setAnalysisHistory((prev) => {
        const existingIndex = prev.findIndex((item) => item.runKey === analysisRunKey);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            result,
          };
          return updated;
        }

        const nextSequence =
          prev.length > 0
            ? Math.max(...prev.map((e) => e.sequenceNumber)) + 1
            : 1;
        const seqLabel = String(nextSequence).padStart(3, '0');
        const resolvedTitle =
          (aidcSpecs.dataCenterId ? `${aidcSpecs.dataCenterId}센터 가상 시뮬레이션` : analysisTitle.trim()) ||
          (snapshotDocs[0]?.name
            ? `${snapshotDocs[0].name} 분석`
            : `데이터센터 비용 분석 #${seqLabel}`);

        const newEntry: AnalysisHistoryEntry = {
          id: `hist-${analysisRunKey}-${nextSequence}`,
          runKey: analysisRunKey,
          sequenceNumber: nextSequence,
          title: resolvedTitle,
          memo: requestMemo.trim(),
          analysisRequest: analysisRequest.trim(),
          timeframe,
          focusArea,
          aidcSpecs: { ...aidcSpecs },
          documents: snapshotDocs.map((d) => ({ ...d })),
          result,
          createdAt: new Date().toISOString(),
          isAdditional: isAdditionalRun,
          addedDocCount: isAdditionalRun ? addedDocCount : undefined,
        };

        return [...prev, newEntry];
      });
    },
    [
      analysisRunKey,
      uploadedDocs,
      analysisTitle,
      requestMemo,
      analysisRequest,
      timeframe,
      focusArea,
      aidcSpecs,
      isAdditionalRun,
      addedDocCount,
    ]
  );

  const handleProceedToDashboard = () => {
    const snapshotDocs = aidcSpecs.dataCenterId ? [] : uploadedDocs.length > 0 ? uploadedDocs : getDefaultDocs();
    const alreadyRecorded = analysisHistory.some(
      (e) => e.runKey === analysisRunKey || e.id === activeHistoryId
    );
    if (!alreadyRecorded) {
      setAnalysisHistory((prev) => {
        if (prev.some((e) => e.runKey === analysisRunKey)) return prev;
        const nextSequence =
          prev.length > 0
            ? Math.max(...prev.map((e) => e.sequenceNumber)) + 1
            : 1;
        const seqLabel = String(nextSequence).padStart(3, '0');
        const resolvedTitle =
          (aidcSpecs.dataCenterId ? `${aidcSpecs.dataCenterId}센터 가상 시뮬레이션` : analysisTitle.trim()) ||
          (snapshotDocs[0]?.name
            ? `${snapshotDocs[0].name} 분석`
            : `데이터센터 비용 분석 #${seqLabel}`);
        const newEntry: AnalysisHistoryEntry = {
          id: `hist-${analysisRunKey}-${nextSequence}`,
          runKey: analysisRunKey,
          sequenceNumber: nextSequence,
          title: resolvedTitle,
          memo: requestMemo.trim(),
          analysisRequest: analysisRequest.trim(),
          timeframe,
          focusArea,
          aidcSpecs: { ...aidcSpecs },
          documents: snapshotDocs.map((d) => ({ ...d })),
          result: analysisResult,
          createdAt: new Date().toISOString(),
          isAdditional: isAdditionalRun,
          addedDocCount: isAdditionalRun ? addedDocCount : undefined,
        };
        return [...prev, newEntry];
      });
    }
    setCurrentPage('dashboard_preview');
    scrollToTop();
  };

  const handleSelectHistoryEntry = (entryId: string) => {
    const entry = analysisHistory.find((e) => e.id === entryId);
    if (!entry) return;
    setUploadedDocs(entry.documents);
    setAnalysisTitle(entry.title);
    setRequestMemo(entry.memo);
    setAnalysisRequest(entry.analysisRequest);
    setTimeframe(entry.timeframe);
    setFocusArea(entry.focusArea);
    setAidcSpecs(entry.aidcSpecs);
    setAnalysisResult(entry.result);
    setActiveHistoryId(entry.id);
    setIsAdditionalRun(Boolean(entry.isAdditional));
    setAddedDocCount(entry.addedDocCount ?? 0);
    if (entry.analysisRequest.trim()) {
      syncAnalysisRequestToChat(entry.analysisRequest, entry.runKey);
    }
    scrollToTop();
  };

  const handleDeleteHistoryEntry = (entryId: string) => {
    if (authUser) {
      syncedEntrySignaturesRef.current.delete(entryId);
      void deleteHistoryEntryFromFirestore(authUser.id, entryId).catch((err) => {
        if (err instanceof Error) {
          setFirestoreFatalError(err);
        }
      });
    }

    setAnalysisHistory((prev) => {
      const remaining = prev.filter((e) => e.id !== entryId);
      if (activeHistoryId === entryId) {
        const fallback = remaining[remaining.length - 1] ?? null;
        if (fallback) {
          setUploadedDocs(fallback.documents);
          setAnalysisTitle(fallback.title);
          setRequestMemo(fallback.memo);
          setAnalysisRequest(fallback.analysisRequest);
          setTimeframe(fallback.timeframe);
          setFocusArea(fallback.focusArea);
          setAidcSpecs(fallback.aidcSpecs);
          setAnalysisResult(fallback.result);
          setActiveHistoryId(fallback.id);
        } else {
          setActiveHistoryId(null);
        }
      }
      return remaining;
    });
  };

  const effectiveAccountType: UserAccountType | null = authUser
    ? (authUser.accountType ?? null)
    : guestAccountType;

  const tenantOwner = effectiveAccountType === 'tenant' ? (authUser?.id ?? 'guest') : null;
  const [estimate, setEstimate] = useState<{owner: string; value: QuoteResult; notice: string} | null>(null);
  const [previewHistory, setPreviewHistory] = useState<AnalysisHistoryEntry[]>([]);
  const [previewActiveId, setPreviewActiveId] = useState<string | null>(null);
  const previewActive = previewHistory.find(e => e.id === previewActiveId);
  useEffect(() => { setEstimate(null); setPreviewHistory([]); setPreviewActiveId(null); }, [tenantOwner]);
  const selectPreview = (id: string) => {
    const entry = previewHistory.find(e => e.id === id);
    if (!entry) return;
    setPreviewActiveId(id);
    setAidcSpecs(entry.aidcSpecs);
    setCurrentPage('dashboard_preview');
    scrollToTop();
  };
  const deletePreview = (id: string) => {
    const next = previewHistory.filter(e => e.id !== id);
    setPreviewHistory(next);
    if (previewActiveId === id) setPreviewActiveId(next.at(-1)?.id ?? null);
  };
  const recordPreview = (quote: QuoteResult) => {
    const bundle = buildTenantDashboardBundle(quote);
    const id = crypto.randomUUID();
    const entry: AnalysisHistoryEntry = {
      id, runKey: Date.now(), sequenceNumber: Math.max(0, ...previewHistory.map(e => e.sequenceNumber)) + 1,
      title: bundle.title, memo: bundle.memo, analysisRequest: '', timeframe: 'all', focusArea: 'all',
      aidcSpecs: bundle.aidcSpecs, documents: [],
      result: {...bundle.result, ...(bundle.monthlyElectricity ? {monthlyElectricity: bundle.monthlyElectricity} : {})},
      createdAt: new Date().toISOString(), isAdditional: false,
    };
    setPreviewHistory(prev => [...prev, entry]);
    setPreviewActiveId(id);
  };

  const runBackendIntakeCheck = useCallback(
    async (
      docsToCheck: UploadedDataCenterDoc[] = uploadedDocs,
      specsToCheck: AidcProjectSpecs = aidcSpecs,
      titleToCheck: string = analysisTitle
    ) => {
      intakeAbortRef.current?.abort();
      if (docsToCheck.length === 0 && !specsToCheck.dataCenterId) {
        setBe1IntakeState(INITIAL_BE1_INTAKE_STATE);
        return;
      }

      const controller = new AbortController();
      intakeAbortRef.current = controller;
      const sig = computeIntakeSignature(docsToCheck, specsToCheck, titleToCheck);

      setBe1IntakeState((prev) => ({
        ...prev,
        status: 'checking',
        errorMessage: null,
        errorDetails: [],
      }));

      try {
        const preview = await requestPreview(
          docsToCheck,
          specsToCheck,
          titleToCheck,
          controller.signal
        );
        if (controller.signal.aborted) return;
        const canAnalyze =
          Boolean(preview.analysis_readiness?.can_analyze) &&
          (preview.analysis_readiness?.blocking_reasons?.length ?? 0) === 0;
        setBe1IntakeState({
          status: canAnalyze ? 'verified' : 'blocked',
          signature: sig,
          preview,
          errorMessage: null,
          errorDetails: [],
          checkedAt: new Date().toISOString(),
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const body = err instanceof Be1RequestError ? err.body : null;
        setBe1IntakeState({
          status: 'error',
          signature: sig,
          preview: null,
          errorMessage:
            body?.error ||
            (err instanceof Error ? err.message : '분석 서버와 연결할 수 없습니다.'),
          errorDetails: body?.details || [],
          checkedAt: new Date().toISOString(),
        });
      }
    },
    [uploadedDocs, aidcSpecs, analysisTitle]
  );

  useEffect(() => {
    // 계정 전환 또는 이력 복원 시 이용자 서류가 자동으로 운영자 분석에 전송되지 않게 한다.
    if (effectiveAccountType !== 'operator' || aidcSpecs.dataCenterId) {
      intakeAbortRef.current?.abort();
      lastAutoDocKeyRef.current = '';
      setBe1IntakeState(INITIAL_BE1_INTAKE_STATE);
      return;
    }
    const docKey = uploadedDocs
      .map(
        (d) =>
          `${d.id}:${d.originalFileName || d.name}:${d.sizeBytes}:${d.base64Data ? d.base64Data.length : 0}`
      )
      .join('|');

    if (docKey === lastAutoDocKeyRef.current) return;
    lastAutoDocKeyRef.current = docKey;

    setBe1AnalysisState(INITIAL_BE1_ANALYSIS_STATE);

    if (uploadedDocs.length === 0) {
      intakeAbortRef.current?.abort();
      setBe1IntakeState(INITIAL_BE1_INTAKE_STATE);
      return;
    }

    const hasFileContent = uploadedDocs.some((d) => Boolean(d.base64Data));
    if (hasFileContent) {
      void runBackendIntakeCheck(uploadedDocs, aidcSpecs, analysisTitle);
    } else {
      intakeAbortRef.current?.abort();
      setBe1IntakeState(INITIAL_BE1_INTAKE_STATE);
    }
  }, [uploadedDocs, aidcSpecs, analysisTitle, runBackendIntakeCheck, effectiveAccountType]);

  const resetWorkspaceState = useCallback(() => {
    intakeAbortRef.current?.abort();
    lastAutoDocKeyRef.current = '';
    setUploadedDocs([]);
    setAnalysisTitle('');
    setAnalysisRequest('');
    setRequestMemo('');
    setTimeframe('all');
    setFocusArea('all');
    setAidcSpecs(INITIAL_AIDC_SPECS);
    setAnalysisResult(null);
    setActiveHistoryId(null);
    setIsAdditionalRun(false);
    setAddedDocCount(0);
    setChatMessages([]);
    setBe1IntakeState(INITIAL_BE1_INTAKE_STATE);
    setBe1AnalysisState(INITIAL_BE1_ANALYSIS_STATE);
    setGuestAccountType(null);
    setIsGuestRoleModalOpen(false);
    setPendingGuestPreset(null);
    setAnalysisRunKey((k) => Math.max(k + 1, Date.now()));
  }, []);

  useEffect(() => {
    let unsubscribeHistories: (() => void) | null = null;
    let isCancelled = false;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubscribeHistories) {
        unsubscribeHistories();
        unsubscribeHistories = null;
      }

      if (!firebaseUser) {
        const hadUser = prevAuthUidRef.current !== null;
        prevAuthUidRef.current = null;
        setAuthUser(null);
        syncedEntrySignaturesRef.current.clear();
        if (hadUser) {
          // 로그아웃 후 이전 계정의 입력 화면이나 분석 모달을 남기지 않는다.
          setCurrentPage('landing');
          setIsBe1ModalOpen(false);
          resetWorkspaceState();
          const guestHistory = loadInitialHistory();
          setAnalysisHistory(guestHistory);
          setActiveHistoryId(
            guestHistory.length > 0 ? guestHistory[guestHistory.length - 1].id : null
          );
        }
        setIsAuthReady(true);
        return;
      }

      try {
        const profile = await ensureUserProfile(firebaseUser);
        if (isCancelled) return;

        const isNewUserSession = prevAuthUidRef.current !== profile.id;
        prevAuthUidRef.current = profile.id;
        setAuthUser(profile);
        setIsAuthPopupOpen(false);
        if (isNewUserSession) {
          syncedEntrySignaturesRef.current.clear();
          resetWorkspaceState();
        }
        setIsAuthReady(true);

        unsubscribeHistories = subscribeUserHistories(
          profile.id,
          (loadedEntries) => {
            for (const entry of loadedEntries) {
              syncedEntrySignaturesRef.current.set(
                entry.id,
                getEntrySignature(entry)
              );
            }
            setAnalysisHistory(loadedEntries);
            setActiveHistoryId((prevId) => {
              if (prevId && loadedEntries.some((e) => e.id === prevId)) {
                return prevId;
              }
              return loadedEntries.length > 0
                ? loadedEntries[loadedEntries.length - 1].id
                : null;
            });
          },
          (err) => {
            setFirestoreFatalError(err);
          }
        );
      } catch (err) {
        if (!isCancelled && err instanceof Error) {
          setFirestoreFatalError(err);
        }
        setIsAuthReady(true);
      }
    });

    return () => {
      isCancelled = true;
      unsubscribeAuth();
      if (unsubscribeHistories) {
        unsubscribeHistories();
      }
    };
  }, [resetWorkspaceState]);

  const handleLogout = useCallback(() => {
    void signOut(auth).catch((err) => {
      console.error('Sign out failed:', err);
    });
  }, []);

  const handleOpenAuthFromHeader = () => {
    setCurrentPage('landing');
    setIsAuthPopupOpen(true);
    scrollToTop();
  };

  const handleSelectHistoryEntryFromHeader = (entryId: string) => {
    handleSelectHistoryEntry(entryId);
    setCurrentPage('dashboard_preview');
    scrollToTop();
  };

  const handleViewSavedResults = () => {
    if (tenantOwner) return handleNavigate('dashboard_preview');
    if (analysisHistory.length > 0) {
      const target =
        analysisHistory.find((e) => e.id === activeHistoryId) ??
        analysisHistory[analysisHistory.length - 1];
      handleSelectHistoryEntry(target.id);
      setCurrentPage('dashboard_preview');
      scrollToTop();
      return;
    }
    handleNavigate('dashboard_preview');
  };

  const handleNewAnalysis = () => {
    intakeAbortRef.current?.abort();
    lastAutoDocKeyRef.current = '';
    setUploadedDocs([]);
    setAnalysisTitle('');
    setAnalysisRequest('');
    setRequestMemo('');
    setTimeframe('all');
    setFocusArea('all');
    setAidcSpecs(INITIAL_AIDC_SPECS);
    setAnalysisResult(null);
    setActiveHistoryId(null);
    setIsAdditionalRun(false);
    setAddedDocCount(0);
    setBe1IntakeState(INITIAL_BE1_INTAKE_STATE);
    setBe1AnalysisState(INITIAL_BE1_ANALYSIS_STATE);
    setAnalysisRunKey((k) => Math.max(k + 1, Date.now()));
    setCurrentPage('upload');
    scrollToTop();
  };

  const handleAddChatMessage = (msg: PromptChatMessage) => {
    setChatMessages((prev) => [...prev, msg]);
  };

  const handleClearChatMessages = () => {
    setChatMessages([]);
  };

  const handleApplyRequestFromSidebar = (
    requestText: string,
    runAnalysis = false
  ) => {
    setAnalysisRequest(requestText);

    if (requestText.includes('3년')) setTimeframe('3y');
    else if (requestText.includes('1년')) setTimeframe('1y');
    else if (requestText.includes('5년')) setTimeframe('5y');

    if (requestText.includes('전력')) setFocusArea('power');
    else if (requestText.includes('감가상각')) setFocusArea('depreciation');
    else if (requestText.includes('OPEX') || requestText.includes('운영비'))
      setFocusArea('opex_only');
    else if (
      requestText.includes('수선') ||
      requestText.includes('유지보수') ||
      requestText.includes('외주')
    )
      setFocusArea('maintenance');

    if (runAnalysis && effectiveAccountType === "operator" && (uploadedDocs.length > 0 || aidcSpecs.dataCenterId)) {
      setIsAdditionalRun(false);
      setAddedDocCount(0);
      setAnalysisRunKey((k) => Math.max(k + 1, Date.now()));
      setCurrentPage('upload');
      setIsBe1ModalOpen(true);
      scrollToTop();
    }
  };

  const showPromptSidebar =
    currentPage === 'upload' ||
    currentPage === 'analysis_loading' ||
    currentPage === 'dashboard_preview';

  const activeDocs =
    aidcSpecs.dataCenterId ? [] : uploadedDocs.length > 0 ? uploadedDocs : getDefaultDocs();

  if (firestoreFatalError) {
    throw firestoreFatalError;
  }

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col bg-slate-50 text-[#172033] font-sans antialiased">
      {/* Unified Enterprise Header (Pinned at top) */}
      <div className="shrink-0">
        <Header
          currentPage={currentPage}
          onNavigate={handleNavigate}
          uploadedCount={uploadedDocs.length}
          authUser={authUser}
          guestAccountType={guestAccountType}
          analysisHistory={tenantOwner ? (TENANT_UI_PREVIEW ? previewHistory : []) : analysisHistory}
          onSelectHistoryEntry={tenantOwner && TENANT_UI_PREVIEW ? selectPreview : handleSelectHistoryEntryFromHeader}
          onViewSavedResults={handleViewSavedResults}
          onSelectAccountType={(nextType: UserAccountType) => {
            if (!authUser) return;
            setAuthUser({ ...authUser, accountType: nextType });
            void setUserAccountTypeOnce(authUser.id, nextType).catch((err) => {
              if (err instanceof Error) setFirestoreFatalError(err);
            });
          }}
          onLogout={handleLogout}
          onOpenAuth={handleOpenAuthFromHeader}
        />
      </div>

      {/* Main Content Area locked to remaining viewport height */}
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {currentPage === 'landing' && (
          <div
            ref={scrollContainerRef}
            className="flex-1 min-h-0 overflow-y-auto flex flex-col"
          >
            <div className="flex-1">
              <LandingPage
                onStartUpload={handleStartUpload}
                authUser={authUser}
                savedHistoryCount={analysisHistory.length}
                isAuthPopupOpen={isAuthPopupOpen}
                onOpenAuthPopup={() => setIsAuthPopupOpen(true)}
                onCloseAuthPopup={() => setIsAuthPopupOpen(false)}
                onAuthSuccess={(profile) => setAuthUser(profile)}
                onLogout={handleLogout}
                onViewSavedResults={handleViewSavedResults}
              />
            </div>
            <Footer />
          </div>
        )}

        {showPromptSidebar && (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            <PromptSidebar
              currentPage={currentPage}
              uploadedDocs={uploadedDocs}
              analysisTitle={analysisTitle}
              analysisRequest={analysisRequest}
              requestMemo={requestMemo}
              aidcSpecs={aidcSpecs}
              analysisResult={analysisResult}
              messages={chatMessages}
              onAddMessage={handleAddChatMessage}
              onClearMessages={handleClearChatMessages}
              onApplyRequest={handleApplyRequestFromSidebar}
            />

            <div
              ref={scrollContainerRef}
              className="flex-1 min-w-0 min-h-0 overflow-y-auto flex flex-col"
            >
              <div className="flex-1">
                {currentPage === 'upload' && (
                  <UploadPage
                    onQuote={(value, notice) => {
                      if (!tenantOwner) return;
                      setEstimate({owner: tenantOwner, value, notice});
                      if (TENANT_UI_PREVIEW) recordPreview(value);
                      handleNavigate('dashboard_preview');
                    }}
                    firebaseUid={authUser?.id ?? null}
                    analysisHistory={tenantOwner && TENANT_UI_PREVIEW ? previewHistory : []}
                    onSelectHistoryEntry={selectPreview}
                    accountType={effectiveAccountType}
                    uploadedDocs={uploadedDocs}
                    analysisTitle={analysisTitle}
                    analysisRequest={analysisRequest}
                    requestMemo={requestMemo}
                    timeframe={timeframe}
                    focusArea={focusArea}
                    aidcSpecs={aidcSpecs}
                    chatMessages={chatMessages}
                    be1IntakeState={be1IntakeState}
                    be1AnalysisState={be1AnalysisState}
                    hasBackendResult={Boolean(analysisResult?.be1Report)}
                    isIntakeStale={
                      be1IntakeState.signature !== null &&
                      be1IntakeState.signature !==
                        computeIntakeSignature(uploadedDocs, aidcSpecs, analysisTitle)
                    }
                    onCheckIntake={() => void runBackendIntakeCheck()}
                    onAddDocs={handleAddDocs}
                    onRemoveDoc={handleRemoveDoc}
                    onUpdateDocTitle={handleUpdateDocTitle}
                    onClearDocs={handleClearDocs}
                    onChangeAnalysisTitle={setAnalysisTitle}
                    onChangeAnalysisRequest={handleChangeAnalysisRequest}
                    onChangeRequestMemo={setRequestMemo}
                    onChangeTimeframe={setTimeframe}
                    onChangeFocusArea={setFocusArea}
                    onChangeAidcSpecs={setAidcSpecs}
                    onStartAnalysis={handleStartAnalysis}
                    onBackToLanding={() => handleNavigate('landing')}
                  />
                )}
                <MissingCostSelectionModal
                  open={isBe1ModalOpen}
                  docs={uploadedDocs}
                  specs={aidcSpecs}
                  analysisTitle={analysisTitle}
                  verifiedPreview={
                    be1IntakeState.signature !== null &&
                    be1IntakeState.signature ===
                      computeIntakeSignature(uploadedDocs, aidcSpecs, analysisTitle) &&
                    (be1IntakeState.status === 'verified' ||
                      be1IntakeState.status === 'blocked')
                      ? be1IntakeState.preview
                      : null
                  }
                  onPreviewResolved={(preview: Be1Preview) => {
                    const canAnalyze =
                      Boolean(preview.analysis_readiness?.can_analyze) &&
                      (preview.analysis_readiness?.blocking_reasons?.length ?? 0) === 0;
                    setBe1IntakeState({
                      status: canAnalyze ? 'verified' : 'blocked',
                      signature: computeIntakeSignature(
                        uploadedDocs,
                        aidcSpecs,
                        analysisTitle
                      ),
                      preview,
                      errorMessage: null,
                      errorDetails: [],
                      checkedAt: new Date().toISOString(),
                    });
                  }}
                  onPreviewError={(message: string, details: string[]) => {
                    setBe1IntakeState({
                      status: 'error',
                      signature: computeIntakeSignature(
                        uploadedDocs,
                        aidcSpecs,
                        analysisTitle
                      ),
                      preview: null,
                      errorMessage: message,
                      errorDetails: details,
                      checkedAt: new Date().toISOString(),
                    });
                  }}
                  onAnalysisStateChange={setBe1AnalysisState}
                  onClose={() => setIsBe1ModalOpen(false)}
                  onCompleted={handleBe1Completed}
                />

                {currentPage === 'dashboard_preview' && tenantOwner && TENANT_UI_PREVIEW && previewActive && (
                  <TenantMockDashboard uploadedDocs={[]} analysisTitle={previewActive.title}
                    analysisRequest="" requestMemo={previewActive.memo} timeframe="all" focusArea="all"
                    aidcSpecs={previewActive.aidcSpecs} analysisResult={previewActive.result}
                    analysisHistory={previewHistory} activeHistoryId={previewActiveId} isTenant
                    onSelectHistoryEntry={selectPreview} onDeleteHistoryEntry={deletePreview}
                    onStartAdditionalAnalysis={() => {}} onNewAnalysis={() => handleNavigate('upload')}
                    onEditRequest={() => handleNavigate('upload')} />
                )}
                {currentPage === 'dashboard_preview' && tenantOwner && (!TENANT_UI_PREVIEW || !previewActive) && (
                  <TenantDashboard key={tenantOwner} uid={authUser?.id ?? null}
                    estimate={!TENANT_UI_PREVIEW && estimate?.owner === tenantOwner ? estimate : null}
                    onSelect={value => setEstimate({owner: tenantOwner, value, notice: '저장 당시의 견적입니다.'})}
                    onEdit={() => handleNavigate('upload')} />
                )}
                {currentPage === 'dashboard_preview' && !tenantOwner && !analysisResult && (
                  <section className="m-6 rounded-xl bg-white p-8">
                    <h1 className="text-xl font-bold">비용 분석 결과</h1>
                    <p className="my-4">완료된 분석이 없습니다. 입력 조건을 확인하고 분석을 시작하세요.</p>
                    <button className="text-blue-700 font-semibold" onClick={() => handleNavigate('upload')}>분석 시작하기</button>
                  </section>
                )}
                {currentPage === 'dashboard_preview' && !tenantOwner && analysisResult && (
                  <DashboardPreviewPage
                    uploadedDocs={activeDocs}
                    analysisTitle={analysisTitle}
                    analysisRequest={analysisRequest}
                    requestMemo={requestMemo}
                    timeframe={timeframe}
                    focusArea={focusArea}
                    aidcSpecs={aidcSpecs}
                    analysisResult={analysisResult}
                    analysisHistory={analysisHistory}
                    activeHistoryId={activeHistoryId}
                    onSelectHistoryEntry={handleSelectHistoryEntry}
                    onDeleteHistoryEntry={handleDeleteHistoryEntry}
                    onStartAdditionalAnalysis={handleStartAdditionalAnalysis}
                    onNewAnalysis={handleNewAnalysis}
                    onEditRequest={() => handleNavigate('upload')}
                  />
                )}
              </div>

              <Footer />
            </div>
          </div>
        )}
      </main>

      <GuestRoleSelectionModal
        isOpen={isGuestRoleModalOpen}
        initialType={guestAccountType}
        onClose={() => {
          setIsGuestRoleModalOpen(false);
          setPendingGuestPreset(null);
        }}
        onConfirm={handleConfirmGuestRole}
      />
    </div>
  );
}
