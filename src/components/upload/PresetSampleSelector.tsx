import React from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { SAMPLE_DATA_CENTER_PRESETS } from '../../data/costTaxonomyData';
import type { PresetSampleDoc, UploadedDataCenterDoc } from '../../types';
import { formatFileSize } from '../../utils/uploadHelpers';

interface PresetSampleSelectorProps {
  uploadedDocs: UploadedDataCenterDoc[];
  onTogglePreset: (preset: PresetSampleDoc) => void;
}

export const PresetSampleSelector: React.FC<PresetSampleSelectorProps> = ({
  uploadedDocs,
  onTogglePreset,
}) => {
  return (
    <div className="mt-6 pt-5 border-t border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-bold text-slate-700">
          실사 테스트용 표준 샘플 문서 추가 선택 (복수 선택 가능)
        </span>
        <span className="text-[11px] text-slate-400">
          클릭하여 목록에 추가하거나 제외
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {SAMPLE_DATA_CENTER_PRESETS.map((preset) => {
          const isSelected = uploadedDocs.some((d) => d.id === preset.id);
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onTogglePreset(preset)}
              className={`flex flex-col text-left p-3 rounded-[10px] border text-xs transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#2563EB] bg-blue-50/60 ring-1 ring-[#2563EB]'
                  : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1 gap-2">
                <span className="font-bold text-[#172033] truncate">
                  {preset.label}
                </span>
                {isSelected ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
              </div>
              <span className="text-slate-500 truncate mb-1 text-[11px] w-full">
                {preset.name}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {formatFileSize(preset.fileSizeBytes)} · {preset.pageCount}p
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
