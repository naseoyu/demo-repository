/**
 * [BE1 연동] 업로드 → 누락 항목 확인 → 추정값 선택 → 분석(SSE) → 리포트
 *
 * 모든 요청은 같은 출처의 /v1/... 로 보내며, FE Express(server.ts)가 BE(FastAPI, 기본 http://127.0.0.1:8010)로 전달한다.
 * 금액은 서버가 계산·보관한다. FE 는 추정 항목별 적용 여부(true/false)만 보낸다.
 */
import { GPU_SYSTEM_CATALOG_BY_ID } from '../data/gpuSystemSpecsData';
import { auth } from '../firebase';
import { TENANT_UI_PREVIEW, mockVirtualCenters, mockTenantQuote, previewSupplierMarkup } from './mockTenant';
import type { AidcProjectSpecs, DataCenterId, UploadedDataCenterDoc } from '../types';

export interface Be1EstimatePeriod {
  period: string;
  missing_status: string;
  estimated_value: number | null;
  note?: string | null;
}

export interface Be1Estimate {
  estimate_id: string;
  item_number: number;
  label: string;
  standard_name: string;
  category: 'core' | 'conditional';
  calculation_status: 'estimated' | 'partially_estimated' | 'unavailable' | 'not_applicable' | 'policy_excluded';
  reason?: string | null;
  missing_periods: Be1EstimatePeriod[];
  missing_period_label: string;
  estimated_total: number | null;
  currency: string;
  period_granularity: string | null;
  source: { file: string; sheet: string; block: string; reference: string; verification: string };
  basis: { summary: string; inputs_used: Record<string, string> } | null;
  assumptions: string[];
}

export interface Be1Preview {
  intake_id: string;
  simulation?: boolean;
  expires_at: number;
  files: Array<{ name: string; kind: string; size_bytes: number; tables_found: number; items_found: number[]; periods_found: string[]; warnings: string[] }>;
  period_granularity: string | null;
  periods: string[];
  items: Array<{
    item_number: number;
    label: string;
    category: string;
    present_in_files: boolean;
    cells: Array<{ period: string; status: string; status_label: string; value: number | null; source: string | null; note: string | null }>;
  }>;
  missing_summary: Record<string, number>;
  estimates: Be1Estimate[];
  analysis_readiness: { actual_value_count: number; blocking_reasons: string[]; can_analyze: boolean };
  warnings: string[];
  assumptions: string[];
  gpu_depreciation?: { years: number; analysis_months: number; capex_krw: number; monthly_krw: number; accumulated_krw: number; remaining_months: number; remaining_book_value_krw: number } | null;
  selection_rule: string;
}

export interface Be1ApiError {
  error: string;
  code: string;
  details?: string[];
}

export class Be1RequestError extends Error {
  constructor(public status: number, public body: Be1ApiError) {
    super(body.error || `요청 실패 (${status})`);
  }
}

export const isSelectable = (e: Be1Estimate) =>
  e.calculation_status === 'estimated' || e.calculation_status === 'partially_estimated';

async function parse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    throw new Error('서버 응답이 JSON이 아닙니다. BE_API_BASE와 프록시 설정을 확인하세요.');
  }
  if (!res.ok) {
    const b = (body ?? {}) as Partial<Be1ApiError> & { detail?: unknown };
    throw new Be1RequestError(res.status, {
      error: b.error || (typeof b.detail === 'string' ? b.detail : `서버 오류 (${res.status})`),
      code: b.code || 'HTTP_' + res.status,
      details: b.details,
    });
  }
  return body as T;
}

function base64ToBlob(b64: string): Blob {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes]);
}

// FE와 BE의 최종 GPU 번호는 동일하다. 예전 이력의 OEM 문자열만 이름으로 정규화한다.
function modelId(id: string) {
  if (!id || GPU_SYSTEM_CATALOG_BY_ID[id]) return id;
  const legacy = id.match(/^(\d+)_OEM HGX (.+)$/);
  if (!legacy) return id;
  const current = (Number(legacy[1]) - 2) + '_OEM HGX ' + legacy[2];
  return GPU_SYSTEM_CATALOG_BY_ID[current] ? current : id;
}

function validateRows(specs: AidcProjectSpecs) {
  const rows = specs.gpuSystems ?? [];
  if (rows.length <= 1) return;
  const cooling = rows.map(row => GPU_SYSTEM_CATALOG_BY_ID[modelId(row.gpuSystemType)]?.coolingType);
  if (new Set(cooling.filter(Boolean)).size > 1) {
    throw new Error('공랭과 액체냉각은 따로 분석하세요.');
  }
  if (rows.some(row => !row.gpuSystemType || !/^[1-9][0-9]{0,8}$/.test(row.gpuCount ?? '')) ||
      new Set(rows.map(row => modelId(row.gpuSystemType))).size !== rows.length) {
    throw new Error('모든 GPU System의 종류와 양의 정수 수량을 입력하거나 빈 행을 삭제하세요.');
  }
}

export function specsPayload(specs: AidcProjectSpecs, datacenterName?: string) {
  const gpuSystemsPayload =
    specs.gpuSystems
      ?.filter((g, _, rows) => rows.length > 1 || Boolean(g.gpuSystemType || g.gpuCount))
      .map((g) => ({
        gpuSystemType: modelId(g.gpuSystemType) || undefined,
        gpuCount: g.gpuCount || undefined,
      })) ?? [];

  return {
    datacenterName: datacenterName || undefined,
    dataCenterId: specs.dataCenterId || undefined,
    commencementDate: specs.commencementDate || undefined,
    usageDuration: specs.usageDuration || undefined,
    gpuDepreciationYears: specs.gpuDepreciationYears ?? 5,
    gpuSystemType: modelId(specs.gpuSystemType) || undefined,
    gpuCount: specs.gpuCount || undefined,
    gpuSystems: gpuSystemsPayload.length > 0 ? gpuSystemsPayload : undefined,
    storageCapacity: specs.storageCapacity || undefined,
    diaBandwidth: specs.diaBandwidth || undefined,
    // 운영자 서류 분석에는 복원된 이용자 마진율을 전송하지 않는다.
  };
}

// 로그인 상태 복원 중이거나 계정이 바뀌면 다른 사용자 또는 게스트로 요청을 보내지 않는다.
async function firebaseToken(expectedUid?: string | null) {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (expectedUid !== undefined && (user?.uid ?? null) !== expectedUid) {
    throw new Error('로그인 상태가 변경되었습니다. 다시 시작해 주세요.');
  }
  if (!user) return null;
  const token = await user.getIdToken();
  if (!token || auth.currentUser?.uid !== user.uid) throw new Error('Firebase 로그인을 다시 확인하세요.');
  return token;
}

async function operatorHeaders(): Promise<Record<string, string>> {
  const token = await firebaseToken();
  return token ? { Authorization: 'Bearer ' + token } : {};
}

export async function requestPreview(
  docs: UploadedDataCenterDoc[],
  specs: AidcProjectSpecs,
  datacenterName?: string,
  signal?: AbortSignal
): Promise<Be1Preview> {
  validateRows(specs);
  if (specs.dataCenterId) {
    return parse<Be1Preview>(await fetch('/v1/intake/virtual-preview', {
      method: 'POST', headers: {'Content-Type': 'application/json', ...await operatorHeaders()},
      body: JSON.stringify(specsPayload(specs, datacenterName)), signal,
    }));
  }
  const form = new FormData();
  const skipped: string[] = [];
  for (const d of docs) {
    if (!d.base64Data) {
      skipped.push(d.originalFileName || d.name);
      continue;
    }
    form.append('files', base64ToBlob(d.base64Data), d.originalFileName || d.name);
  }
  if (skipped.length === docs.length) {
    throw new Be1RequestError(422, {
      error: '원본 파일이 있는 문서가 없습니다. 샘플 문서 대신 CSV·DOCX·PDF 파일을 직접 업로드하세요.',
      code: 'NO_FILE_CONTENT',
      details: skipped,
    });
  }
  form.append('specs', JSON.stringify(specsPayload(specs, datacenterName)));
  const standard = docs.some(d => /\.xlsx$/i.test(d.originalFileName || d.name));
  if (standard && docs.length !== 1) {
    throw new Be1RequestError(422, { error: '표준 XLSX는 단독으로 업로드하세요.', code: 'STANDARD_ONLY', details: [] });
  }
  const res = await fetch(standard ? '/v1/intake/standard-preview' : '/v1/intake/preview', { method: 'POST', headers: await operatorHeaders(), body: form, signal });
  return parse<Be1Preview>(res);
}

export function computeIntakeSignature(
  docs: UploadedDataCenterDoc[],
  specs: AidcProjectSpecs,
  datacenterName?: string
): string {
  const docPart = docs
    .map(
      (d) =>
        `${d.id}:${d.originalFileName || d.name}:${d.sizeBytes}:${d.base64Data ? d.base64Data.length : 0}`
    )
    .join('|');
  const specPart = JSON.stringify(specsPayload(specs, datacenterName));
  return `${docPart}::${specPart}`;
}

export interface Be1IntakeCheckState {
  status: 'idle' | 'checking' | 'verified' | 'blocked' | 'error';
  signature: string | null;
  preview: Be1Preview | null;
  errorMessage: string | null;
  errorDetails: string[];
  checkedAt: string | null;
}

export interface Be1AnalysisRunState {
  state: 'idle' | 'running' | 'completed' | 'failed';
  runId: string | null;
  stage: string | null;
  message: string | null;
}

export interface Be1ConfirmResult {
  intake_id: string;
  analysis: { id: string; state: string; events_url: string };
  reused: boolean;
}

export async function confirmSelections(
  intakeId: string,
  selections: Record<string, boolean>,
  name?: string
): Promise<Be1ConfirmResult> {
  const res = await fetch(`/v1/intake/${intakeId}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...await operatorHeaders() },
    body: JSON.stringify({ selections, ...(name ? { name } : {}) }),
  });
  return parse<Be1ConfirmResult>(res);
}

export interface Be1Progress {
  stage: string;
  message: string;
  status?: string;
}

/** SSE 구독. completed/failed 에서 스트림을 닫고 백엔드 저장 상태가 completed 인 경우에만 결과를 반환한다. */
export function followAnalysis(
  runId: string,
  onProgress: (p: Be1Progress) => void,
  onMessage: (text: string) => void,
  onReset?: () => void
): { promise: Promise<any>; cancel: () => void } {
  let source: EventSource | null = null;
  const promise = new Promise<any>((resolve, reject) => {
    source = new EventSource(`/v1/analyses/${runId}/events`);
    const seen = new Set<string>();
    source.addEventListener('progress', (e) => {
      const ev = e as MessageEvent;
      if (ev.lastEventId && seen.has(ev.lastEventId)) return;
      if (ev.lastEventId) seen.add(ev.lastEventId);
      const d = JSON.parse(ev.data);
      onProgress({ stage: d.stage, message: d.message, status: d.status });
    });
    source.addEventListener('agent_message', (e) => onMessage(JSON.parse((e as MessageEvent).data).text));
    source.addEventListener('reset', () => {
      seen.clear();
      onReset?.();
      onMessage('분석을 다시 시도합니다. 이전 진행 기록은 초기화됩니다.');
    });
    source.addEventListener('completed', async () => {
      source?.close();
      try {
        const saved = await parse<any>(await fetch(`/v1/analyses/${runId}`));
        if (saved?.state && saved.state !== 'completed') {
          reject(new Error(saved.error || `백엔드 분석이 완료 상태가 아닙니다 (${saved.state}).`));
          return;
        }
        resolve(saved);
      } catch (err) {
        reject(err);
      }
    });
    source.addEventListener('failed', (e) => {
      source?.close();
      let msg = '분석에 실패했습니다.';
      try {
        msg = JSON.parse((e as MessageEvent).data).message || msg;
      } catch {
        /* keep default */
      }
      reject(new Error(msg));
    });
    source.onerror = async () => {
      // 연결이 끊긴 경우: 이미 끝났는지 조회 (EventSource 는 자동 재연결)
      try {
        const saved = await parse<any>(await fetch(`/v1/analyses/${runId}`));
        if (saved.state === 'completed') {
          source?.close();
          resolve(saved);
        } else if (saved.state === 'failed' || saved.state === 'cancelled') {
          source?.close();
          reject(new Error(saved.error || '분석이 완료되지 않았습니다.'));
        }
      } catch {
        /* 재연결을 기다린다 */
      }
    };
  });
  return { promise, cancel: () => source?.close() };
}

export const formatWon = (v: number | null | undefined) =>
  v === null || v === undefined ? '-' : `${Math.round(v).toLocaleString('ko-KR')}원`;

export type VirtualCenter = {
  id: DataCenterId;
  name: string;
  cooling: string;
  utilityMw: number;
  itCapacityMw: number;
  itLoadRatio: number;
  estimatedOperatingPue: { annual: number };
  gpuSystems: { id: number; name: string; unit: string; maxSystemCountByTier: Record<string, number> }[];
  costAssumptions: { id: number; label: string; summary: string }[];
  costAssumptionNote: string;
};

export async function listVirtualCenters(signal: AbortSignal, requireBackend = false): Promise<VirtualCenter[]> {
  signal.throwIfAborted();
  if (TENANT_UI_PREVIEW && !requireBackend) return mockVirtualCenters();
  const centers = await parse<VirtualCenter[]>(await fetch('/v1/usage/centers', { signal, cache: 'no-store' }));
  if (!Array.isArray(centers) || !['A', 'B'].every(id => centers.some(c => c.id === id && c.gpuSystems?.length && c.costAssumptions?.length === 25))) {
    throw new Error('가상 센터 사양을 불러올 수 없습니다. 최신 BE 서버를 확인하세요.');
  }
  return centers;
}

export type UsageQuote = {
  usageMonths: number;
  marginRate: string;
  systemUnit: string;
  fxKrwPerUsd: number;
  utilization: number;
  centerItCapacityMw?: number;
  centerUtilityMw?: number;
  dataCenterId?: DataCenterId;
  dataCenterName?: string;
  requestedItKw?: number;
  allocatedShare?: number;
  costItems?: { label: string; amount: number }[];
  baseCost: number;
  markup: number;
  totalFee: number;
  averageMonthlyFee: number;
};

// 회원은 Firebase ID 토큰을 사용한다. 직접 비회원으로 시작한 경우만 임시 견적 토큰을 발급한다.
export async function requestTenantQuote(specs: AidcProjectSpecs, signal: AbortSignal, uid: string | null){
  const singleEntry = specs.gpuSystems?.[0];
  const tenantSpecs: AidcProjectSpecs = singleEntry
    ? {
        ...specs,
        gpuSystemType: singleEntry.gpuSystemType || specs.gpuSystemType,
        gpuCount: singleEntry.gpuCount || specs.gpuCount,
        gpuSystems: [singleEntry],
      }
    : specs;
  validateRows(tenantSpecs);
  const { dataCenterId, commencementDate, usageDuration, gpuCount, storageCapacity, diaBandwidth } = tenantSpecs;
  if (dataCenterId !== "A" && dataCenterId !== "B") throw new Error("가상 데이터센터를 먼저 선택하세요.");
  const marginRate = TENANT_UI_PREVIEW ? previewSupplierMarkup(dataCenterId) : tenantSpecs.marginRate;
  const gpuSystemType = modelId(tenantSpecs.gpuSystemType);
  const gpuSystems = specsPayload(tenantSpecs).gpuSystems;
  if (!commencementDate?.endsWith('-01') || !usageDuration || !gpuSystemType || !gpuCount ||
      !storageCapacity || !diaBandwidth?.trim() || !marginRate?.trim()) {
    throw new Error('시작일은 매월 1일로 지정하고 이용 조건을 모두 입력하세요.');
  }
  if (TENANT_UI_PREVIEW) {
    signal.throwIfAborted();
    const result = { executiveSummary: 'UI 미리보기용 가상 견적 (실제 BE 계산 아님)', usageQuote: mockTenantQuote({ dataCenterId, commencementDate, usageDuration,
      gpuSystemType, gpuCount, storageCapacity, diaBandwidth, marginRate }) };
    return { result, aidcSpecs: { dataCenterId, commencementDate, usageDuration, gpuSystemType,
      gpuCount, storageCapacity, diaBandwidth, marginRate,
      gpuSystems: gpuSystems?.map((row, i) => ({ ...row, id: tenantSpecs.gpuSystems![i].id })) } };
  }
  const post = (path: string, body: object, token?: string) => fetch('/v1/usage/' + path, {
    method: 'POST', signal, body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
  });
  let token = await firebaseToken(uid);
  if (uid === null) {
    const guest = await parse<{access_token: string}>(await post('guests', {accountType: 'tenant'}));
    token = guest?.access_token;
  }
  if (!token) throw new Error('견적용 인증을 완료하지 못했습니다.');
  // 대표 행과 전체 목록을 함께 보내며 문서 원문은 제외한다.
  const response = await post('quote', {
    dataCenterId, commencementDate, usageDuration, gpuSystemType, gpuCount, gpuSystems, storageCapacity, diaBandwidth, marginRate,
  }, token);
  const result = await parse<{ usageQuote: UsageQuote; executiveSummary: string }>(response);
  const { usageQuote } = result;
  if (!usageQuote || usageQuote.dataCenterId !== dataCenterId || ![usageQuote.baseCost, usageQuote.markup, usageQuote.totalFee, usageQuote.averageMonthlyFee]
      .every(Number.isSafeInteger)) throw new Error('견적 응답을 확인할 수 없습니다.');
  // 문서 원문과 인증 토큰은 이력에 저장하지 않는다.
  const aidcSpecs = { dataCenterId, commencementDate, usageDuration, gpuSystemType, gpuCount, storageCapacity, diaBandwidth, marginRate,
    gpuSystems: gpuSystems?.map((row, i) => ({ ...row, id: tenantSpecs.gpuSystems![i].id })),
  };
  return { result, aidcSpecs };
}

export type QuoteHistory = { historyId: string; title: string; executiveSummary: string; createdAt: string };
export type QuoteResult = Awaited<ReturnType<typeof requestTenantQuote>>;

async function historyHeaders(uid: string) {
  const token = await firebaseToken(uid);
  if (!token) throw new Error('로그인 후 이용해 주세요.');
  return { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
}

export async function listQuotes(uid: string, signal: AbortSignal) {
  if (TENANT_UI_PREVIEW) return [];
  return parse<QuoteHistory[]>(await fetch('/v1/dashboard-history?limit=30', {
    headers: await historyHeaders(uid), signal, cache: 'no-store',
  }));
}

export async function saveQuote(uid: string, quote: QuoteResult, signal: AbortSignal) {
  if (TENANT_UI_PREVIEW) throw new Error('미리보기 견적은 저장되지 않습니다.');
  const id = crypto.randomUUID();
  const now = Date.now();
  const entry = {
    id, runKey: now, sequenceNumber: now, createdAt: new Date(now).toISOString(),
    title: `${quote.aidcSpecs.dataCenterId}센터 · ${quote.aidcSpecs.gpuSystemType} · ${quote.aidcSpecs.usageDuration} · ${quote.aidcSpecs.marginRate}%`,
    memo: '', analysisRequest: '', timeframe: 'all', focusArea: 'all', documents: [], ...quote,
  };
  await parse(await fetch('/v1/dashboard-history/' + id + '/revisions/1', {
    method: 'PUT', signal, headers: await historyHeaders(uid), body: JSON.stringify({ entry }),
  }));
}

// 저장 당시의 견적을 복원한다. 최신 단가로 다시 계산하지 않는다.
export async function loadQuote(uid: string, id: string, signal: AbortSignal): Promise<QuoteResult> {
  const saved = await parse<{ snapshot: { entry: QuoteResult } }>(
    await fetch('/v1/dashboard-history/' + encodeURIComponent(id), {
      headers: await historyHeaders(uid), cache: 'no-store', signal,
    }));
  const entry = saved?.snapshot?.entry;
  const q = entry?.result?.usageQuote;
  if (!entry?.aidcSpecs || !q || ![q.baseCost, q.markup, q.totalFee, q.averageMonthlyFee].every(Number.isSafeInteger))
    throw new Error('저장된 이용 요금 결과가 없습니다.');
  return { aidcSpecs: entry.aidcSpecs, result: entry.result };
}
