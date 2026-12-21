import React from 'react';
import { TENANT_UI_PREVIEW } from '../../services/mockTenant';
import { Server } from 'lucide-react';
import {
  GPU_SYSTEM_CATALOG_BY_ID,
  STORAGE_CAPACITY_OPTIONS,
  STORAGE_TIER_KEY_MAP,
  resolveStoragePerGpuRequirement,
} from '../../data/gpuSystemSpecsData';
import type { AidcGpuSystemEntry, AidcProjectSpecs } from '../../types';
import { GpuSystemSelectorField } from './GpuSystemSelectorField';

const DURATION_YEAR_STEPS = [
  { years: 1, label: '1년', value: '1년 (12개월)' },
  { years: 2, label: '2년', value: '2년 (24개월)' },
  { years: 3, label: '3년', value: '3년 (36개월)' },
  { years: 4, label: '4년', value: '4년 (48개월)' },
  { years: 5, label: '5년(60개월)', value: '5년 (60개월)' },
];

const DIA_BANDWIDTH_PRESETS = [
  '1 Gbps',
  '5 Gbps',
  '10 Gbps',
  '50 Gbps',
  '100 Gbps',
  '400 Gbps',
];
const MARGIN_RATE_PRESETS = ['5', '10', '15', '20'];

interface AidcSpecsFormSectionProps {
  aidcSpecs: AidcProjectSpecs;
  isOperator: boolean;
  isTenant: boolean;
  allowedGpuNames?: readonly string[];
  gpuSystemEntries: AidcGpuSystemEntry[];
  monthInputDisplay: string;
  parsedDurationMonths: number | null;
  isDurationOverLimit: boolean;
  usageEndDate: string | null;
  sliderYears: number;
  onUpdateSpec: <K extends keyof AidcProjectSpecs>(
    key: K,
    value: AidcProjectSpecs[K]
  ) => void;
  onChangeAidcSpecs: (specs: AidcProjectSpecs) => void;
  onAddGpuSystem: () => void;
  onRemoveGpuSystem: (entryId: string) => void;
  onUpdateGpuSystemType: (entryId: string, val: string) => void;
  onUpdateGpuSystemCount: (entryId: string, rawCount: string) => void;
}

export const AidcSpecsFormSection: React.FC<AidcSpecsFormSectionProps> = ({
  aidcSpecs,
  isOperator,
  isTenant,
  allowedGpuNames,
  gpuSystemEntries,
  monthInputDisplay,
  parsedDurationMonths,
  isDurationOverLimit,
  usageEndDate,
  sliderYears,
  onUpdateSpec,
  onChangeAidcSpecs,
  onAddGpuSystem,
  onRemoveGpuSystem,
  onUpdateGpuSystemType,
  onUpdateGpuSystemCount,
}) => {
  return (
    <div className="card-enterprise p-6 sm:p-8 mb-8 bg-white">
      <div className="flex items-start gap-3 mb-6">
        <div className="w-9 h-9 rounded-[10px] bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
          <Server className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#172033]">
            AIDC 운영 및 인프라 사양 입력
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            사용 시점, 기간, GPU 시스템, 스토리지 용량 및 인터넷전용회선(DIA) 대역폭 조건을 입력하면 비용 산정에 함께 반영됩니다.
          </p>
          <div className="mt-2.5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 rounded-[8px] bg-slate-50 border border-slate-200 text-[11px] text-slate-600 tabular-nums">
            <span className="font-semibold text-[#172033]">기본 산정 반영 기준:</span>
            <span>
              달러 환율 <strong className="font-mono text-[#172033]">1,300원/USD</strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span>
              전기세 인상률 <strong className="font-mono text-[#172033]">3%</strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span>
              수도세 인상률 <strong className="font-mono text-[#172033]">3%</strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <span>
              물가인상률 <strong className="font-mono text-[#172033]">3%</strong> (보험료·세금 0%)
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {isOperator && <div>
          <label htmlFor="gpu-depreciation-years" className="block text-xs font-semibold text-[#172033] mb-2">GPU 관련 설비 감가상각 기간</label>
          <select id="gpu-depreciation-years" className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-[10px]"
            value={aidcSpecs.gpuDepreciationYears ?? 5}
            onChange={e => onUpdateSpec('gpuDepreciationYears', Number(e.target.value) as 3 | 4 | 5)}>
            {[3, 4, 5].map(y => <option key={y} value={y}>{y}년{y === 5 ? ' (기본)' : ''}</option>)}
          </select>
          <p className="mt-2 text-xs text-slate-500">GPU·스토리지·AI 네트워크 설비에 적용됩니다. 분석 기간과 별개입니다.</p>
        </div>}
        {/* 1. AIDC 사용 시점, GPU서버 가동 시점(Commencement date) */}
        <div>
          <label
            htmlFor="aidc-commencement-date"
            className="block text-xs font-semibold text-[#172033] mb-2"
          >
            1. AIDC 사용 시점, GPU서버 가동 시점(Commencement date)
          </label>
          <input
            id="aidc-commencement-date"
            type="date"
            value={aidcSpecs.commencementDate}
            onChange={(e) => onUpdateSpec('commencementDate', e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm text-[#172033] bg-slate-50 border border-slate-200 rounded-[10px] focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] font-sans tabular-nums"
          />
          <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">
            ※ 시작일은 매월 1일로 입력 요망
          </p>
        </div>

        {/* 2. AIDC 사용 기간 */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label
              htmlFor="aidc-usage-duration"
              className="block text-xs font-semibold text-[#172033]"
            >
              2. AIDC 사용 기간
            </label>
            {aidcSpecs.usageDuration && (
              <span className="text-[11px] font-mono font-semibold text-[#2563EB] tabular-nums">
                {aidcSpecs.usageDuration}
              </span>
            )}
          </div>

          <div className="relative">
            <input
              id="aidc-usage-duration"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={monthInputDisplay}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                onUpdateSpec('usageDuration', cleaned ? `${cleaned}개월` : '');
              }}
              placeholder="개월 수로만 입력해 주세요 (최대 60개월)"
              className={`w-full pl-3.5 pr-12 py-2.5 text-sm text-[#172033] bg-slate-50 border rounded-[10px] focus:outline-none focus:bg-white focus:ring-1 placeholder:text-slate-400 tabular-nums ${
                isDurationOverLimit
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                  : 'border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]'
              }`}
            />
            {monthInputDisplay && (
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                개월
              </span>
            )}
          </div>

          {/* Year-based slider bar ending at 5년(60개월) with pixel-aligned ticks */}
          <div className="mt-3 px-3.5 pt-3.5 pb-2.5 rounded-[10px] bg-slate-50 border border-slate-200/80">
            <div className="mx-7">
              <div className="relative h-5 flex items-center">
                {/* Track background & active fill */}
                <div className="absolute inset-x-0 h-2 rounded-full bg-slate-200 pointer-events-none overflow-hidden">
                  <div
                    className="h-full bg-[#2563EB] transition-all duration-150"
                    style={{
                      width: `calc(8px + (100% - 16px) * ${(sliderYears - 1) / 4})`,
                    }}
                  />
                </div>

                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  aria-label="AIDC 사용 기간 년수 선택 바 (1년~5년(60개월))"
                  value={sliderYears}
                  onChange={(e) => {
                    const years = Number(e.target.value);
                    onUpdateSpec('usageDuration', `${years}년 (${years * 12}개월)`);
                  }}
                  className="relative z-10 w-full h-5 bg-transparent appearance-none cursor-pointer focus:outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2563EB] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#2563EB] [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:shadow-sm"
                />
              </div>

              {/* Labels positioned to match exact thumb center at each step */}
              <div className="relative h-8 mt-1">
                {DURATION_YEAR_STEPS.map((step) => {
                  const isActive =
                    aidcSpecs.usageDuration === step.value ||
                    parsedDurationMonths === step.years * 12;
                  const fraction = (step.years - 1) / 4;
                  return (
                    <button
                      key={step.years}
                      type="button"
                      onClick={() => onUpdateSpec('usageDuration', step.value)}
                      style={{
                        left: `calc(8px + (100% - 16px) * ${fraction})`,
                      }}
                      className="absolute top-0 -translate-x-1/2 flex flex-col items-center gap-0.5 cursor-pointer group"
                    >
                      <span
                        className={`w-[2px] h-1.5 rounded-full transition-colors ${
                          isActive
                            ? 'bg-[#2563EB]'
                            : 'bg-slate-300 group-hover:bg-slate-500'
                        }`}
                      />
                      <span
                        className={`text-[11px] font-mono tabular-nums whitespace-nowrap px-1.5 py-0.5 rounded-[5px] transition-colors ${
                          isActive
                            ? 'bg-blue-100 text-[#2563EB] font-bold'
                            : 'text-slate-500 group-hover:text-[#172033]'
                        }`}
                      >
                        {step.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">
            ※ AIDC 사용 기간은 통상적인 GPU System 내용연수인 최대 60개월까지 입력 가능합니다.
          </p>

          {isDurationOverLimit && (
            <p className="mt-1 text-[11px] font-semibold text-red-600">
              최대 60개월(5년) 이내로 입력해 주세요.
            </p>
          )}

          <div className="mt-3">
            <span className="block text-xs font-semibold text-[#172033] mb-1.5">
              AIDC 사용 기간 종료일
            </span>
            <div
              aria-live="polite"
              className={`w-full px-3.5 py-2.5 text-xs rounded-[10px] border transition-colors leading-relaxed ${
                usageEndDate
                  ? 'bg-blue-50/60 border-blue-200 text-[#172033] font-semibold tabular-nums'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              {usageEndDate ??
                (isDurationOverLimit
                  ? '사용 기간을 최대 60개월(5년) 이내로 입력하면 종료일이 계산됩니다.'
                  : '가동 시점(Commencement date)과 사용 기간을 입력하면 연도-월-일 형태로 자동 표시됩니다.')}
            </div>
          </div>
        </div>

        {/* 3. 사용하고자 하는 GPU System 종류를 선택하시오. */}
        <GpuSystemSelectorField
          isOperator={isOperator}
          allowedGpuNames={allowedGpuNames}
          aidcSpecs={aidcSpecs}
          gpuSystemEntries={gpuSystemEntries}
          onAddGpuSystem={onAddGpuSystem}
          onRemoveGpuSystem={onRemoveGpuSystem}
          onUpdateGpuSystemType={onUpdateGpuSystemType}
          onUpdateGpuSystemCount={onUpdateGpuSystemCount}
          onChangeAidcSpecs={onChangeAidcSpecs}
        />

        {/* 스토리지 산정 공식 및 출처 참고 */}
        <div className="rounded-[12px] border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-[11px] text-slate-600 leading-relaxed">
          <div className="space-y-0.5 font-medium text-[#172033]">
            <p>※ 스토리지 산정 공식: 결과값 = GPU 개수 × 고정 계수 (세대·VRAM 무관 가상치)</p>
            <p>※ 이중화·SW·3년 지원 포함 외부 스토리지 추정치 (내부 NVMe 제외)</p>
          </div>

          <div className="overflow-x-auto rounded-[8px] border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-[11px] tabular-nums">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 text-[#172033]">
                  <th className="py-2 px-3 font-bold whitespace-nowrap">스토리지 구분</th>
                  <th className="py-2 px-3 font-bold whitespace-nowrap">공유 성능형 (GPU 1개당)</th>
                  <th className="py-2 px-3 font-bold whitespace-nowrap">오브젝트/백업 (GPU 1개당)</th>
                  <th className="py-2 px-3 font-bold whitespace-nowrap">읽기 목표 대역폭 (GPU 1개당)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                <tr>
                  <td className="py-2 px-3 font-semibold text-[#172033] whitespace-nowrap">
                    최소형 PoC / 추론중심
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 0.25 TiB</td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 1.25 TiB</td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 0.25–0.5 GB/s</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-[#172033] whitespace-nowrap">
                    표준형
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 1.25 TiB</td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 5 TiB</td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 1–2 GB/s</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-semibold text-[#172033] whitespace-nowrap">
                    대규모 학습형
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 3.75 TiB</td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 12.5 TiB</td>
                  <td className="py-2 px-3 whitespace-nowrap">GPU 수 × 3.75–5 GB/s</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 4. Storage 구축 용량을 선택하시오. */}
        <div>
          {(() => {
            const tierKey = STORAGE_TIER_KEY_MAP[aidcSpecs.storageCapacity];
            const selectedIds = Array.from(new Set(gpuSystemEntries
              .map(g => g.gpuSystemType)
              .filter(id => Boolean(GPU_SYSTEM_CATALOG_BY_ID[id]))));

            const handleStorageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
              const val = e.target.value;
              const primaryGpuType = isOperator
                ? (gpuSystemEntries.find((g) => GPU_SYSTEM_CATALOG_BY_ID[g.gpuSystemType])?.gpuSystemType ?? '')
                : aidcSpecs.gpuSystemType;
              onChangeAidcSpecs({
                ...aidcSpecs,
                storageCapacity: val,
                storagePerGpuRequirement: resolveStoragePerGpuRequirement(
                  primaryGpuType,
                  val
                ),
              });
            };

            const selectElement = (
              <select
                id="aidc-storage-capacity"
                value={
                  (STORAGE_CAPACITY_OPTIONS as readonly string[]).includes(aidcSpecs.storageCapacity)
                    ? aidcSpecs.storageCapacity
                    : ''
                }
                onChange={handleStorageChange}
                className="w-full min-h-[42px] px-3.5 py-2.5 text-sm text-[#172033] bg-slate-50 border border-slate-200 rounded-[10px] focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
              >
                <option value="">Storage 구축 용량을 선택하세요</option>
                {STORAGE_CAPACITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            );

            const parseRequirementValues = (raw: string) => {
              const sharedMatch = raw.match(/공유 성능형\s+([^;]+)/);
              const objectMatch = raw.match(/오브젝트\/백업\s+([^;]+)/);
              const readMatch = raw.match(/읽기 목표\s+([^;(]+)/);
              return {
                shared: sharedMatch?.[1]?.trim() ?? '-',
                object: objectMatch?.[1]?.trim() ?? '-',
                read: readMatch?.[1]?.trim() ?? '-',
              };
            };

            const renderRequirementLine = (
              values: { shared: string; object: string; read: string } | null,
              prefix?: string
            ) => (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {prefix && (
                  <strong className="text-[#172033] mr-0.5">{prefix}:</strong>
                )}
                <span>
                  <span className="text-slate-600">공유 성능형</span>{' '}
                  <strong
                    className={
                      values
                        ? 'text-[#2563EB] font-semibold tabular-nums'
                        : 'text-slate-400 font-normal'
                    }
                  >
                    {values ? values.shared : '-'}
                  </strong>
                </span>
                <span className="text-slate-300" aria-hidden="true">|</span>
                <span>
                  <span className="text-slate-600">오브젝트/백업</span>{' '}
                  <strong
                    className={
                      values
                        ? 'text-[#2563EB] font-semibold tabular-nums'
                        : 'text-slate-400 font-normal'
                    }
                  >
                    {values ? values.object : '-'}
                  </strong>
                </span>
                <span className="text-slate-300" aria-hidden="true">|</span>
                <span>
                  <span className="text-slate-600">읽기 목표</span>{' '}
                  <strong
                    className={
                      values
                        ? 'text-[#2563EB] font-semibold tabular-nums'
                        : 'text-slate-400 font-normal'
                    }
                  >
                    {values ? values.read : '-'}
                  </strong>
                </span>
              </div>
            );

            const hasMatchedRequirement = Boolean(tierKey && selectedIds.length > 0);
            const requirementContent =
              hasMatchedRequirement && tierKey ? (
                <div className="space-y-1 w-full">
                  {selectedIds.map((id) => {
                    const item = GPU_SYSTEM_CATALOG_BY_ID[id];
                    if (!item) return null;
                    return (
                      <React.Fragment key={id}>
                        {renderRequirementLine(
                          parseRequirementValues(item.storageRequirements[tierKey]),
                          selectedIds.length > 1
                            ? `${item.lineup} ${item.generation}`
                            : undefined
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              ) : (
                renderRequirementLine(null)
              );

            if (!isOperator) {
              return (
                <div className="grid grid-cols-1 sm:grid-cols-[minmax(280px,300px)_minmax(0,1fr)] gap-3 items-stretch">
                  <div className="flex flex-col">
                    <label
                      htmlFor="aidc-storage-capacity"
                      className="block text-xs font-semibold text-[#172033] mb-2"
                    >
                      4. Storage 구축 용량을 선택하세요.
                    </label>
                    {selectElement}
                  </div>

                  <div className="min-w-0 flex flex-col">
                    <span className="block text-xs font-semibold text-[#172033] mb-2">
                      GPU System 1개당 Storage 필요량
                    </span>
                    <div
                      aria-live="polite"
                      className={`w-full flex-1 min-h-[42px] px-3.5 py-2.5 text-xs rounded-[10px] border transition-colors flex items-center leading-snug break-keep ${
                        hasMatchedRequirement
                          ? 'bg-blue-50/60 border-blue-200 text-[#172033]'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {requirementContent}
                    </div>
                  </div>
                </div>
              );
            }

            const hasMatchedPrice = hasMatchedRequirement;
            const priceBoxContent = hasMatchedPrice && tierKey ? (
              <div className="space-y-1">
                {selectedIds.map((id) => {
                  const item = GPU_SYSTEM_CATALOG_BY_ID[id];
                  if (!item) return null;
                  return (
                    <div key={id}>
                      {selectedIds.length > 1 && (
                        <strong className="mr-1.5 text-[#172033]">
                          {item.lineup} {item.generation}:
                        </strong>
                      )}
                      <strong className="font-mono text-[#2563EB]">
                        {item.storagePricesUsd[tierKey]}
                      </strong>
                    </div>
                  );
                })}
              </div>
            ) : tierKey ? (
              'GPU 선택 시 표시'
            ) : (
              '구축 용량 선택 시 표시'
            );

            return (
              <>
                <label
                  htmlFor="aidc-storage-capacity"
                  className="block text-xs font-semibold text-[#172033] mb-2"
                >
                  4. Storage 구축 용량을 선택하세요.
                </label>
                {selectElement}

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(160px,180px)] gap-3 items-stretch">
                  <div className="min-w-0 flex flex-col">
                    <span className="block text-xs font-semibold text-[#172033] mb-1.5">
                      GPU System 1개당 Storage 필요량
                    </span>
                    <div
                      aria-live="polite"
                      className={`w-full flex-1 min-h-[42px] px-3.5 py-2.5 text-xs rounded-[10px] border transition-colors flex items-center leading-snug break-keep ${
                        hasMatchedRequirement
                          ? 'bg-blue-50/60 border-blue-200 text-[#172033]'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {requirementContent}
                    </div>
                  </div>

                  <div className="min-w-0 flex flex-col">
                    <span className="block text-xs font-semibold text-[#172033] mb-1.5">
                      Storage 구매가
                    </span>
                    <div
                      aria-live="polite"
                      className={`w-full flex-1 min-h-[42px] px-3.5 py-2.5 text-xs rounded-[10px] border transition-colors flex items-center leading-snug whitespace-nowrap ${
                        hasMatchedPrice
                          ? 'bg-blue-50/60 border-blue-200 text-[#172033] font-medium tabular-nums'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      {priceBoxContent}
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </div>

        {/* 5. 사용하고자 하는 인터넷전용회선(DIA) Bandwidth 를 입력하시오. */}
        <div>
          <label
            htmlFor="aidc-dia-bandwidth"
            className="block text-xs font-semibold text-[#172033] mb-2"
          >
            5. 사용하고자 하는 인터넷전용회선(DIA) Bandwidth 를 입력하시오.
          </label>
          <input
            id="aidc-dia-bandwidth"
            type="text"
            value={aidcSpecs.diaBandwidth}
            onChange={(e) => onUpdateSpec('diaBandwidth', e.target.value)}
            placeholder="5 Gbps"
            className="w-full px-3.5 py-2.5 text-sm text-[#172033] bg-slate-50 border border-slate-200 rounded-[10px] focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-slate-400"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {DIA_BANDWIDTH_PRESETS.map((bw) => (
              <button
                key={bw}
                type="button"
                onClick={() => onUpdateSpec('diaBandwidth', bw)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-[6px] border transition-colors cursor-pointer ${
                  aidcSpecs.diaBandwidth === bw
                    ? 'bg-blue-50 text-[#2563EB] border-blue-200 font-semibold'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {bw}
              </button>
            ))}
          </div>

          <div className="mt-3 rounded-[12px] border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-[11px] text-slate-600 leading-relaxed">
            <div className="space-y-0.5">
              <div className="font-medium text-[#172033]">
                1 Gbps당 월 3,500,000원 (시뮬레이션 가상치)
              </div>
              <div className="text-slate-500">
                ※ 본 회선 단가는 시뮬레이션용 가정치이며, 실제 통신사 계약·견적과 다를 수 있습니다.
              </div>
            </div>

            <div className="overflow-x-auto rounded-[8px] border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse text-[11px] tabular-nums">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-200 text-[#172033]">
                    <th className="py-2 px-3 font-bold">규모</th>
                    <th className="py-2 px-3 font-bold whitespace-nowrap">대역폭</th>
                    <th className="py-2 px-3 font-bold whitespace-nowrap">월 예상 비용</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  <tr>
                    <td className="py-2 px-3 font-semibold text-[#172033]">
                      소규모 (8 GPU 이하 / 1 Server 수준)
                    </td>
                    <td className="py-2 px-3 font-semibold text-[#172033] whitespace-nowrap">
                      1 ~ 3 Gbps
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      월 350만 ~ 1,050만 원
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-semibold text-[#172033]">
                      중규모 (80 ~ 240 GPU / 10 ~ 30 Server 수준)
                    </td>
                    <td className="py-2 px-3 font-semibold text-[#172033] whitespace-nowrap">
                      5 ~ 20 Gbps
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      월 1,750만 ~ 7,000만 원
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-semibold text-[#172033]">
                      대규모 (72 GPU NVL72 랙 이상 ~ 800 GPU 수준)
                    </td>
                    <td className="py-2 px-3 font-semibold text-[#172033] whitespace-nowrap">
                      100 Gbps 이상
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      월 3억 5,000만 원~
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* 6. 목표 마진율 입력 (GPU·센터 이용자 전용) */}
        {isTenant && !TENANT_UI_PREVIEW && (
          <div>
            <label
              htmlFor="aidc-margin-rate"
              className="block text-xs font-semibold text-[#172033] mb-2"
            >
              6. 목표 마진율(%)을 입력하시오.
            </label>
            <div className="relative">
              <input
                id="aidc-margin-rate"
                type="text"
                inputMode="decimal"
                value={aidcSpecs.marginRate ?? ''}
                onChange={(e) => {
                  const cleaned = e.target.value
                    .replace(/[^0-9.]/g, '')
                    .replace(/(\..*)\./g, '$1');
                  onUpdateSpec('marginRate', cleaned);
                }}
                placeholder="원가 기준(원가 × (1 + 마진율))"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm text-[#172033] bg-slate-50 border border-slate-200 rounded-[10px] focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] placeholder:text-slate-400 tabular-nums"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                %
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {MARGIN_RATE_PRESETS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onUpdateSpec('marginRate', rate)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-[6px] border transition-colors cursor-pointer tabular-nums ${
                    aidcSpecs.marginRate === rate
                      ? 'bg-blue-50 text-[#2563EB] border-blue-200 font-semibold'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">
              ※ GPU·센터 이용자의 예상 이용요금 산정 시 원가에 반영할 목표 마진율(%)을 입력해 주세요.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
