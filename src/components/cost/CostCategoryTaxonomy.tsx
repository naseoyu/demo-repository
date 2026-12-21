import React, { useState } from 'react';
import { CORE_COST_ITEMS } from '../../data/costTaxonomyData';

interface CostCategoryTaxonomyProps {
  compact?: boolean;
  highlightedItemNumbers?: number[];
  itemInsights?: Array<{
    itemNumber: number;
    focusNote: string;
    priority: string;
  }>;
}

const CATEGORY_ORDER = [
  '전력료',
  '인터넷전용회선비',
  '수도광열비',
  '감가상각비',
  '인건비',
  '외주용역비',
  '수선유지비',
  '소모품비',
  '지급 수수료',
  '보험 및 세금',
] as const;

export const CostCategoryTaxonomy: React.FC<CostCategoryTaxonomyProps> = ({
  highlightedItemNumbers = [],
  itemInsights = [],
}) => {
  const hasHighlights = highlightedItemNumbers.length > 0;
  const [activeTab, setActiveTab] = useState<string>(
    hasHighlights ? 'focused' : 'all'
  );

  const filteredCoreItems = CORE_COST_ITEMS.filter((item) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'focused') {
      return highlightedItemNumbers.includes(item.itemNumber);
    }
    return item.category === activeTab;
  });

  const insightMap = new Map(
    itemInsights.map((ins) => [ins.itemNumber, ins])
  );

  return (
    <div className="w-full">
      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
        {hasHighlights && (
          <button
            type="button"
            onClick={() => setActiveTab('focused')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              activeTab === 'focused'
                ? 'bg-[#2563EB] text-white'
                : 'bg-white text-[#2563EB] border border-blue-200 hover:bg-blue-50'
            }`}
          >
            요청 중점 항목 ({highlightedItemNumbers.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
            activeTab === 'all'
              ? 'bg-[#172033] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          전체 25대 항목 ({CORE_COST_ITEMS.length})
        </button>
        {CATEGORY_ORDER.map((category) => {
          const count = CORE_COST_ITEMS.filter(
            (item) => item.category === category
          ).length;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setActiveTab(category)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                activeTab === category
                  ? 'bg-[#172033] text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {category} ({count})
            </button>
          );
        })}
      </div>

      {/* 25 Core Items Grid (5 x 5 on desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 mb-8">
        {filteredCoreItems.map((item) => {
          const isHighlighted = highlightedItemNumbers.includes(item.itemNumber);
          const insight = insightMap.get(item.itemNumber);

          return (
            <div
              key={item.id}
              className={`rounded-[12px] p-4 transition-colors border flex flex-col justify-between ${
                isHighlighted
                  ? 'bg-white border-[#2563EB] ring-1 ring-blue-100'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-baseline gap-1.5 min-w-0">
                    <span className="font-mono text-xs font-bold text-slate-400 tabular-nums shrink-0">
                      {String(item.itemNumber).padStart(2, '0')}
                    </span>
                    <h4 className="text-[13px] font-bold text-[#172033] leading-snug break-keep">
                      {item.name}
                    </h4>
                  </div>
                  {isHighlighted && (
                    <span className="text-[11px] font-semibold text-[#2563EB] shrink-0 whitespace-nowrap">
                      요청 중점
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed break-keep mb-3">
                  {item.description}
                </p>

                {insight && (
                  <div className="mb-3 p-2.5 rounded-[8px] bg-blue-50/70 border border-blue-200 text-xs text-[#172033] leading-relaxed">
                    <span className="font-semibold text-[#2563EB] mr-1">
                      맞춤 분석 포인트:
                    </span>
                    <span>{insight.focusNote}</span>
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="shrink-0">분류 영역</span>
                <span className="font-medium text-slate-700 text-right break-keep">
                  {item.category}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
