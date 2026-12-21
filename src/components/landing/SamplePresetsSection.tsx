import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SAMPLE_DATA_CENTER_PRESETS } from '../../data/costTaxonomyData';
import type { PresetSampleDoc } from '../../types';

interface SamplePresetsSectionProps {
  onSelectPreset: (preset: PresetSampleDoc) => void;
}

export const SamplePresetsSection: React.FC<SamplePresetsSectionProps> = ({
  onSelectPreset,
}) => {
  return (
    <section className="py-16 bg-slate-50 border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-bold text-[#2563EB] uppercase tracking-wider mb-1">
              Verified Presets
            </div>
            <h3 className="text-xl font-bold text-[#172033]">
              실제 데이터센터 규격의 샘플 문서로 바로 테스트
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            PDF 파일이 준비되지 않으셨더라도 실제 B2B 실무 규격 샘플로 전 과정을 확인하실 수 있습니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_DATA_CENTER_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="card-enterprise p-6 flex flex-col justify-between hover:border-blue-300 transition-all text-left bg-white"
            >
              <div>
                <div className="text-[11px] font-bold text-[#2563EB] bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-[6px] inline-block mb-3">
                  {preset.label}
                </div>
                <h4 className="text-base font-bold text-[#172033] line-clamp-2">
                  {preset.name}
                </h4>
                <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {preset.summary}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                  <span>인프라 스펙</span>
                  <span className="font-semibold text-slate-800">{preset.primaryGpuSpec}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <button
                  onClick={() => onSelectPreset(preset)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-[#2563EB] hover:text-white rounded-[8px] border border-slate-200 transition-all cursor-pointer"
                >
                  <span>이 문서로 분석 시작하기</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
