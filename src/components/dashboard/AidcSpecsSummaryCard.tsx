import React from 'react';
import type { AidcProjectSpecs } from '../../types';

interface AidcSpecsSummaryCardProps {
  aidcSpecs: AidcProjectSpecs;
}

export const AidcSpecsSummaryCard: React.FC<AidcSpecsSummaryCardProps> = ({
  aidcSpecs,
}) => {
  const hasAnySpec = Boolean(
    aidcSpecs.commencementDate ||
      aidcSpecs.usageDuration ||
      aidcSpecs.gpuSystemType ||
      aidcSpecs.gpuSystems?.some((g) => g.gpuSystemType || g.gpuCount) ||
      aidcSpecs.storageCapacity ||
      aidcSpecs.diaBandwidth ||
      aidcSpecs.marginRate
  );

  if (!hasAnySpec) return null;

  return (
    <div className="mb-8 p-5 rounded-[12px] bg-white border border-slate-200">
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          aidcSpecs.marginRate ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
        } gap-3 text-xs`}
      >
        <div className="p-2.5 rounded-[8px] bg-slate-50 border border-slate-200/80">
          <span className="block text-[11px] text-slate-500">가동 시점</span>
          <span className="font-semibold text-[#172033] tabular-nums">
            {aidcSpecs.commencementDate || '미입력'}
          </span>
        </div>
        <div className="p-2.5 rounded-[8px] bg-slate-50 border border-slate-200/80">
          <span className="block text-[11px] text-slate-500">AIDC 사용 기간</span>
          <span className="font-semibold text-[#172033]">
            {aidcSpecs.usageDuration || '미입력'}
          </span>
          {aidcSpecs.usageEndDate && (
            <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug tabular-nums">
              종료일: {aidcSpecs.usageEndDate}
            </span>
          )}
        </div>
        <div className="p-2.5 rounded-[8px] bg-slate-50 border border-slate-200/80">
          <span className="block text-[11px] text-slate-500">GPU System</span>
          {(() => {
            const activeGpuList =
              aidcSpecs.gpuSystems?.filter((g) => g.gpuSystemType || g.gpuCount) ?? [];
            if (activeGpuList.length > 0) {
              return (
                <div className="space-y-1.5 mt-0.5">
                  {activeGpuList.map((entry, idx) => (
                    <div
                      key={entry.id || idx}
                      className={idx > 0 ? 'pt-1.5 border-t border-slate-200/70' : ''}
                    >
                      <span className="font-semibold text-[#172033] block">
                        {activeGpuList.length > 1 ? `${idx + 1}. ` : ''}
                        {entry.gpuSystemType || '미선택'}
                        {entry.gpuCount ? ` · ${entry.gpuCount}개` : ''}
                      </span>
                      {entry.gpuConfig && (
                        <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug tabular-nums">
                          GPU 구성: {entry.gpuConfig}
                        </span>
                      )}
                      {entry.gpuCoolingType && (
                        <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">
                          권장 냉각: {entry.gpuCoolingType}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              );
            }
            return (
              <>
                <span className="font-semibold text-[#172033] block">
                  {aidcSpecs.gpuSystemType || '미입력'}
                  {aidcSpecs.gpuCount ? ` · ${aidcSpecs.gpuCount}개` : ''}
                </span>
                {aidcSpecs.gpuConfig && (
                  <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug tabular-nums">
                    GPU 구성: {aidcSpecs.gpuConfig}
                  </span>
                )}
                {aidcSpecs.gpuCoolingType && (
                  <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">
                    권장 냉각: {aidcSpecs.gpuCoolingType}
                  </span>
                )}
              </>
            );
          })()}
        </div>
        <div className="p-2.5 rounded-[8px] bg-slate-50 border border-slate-200/80">
          <span className="block text-[11px] text-slate-500">Storage 용량</span>
          <span className="font-semibold text-[#172033] block">
            {aidcSpecs.storageCapacity || '미입력'}
          </span>
          {aidcSpecs.storagePerGpuRequirement && (
            <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug tabular-nums">
              GPU 1개당: {aidcSpecs.storagePerGpuRequirement}
            </span>
          )}
        </div>
        <div className="p-2.5 rounded-[8px] bg-slate-50 border border-slate-200/80">
          <span className="block text-[11px] text-slate-500">DIA Bandwidth</span>
          <span className="font-semibold text-[#172033]">
            {aidcSpecs.diaBandwidth || '미입력'}
          </span>
        </div>
        {aidcSpecs.marginRate && (
          <div className="p-2.5 rounded-[8px] bg-slate-50 border border-slate-200/80">
            <span className="block text-[11px] text-slate-500">목표 마진율</span>
            <span className="font-semibold text-[#172033] tabular-nums">
              {aidcSpecs.marginRate.endsWith('%')
                ? aidcSpecs.marginRate
                : `${aidcSpecs.marginRate}%`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
