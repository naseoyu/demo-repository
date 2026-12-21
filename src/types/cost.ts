/**
 * Data Center Cost Intelligence - Core Taxonomy and Data Models
 */

// Classification of Cost Behavior
export type CostClassification =
  | 'fixed'            // 고정비
  | 'usage_based'      // 사용량 연동 비용
  | 'depreciation'     // 자산 감가상각비
  | 'maintenance'      // 수선유지비
  | 'conditional';     // 조건부 입력 비용

// Entry Status (Preventing arbitrary 0 won or estimated values)
export type CostEntryStatus =
  | 'entered'          // 정상 입력됨
  | 'not_entered'      // 미입력 상태
  | 'excluded';        // 산정 제외 상태

// 11 Primary Cost Analysis Items
export interface CoreCostItem {
  id: string;
  itemNumber: number;
  name: string;
  category: string;
  classification: CostClassification;
  description: string;
  customText?: string;
  status: CostEntryStatus;
  amountUsd?: number;
  monthlyAmountUsd?: number;
  subItems?: Array<{
    name: string;
    description: string;
    status: CostEntryStatus;
    amountUsd?: number;
  }>;
}

export interface CostItemInspection {
  itemNumber: number;
  name: string;
  existsInDocument?: boolean;
  detectedValue?: string | number;
  estimatedValue?: string | number;
  includeEstimate?: boolean;
}

// Additional / Conditional Cost Items
export interface ConditionalCostItem {
  id: string;
  name: string;
  classification: CostClassification;
  conditionDescription: string;
  status: CostEntryStatus; // 'not_entered' | 'entered' | 'excluded'
  amountUsd?: number;
  growthRatePercent?: number; // e.g. 수도세 인상률 적용
}

// 3-Stage Analysis Step Model
export type AnalysisStepId = 1 | 2 | 3;

export interface AnalysisStepInfo {
  step: AnalysisStepId;
  title: string;
  subtitle: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
}

// Uploaded Document Model (supports multiple documents & optional base64 PDF payload)
export interface UploadedDataCenterDoc {
  id: string;
  name: string;
  originalFileName?: string;
  isCustomTitle?: boolean;
  sizeBytes: number;
  uploadedAt: Date;
  pageCount: number;
  sourceType: 'local_upload' | 'preset_sample';
  documentSummary?: string;
  base64Data?: string;
  note?: string;
}

// User Analysis Scope Options
export type AnalysisTimeframe = 'all' | '1y' | '3y' | '5y';
export type AnalysisFocusArea = 'all' | 'power' | 'depreciation' | 'opex_only' | 'maintenance';

// Individual GPU System entry (one row per distinct model)
export interface AidcGpuSystemEntry {
  id: string;
  gpuSystemType: string;
  gpuConfig?: string;
  gpuCoolingType?: string;
  gpuCount?: string;
}

// User-entered AIDC Infrastructure & Operation Specifications on Upload Page
export type DataCenterId = "A" | "B";

export interface AidcProjectSpecs {
  dataCenterId?: DataCenterId; // 이용자 가상 센터 사양
  commencementDate: string; // 1. AIDC 사용 시점, GPU서버 가동 시점(Commencement date)
  usageDuration: string;    // 2. AIDC 사용 기간
  gpuDepreciationYears?: 3 | 4 | 5; // 구축자 전용, 기본 5년
  usageEndDate?: string;    // AIDC 사용 기간 종료일 (YYYY-MM-DD)
  gpuSystemType: string;    // 3. 사용하고자 하는 GPU System 종류를 선택하시오.
  gpuConfig?: string;       // GPU 구성
  gpuCoolingType?: string;  // 데이터센터 권장 냉각 방식
  storageCapacity: string;  // 4. Storage 구축 용량을 선택하시오.
  storagePerGpuRequirement?: string; // GPU System 1개당 Storage 필요량
  diaBandwidth: string;     // 5. 사용하고자 하는 인터넷전용회선(DIA) Bandwidth 를 입력하시오.
  gpuCount?: string;        // [BE1] GPU System 개수 (기준 Excel 모델 ●Input_Output!C55)
  gpuSystems?: AidcGpuSystemEntry[]; // 운영자·이용자 공통 복수 GPU System 입력 목록
  marginRate?: string;      // 6. GPU·센터 이용자용 마진율(%)
}

// [BE1] 확정 데이터 Agent 분석 리포트 (BE2 /v1/analyses/{id} result.report)
export interface Be1ReportBlock {
  id: string;
  text: string;
  evidence_refs?: string[];
}

export interface Be1AnalysisReport {
  analysisId: string;
  title: string;
  blocks: Be1ReportBlock[];
  summary: string;
  metrics: Record<string, string | null>;
  estimatesApplied: string[];
  costs?: {
    scopeTotals?: Record<string, number>;
    annualForecast?: ConfirmedAnnualForecast | null;
    periods: {period: string; actual: number; approved_estimate: number; total: number; included_items: number}[];
    items: {item_number: number; label: string; cells: {period: string; value: number | null; origin: string}[]}[];
  };
}

// 대시보드 표시용 분석 결과 (BE1 Agent 결과를 MissingCostSelectionModal 에서 변환)
export interface CustomAnalysisResult {
  appliedScopeLabel: string;
  executiveSummary: string;
  keyMetrics: Array<{
    label: string;
    value: string;
    context: string;
  }>;
  highlightedItemNumbers: number[];
  itemInsights: Array<{
    itemNumber: number;
    focusNote: string;
    priority: 'high' | 'medium' | 'normal' | string;
  }>;
  documentInsights: Array<{
    documentName: string;
    detectedFocus: string;
    keyFindings: string;
  }>;
  recommendations: Array<{
    title: string;
    impactEstimate: string;
    actionDetail: string;
  }>;
  forecast25Data?: {
    hasExtractedForecast: boolean;
    periods: ForecastPeriodMeta[];
    matrix: Record<number, Record<ForecastPeriodKey, number>>;
  };
  generatedAt?: string;
  modelUsed?: string;
  be1Report?: Be1AnalysisReport; // [BE1] 있으면 BE1 Agent 분석 결과
  monthlyElectricity?: MonthlyElectricitySeries;
}

export interface MonthlyElectricityPoint {
  monthKey: string;       // 정렬/중복 제거 키 (예: '2026-01', 'M-01')
  label: string;          // 화면 표시 라벨 (예: '2026-01', '1월')
  amountKrw: number;      // 원(KRW) 기준 금액
  usageKwh?: number;      // 문서에 전력 사용량(kWh)이 있는 경우
  sourceDocName: string;  // 참고한 업로드 서류명
  rawValueText?: string;  // 원본 표기 문자열
}

export interface MonthlyElectricitySeries {
  points: MonthlyElectricityPoint[];
  sourceDocNames: string[];
  unitDetected: '원' | '천원' | '만원' | '백만원' | '억원';
  extractionMethod: 'be_result' | 'document_parse';
}

// Persistent Left-Sidebar LLM Chat Message
export interface PromptChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  timestamp: Date;
}

// Saved Analysis Run History Snapshot (001, 002, ...)
export interface AnalysisHistoryEntry {
  id: string;
  runKey: number;
  sequenceNumber: number;
  title: string;
  memo: string;
  analysisRequest: string;
  timeframe: AnalysisTimeframe;
  focusArea: AnalysisFocusArea;
  aidcSpecs: AidcProjectSpecs;
  documents: UploadedDataCenterDoc[];
  result: CustomAnalysisResult | null;
  createdAt: string;
  isAdditional?: boolean;
  addedDocCount?: number;
}

// Payload submitted when running an additional document analysis from DashboardPreviewPage
export interface AdditionalAnalysisPayload {
  newDocs: UploadedDataCenterDoc[];
  title: string;
  memo: string;
  request: string;
  includeExistingDocs: boolean;
}

// Screen Routing
export type ServicePage = 'landing' | 'upload' | 'analysis_loading' | 'dashboard_preview';

// 25-item / 12-item Annual Cost Forecast Matrix Types
export type ForecastUnitMode = 'won' | 'eok';

export interface ForecastPeriodMeta {
  key: 'yMinus1' | 'y0' | 'yPlus1' | 'yPlus2' | 'yPlus3' | 'yPlus4';
  label: string;
  startDate: string; // 기초 (YYYY-MM-DD)
  endDate: string;   // 기말 (YYYY-MM-DD)
  months: number;    // 사용개월수
}

export type ForecastPeriodKey = ForecastPeriodMeta['key'];

export interface ForecastCostItemMeta {
  itemNumber: number;
  name: string;
  group12Number: number;
  group12Name: string;
  color: string;
}

export interface ConfirmedAnnualForecast {
  periods: (ForecastPeriodMeta & { source_periods: string[] })[];
  items: { item_number: number; label: string; cells: {
    period: ForecastPeriodKey; actual: number; approved_estimate: number; total: number | null;
    included_months: number; missing_months: number;
  }[] }[];
}

export type ForecastCoverage = { count: number; missing: number; actual: number; estimate: number };

export interface ForecastCostRow {
  itemNumber: number;
  name: string;
  values: Record<ForecastPeriodKey, number>;
  total: number;
  monthlyAvg: number;
  color: string;
  subLabel?: string;
  coverage?: Partial<Record<ForecastPeriodKey, ForecastCoverage>>;
}

export type UserAccountType = 'operator' | 'tenant';

export const USER_ACCOUNT_TYPE_META: Record<
  UserAccountType,
  {
    shortLabel: string;
    registerTitle: string;
    startHeading: string;
    description: string;
  }
> = {
  operator: {
    shortLabel: '구축·운영자',
    registerTitle: '구축·운영자 가입',
    startHeading: '운영사(구축·운영)로 시작하기',
    description: '데이터센터 구축 및 25개 항목 기반 운영 원가 분석',
  },
  tenant: {
    shortLabel: 'GPU·센터 이용자',
    registerTitle: 'GPU·센터 이용자 가입',
    startHeading: '이용자(임차·활용)로 시작하기',
    description: '사용 기간·GPU·스토리지·회선 조건으로 예상 이용요금 계산',
  },
};

export interface AuthUser {
  id: string;
  username: string;
  accountType?: UserAccountType;
  email?: string;
  createdAt?: string;
}

