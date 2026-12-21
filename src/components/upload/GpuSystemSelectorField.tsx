import React from 'react';
import { Trash2 } from 'lucide-react';
import {
  GPU_SYSTEM_CATALOG_BY_ID,
} from '../../data/gpuSystemSpecsData';
import type { AidcGpuSystemEntry, AidcProjectSpecs } from '../../types';

export const GPU_SYSTEM_OPTIONS = [
  '1_NVIDIA DGX H100',
  '2_NVIDIA DGX H200',
  '3_NVIDIA DGX GB200',
  '4_NVIDIA DGX GB300',
  '5_NVIDIA DGX GB200 NVL72',
  '6_NVIDIA DGX GB300 NVL72',
  '7_OEM HGX H100',
  '8_OEM HGX H200',
  '9_OEM HGX GB200',
  '10_OEM HGX GB300',
  '11_OEM HGX GB200 NVL72',
  '12_OEM HGX GB300 NVL72',
] as const;

export const GPU_SYSTEM_SPECS: Record<string, { gpuConfig: string; coolingType: string }> = {
  '1_NVIDIA DGX H100': {
    gpuConfig: '8 GPU / 1 server',
    coolingType: 'Air Cooling',
  },
  '2_NVIDIA DGX H200': {
    gpuConfig: '8 GPU / 1 server',
    coolingType: 'Air Cooling',
  },
  '3_NVIDIA DGX GB200': {
    gpuConfig: '4 GPU + 2 Grace CPU / compute tray (1 server)',
    coolingType: 'Direct Liquid Cooling',
  },
  '4_NVIDIA DGX GB300': {
    gpuConfig: '4 GPU + 2 Grace CPU / compute tray (1 server)',
    coolingType: 'Direct Liquid Cooling',
  },
  '5_NVIDIA DGX GB200 NVL72': {
    gpuConfig: '72 GPU / 1 rack',
    coolingType: 'Direct Liquid Cooling',
  },
  '6_NVIDIA DGX GB300 NVL72': {
    gpuConfig: '72 GPU / 1 rack',
    coolingType: 'Direct Liquid Cooling',
  },
  '7_OEM HGX H100': {
    gpuConfig: '8 GPU / Dell 6U or Supermicro 8U server',
    coolingType: 'Air Cooling',
  },
  '8_OEM HGX H200': {
    gpuConfig: '8 GPU / Dell 6U or Supermicro 8U server',
    coolingType: 'Air Cooling',
  },
  '9_OEM HGX GB200': {
    gpuConfig: '4 GPU + 2 Grace CPU / 1U liquid-cooled node (1 server)',
    coolingType: 'Direct Liquid Cooling',
  },
  '10_OEM HGX GB300': {
    gpuConfig: '4 GPU + 2 Grace CPU / liquid-cooled compute tray (1 server)',
    coolingType: 'Direct Liquid Cooling',
  },
  '11_OEM HGX GB200 NVL72': {
    gpuConfig: '72 GPU / 1 rack',
    coolingType: 'Direct Liquid Cooling',
  },
  '12_OEM HGX GB300 NVL72': {
    gpuConfig: '72 GPU / 1 rack',
    coolingType: 'Direct Liquid Cooling',
  },
};

interface GpuSystemSelectorFieldProps {
  isOperator: boolean;
  allowedGpuNames?: readonly string[];
  aidcSpecs: AidcProjectSpecs;
  gpuSystemEntries: AidcGpuSystemEntry[];
  onAddGpuSystem: () => void;
  onRemoveGpuSystem: (entryId: string) => void;
  onUpdateGpuSystemType: (entryId: string, val: string) => void;
  onUpdateGpuSystemCount: (entryId: string, rawCount: string) => void;
  onChangeAidcSpecs: (specs: AidcProjectSpecs) => void;
}

function formatGpuConfigDisplay(raw: string): string {
  return raw
    .replace(/\b1 server\b/gi, '1 Server')
    .replace(/\b1 rack\b/gi, '1 Rack')
    .replace(/\bserver$/i, 'Server');
}

function formatVramDisplay(raw: string): string {
  return raw
    .replace(/\s*x(\d+)/gi, ' × $1')
    .replace(/\s+HBM\S*$/i, '')
    .trim();
}

function formatSystemPowerDisplay(itPowerKw: string, systemUnit: string): string {
  const unit = systemUnit.replace(/^1\s+/, '').trim();
  return unit ? `${itPowerKw} / ${unit}` : itPowerKw;
}

const GpuSpecSummaryBox: React.FC<{
  gpuSystemType: string;
  isOperator: boolean;
}> = ({ gpuSystemType, isOperator }) => {
  const selectedSpec = GPU_SYSTEM_SPECS[gpuSystemType];
  const catalogItem = GPU_SYSTEM_CATALOG_BY_ID[gpuSystemType];

  if (!selectedSpec && !catalogItem) {
    return (
      <div
        aria-live="polite"
        className="px-3 py-2 rounded-[10px] bg-white border border-slate-200 text-[11px] text-slate-400 leading-snug sm:whitespace-nowrap overflow-x-auto"
      >
        {isOperator
          ? 'GPU System을 선택하면 구성, VRAM, 전력, 냉각 방식, 구매가가 표시됩니다.'
          : 'GPU System을 선택하면 구성, VRAM, 전력, 냉각 방식이 표시됩니다.'}
      </div>
    );
  }

  const gpuConfigText = formatGpuConfigDisplay(
    selectedSpec?.gpuConfig ?? catalogItem?.gpuConfigUnit ?? '-'
  );
  const vramText = catalogItem ? formatVramDisplay(catalogItem.vramSpec) : '-';
  const systemPowerText = catalogItem
    ? formatSystemPowerDisplay(catalogItem.itPowerKw, catalogItem.systemUnit)
    : '-';
  const coolingText =
    selectedSpec?.coolingType ?? catalogItem?.coolingType ?? '-';

  return (
    <div
      aria-live="polite"
      className={`py-2 rounded-[10px] bg-blue-50/50 border border-blue-200 text-[11px] text-slate-600 flex items-center tabular-nums leading-snug overflow-x-auto whitespace-nowrap ${
        isOperator
          ? 'px-3 justify-between gap-x-2'
          : 'px-4 justify-evenly gap-x-3'
      }`}
    >
      <span className="shrink-0">
        구성 <strong className="text-[#172033]">{gpuConfigText}</strong>
      </span>
      {catalogItem && (
        <>
          <span className="text-slate-300 shrink-0" aria-hidden="true">|</span>
          <span className="shrink-0">
            VRAM <strong className="text-[#172033]">{vramText}</strong>
          </span>
          <span className="text-slate-300 shrink-0" aria-hidden="true">|</span>
          <span className="shrink-0">
            전력{' '}
            <strong className="text-[#172033] font-mono">
              {systemPowerText}
            </strong>
          </span>
        </>
      )}
      <span className="text-slate-300 shrink-0" aria-hidden="true">|</span>
      <span className="shrink-0">
        냉각 방식 <strong className="text-[#172033]">{coolingText}</strong>
      </span>
      {isOperator && catalogItem && (
        <>
          <span className="text-slate-300 shrink-0" aria-hidden="true">|</span>
          <span className="shrink-0">
            구매가{' '}
            <strong className="font-mono text-[#2563EB]">
              {catalogItem.systemPriceUsd}
            </strong>
          </span>
        </>
      )}
    </div>
  );
};

export const GpuSystemSelectorField: React.FC<GpuSystemSelectorFieldProps> = ({
  isOperator,
  allowedGpuNames,
  gpuSystemEntries,
  onAddGpuSystem,
  onRemoveGpuSystem,
  onUpdateGpuSystemType,
  onUpdateGpuSystemCount,
}) => {
    const options = allowedGpuNames ? GPU_SYSTEM_OPTIONS.filter(opt => allowedGpuNames.includes(opt)) : GPU_SYSTEM_OPTIONS;
    const selected = gpuSystemEntries.filter(row => row.gpuSystemType);
    const cooling = GPU_SYSTEM_CATALOG_BY_ID[selected[0]?.gpuSystemType]?.coolingType;
    const capacity = GPU_SYSTEM_OPTIONS.filter(opt =>
      !cooling || GPU_SYSTEM_CATALOG_BY_ID[opt]?.coolingType === cooling
    ).length;
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <label
            htmlFor={!isOperator ? 'aidc-gpu-system' : `aidc-gpu-system-${gpuSystemEntries[0]?.id ?? '0'}`}
            className="block text-xs font-semibold text-[#172033]"
          >
            3. 사용하고자 하는 GPU System 종류를 선택하시오.
          </label>
          {isOperator && (
            <button type="button" onClick={onAddGpuSystem}
              disabled={gpuSystemEntries.length >= capacity || selected.length < gpuSystemEntries.length}
              className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-40">
              + GPU System 추가
            </button>
          )}
        </div>
        {isOperator && gpuSystemEntries.length > 1 && <p className="mb-3 text-xs text-slate-600">
          같은 모델은 수량으로 합산하세요. 기간·스토리지 등급·회선은 한 센터에서 공유합니다.
          냉각 방식이 같은 모델만 함께 선택할 수 있습니다. 공랭과 액체냉각은 따로 분석하세요.
        </p>}

        <div className="space-y-3">
          {gpuSystemEntries.map((entry, idx) => {
            const selectId = !isOperator && idx === 0 ? 'aidc-gpu-system' : `aidc-gpu-system-${entry.id}`;
            const countId = !isOperator && idx === 0 ? 'aidc-gpu-count' : `aidc-gpu-count-${entry.id}`;

            return (
              <div
                key={entry.id}
                className="p-3.5 rounded-[12px] border border-slate-200 bg-slate-50/50 space-y-2.5"
              >
                {gpuSystemEntries.length > 1 && (
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                    <span className="text-xs font-bold text-[#172033] tabular-nums">
                      GPU System #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveGpuSystem(entry.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-red-600 bg-white border border-red-200 hover:bg-red-50 rounded-[6px] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>삭제</span>
                    </button>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                    <div className="sm:col-span-8 flex flex-col">
                      <label
                        htmlFor={selectId}
                        className="block text-[11px] font-semibold text-[#172033] mb-1.5"
                      >
                        GPU System
                      </label>
                      <select
                        id={selectId}
                        value={
                          (options as readonly string[]).includes(
                            entry.gpuSystemType
                          )
                            ? entry.gpuSystemType
                            : ''
                        }
                        onChange={(e) =>
                          onUpdateGpuSystemType(entry.id, e.target.value)
                        }
                        className="w-full min-h-[40px] px-3 py-2 text-xs sm:text-sm text-[#172033] bg-white border border-slate-200 rounded-[10px] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]"
                      >
                        <option value="">GPU System 종류 선택</option>
                        {options.map((opt) => (
                          <option key={opt} value={opt} disabled={gpuSystemEntries.some(
                            row => row.id !== entry.id && Boolean(row.gpuSystemType) && (
                              row.gpuSystemType === opt ||
                              GPU_SYSTEM_CATALOG_BY_ID[row.gpuSystemType]?.coolingType !== GPU_SYSTEM_CATALOG_BY_ID[opt]?.coolingType
                            )
                          )}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4 flex flex-col">
                      <label
                        htmlFor={countId}
                        className="block text-[11px] font-semibold text-[#172033] mb-1.5"
                      >
                        GPU System 개수
                      </label>
                      <input
                        id={countId}
                        type="number"
                        min={1}
                        step={1}
                        inputMode="numeric"
                        value={entry.gpuCount ?? ''}
                        onChange={(e) =>
                          onUpdateGpuSystemCount(entry.id, e.target.value)
                        }
                        placeholder="예: 100"
                        className="w-full min-h-[40px] px-3 py-2 text-xs sm:text-sm text-[#172033] bg-white border border-slate-200 rounded-[10px] focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] tabular-nums"
                      />
                    </div>
                  </div>

                  <GpuSpecSummaryBox
                    gpuSystemType={entry.gpuSystemType}
                    isOperator={isOperator}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
};
