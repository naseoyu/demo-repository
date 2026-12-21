import React, { useState } from 'react';
import { BookOpen, Cpu, Zap, Network, HardDrive, Box } from 'lucide-react';

interface GlossaryItem {
  term: string;
  description: string;
}

interface GlossaryGroup {
  id: string;
  number: number;
  title: string;
  tabLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  items: GlossaryItem[];
}

const GPU_SPEC_GLOSSARY_GROUPS: GlossaryGroup[] = [
  {
    id: '1',
    number: 1,
    title: '연산 구성 · 메모리 · CPU',
    tabLabel: '1. 연산 구성 · 메모리 · CPU',
    icon: Cpu,
    items: [
      {
        term: '시스템 단위',
        description:
          'GPU 시스템을 구성하는 기본 단위로, 서버(Server) 또는 랙(Rack)으로 구분',
      },
      {
        term: 'GPU 개수와 구성 단위',
        description: '서버 또는 랙에 장착된 GPU의 개수와 배치 구성',
      },
      {
        term: 'GPU당 VRAM / 총 VRAM',
        description:
          'GPU 한 개가 사용하는 전용 메모리 용량과 전체 GPU 메모리의 합계',
      },
      {
        term: 'CPU 개수',
        description: '시스템에 장착된 중앙처리장치(CPU)의 개수',
      },
      {
        term: '시스템 RAM',
        description:
          'CPU가 프로그램 실행 및 데이터 처리를 위해 사용하는 메모리 용량',
      },
    ],
  },
  {
    id: '2',
    number: 2,
    title: 'GPU 간 연결 · 대역폭',
    tabLabel: '2. GPU 간 연결 · 대역폭',
    icon: Zap,
    items: [
      {
        term: 'GPU 간 연결 방식',
        description: '여러 GPU가 서로 데이터를 주고받기 위해 사용하는 연결 방식',
      },
      {
        term: 'HBM Bandwidth (GPU당)',
        description:
          'GPU 메모리와 데이터를 주고받는 초당 전송 속도(수치가 높을수록 더 많은 데이터를 빠르게 처리 가능)',
      },
      {
        term: 'NVLink (Scale-up)',
        description:
          '하나의 서버 내부에서 여러 GPU를 고속으로 연결하여 데이터 처리 규모를 확장하는 방식',
      },
    ],
  },
  {
    id: '3',
    number: 3,
    title: '네트워크 아키텍처',
    tabLabel: '3. 네트워크 아키텍처',
    icon: Network,
    items: [
      {
        term: '외부 NW (Scale-out)',
        description:
          '여러 서버를 외부 네트워크로 연결하여 전체 시스템의 처리 규모를 확장하는 방식',
      },
      {
        term: '클러스터 Network',
        description:
          '여러 서버·랙을 하나로 묶어 데이터와 작업 정보를 주고받도록 하는 통신망 방식',
      },
    ],
  },
  {
    id: '4',
    number: 4,
    title: '스토리지 구조',
    tabLabel: '4. 스토리지 구조',
    icon: HardDrive,
    items: [
      {
        term: '스토리지 구조',
        description: '시스템에 장착된 저장장치의 종류, 개수 및 용량을 나타내는 항목',
      },
    ],
  },
  {
    id: '5',
    number: 5,
    title: '소비전력(TDP) · IT 전력 · 냉각 방식',
    tabLabel: '5. 소비전력 · 냉각 방식',
    icon: Box,
    items: [
      {
        term: 'GPU TDP',
        description:
          'GPU의 열 설계 전력 기준으로, GPU의 발열 및 냉각 설계에 활용되는 수치',
      },
      {
        term: 'CPU TDP',
        description:
          'CPU의 열 설계 전력 기준으로, CPU의 발열 및 냉각 설계에 활용되는 수치',
      },
      {
        term: '시스템/랙 IT 전력',
        description: '서버 또는 랙에 설치된 IT 장비가 사용하는 전체 전력 규모',
      },
      {
        term: '시스템 TDP',
        description:
          '시스템 전체의 열 설계 전력 기준으로, 냉각 및 전력 설비 계획에 활용되는 수치',
      },
      {
        term: '권장 냉각 방식',
        description:
          'GPU와 CPU에서 발생하는 열을 제거하기 위해 권장되는 냉각 방식',
      },
      {
        term: 'Air Cooling (공랭식)',
        description:
          '팬을 이용해 공기를 순환시켜 장비에서 발생하는 열을 식히는 방식',
      },
      {
        term: 'Direct Liquid Cooling (직접 수랭식)',
        description:
          '냉각수를 장비에 직접 공급하여 GPU와 CPU 등 주요 부품에서 발생하는 열을 제거하는 방식',
      },
    ],
  },
];

const TOTAL_ITEM_COUNT = GPU_SPEC_GLOSSARY_GROUPS.reduce(
  (sum, group) => sum + group.items.length,
  0
);

export const GpuSpecGlossaryCard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('1');

  const visibleGroups =
    activeTab === 'all'
      ? GPU_SPEC_GLOSSARY_GROUPS
      : GPU_SPEC_GLOSSARY_GROUPS.filter((group) => group.id === activeTab);

  return (
    <div className="mt-10 card-enterprise p-6 sm:p-8 bg-white">
      {/* Header */}
      <div className="pb-5 border-b border-slate-100">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2563EB] uppercase tracking-wider">
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>GPU Specification Guide</span>
        </div>
        <h3 className="mt-1.5 text-xl sm:text-2xl font-bold text-[#172033] tracking-tight">
          GPU 시스템 사양 항목별 설명
        </h3>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 mt-5 mb-5">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-[8px] border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            activeTab === 'all'
              ? 'bg-[#172033] text-white border-[#172033]'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          전체 보기 ({TOTAL_ITEM_COUNT})
        </button>

        {GPU_SPEC_GLOSSARY_GROUPS.map((group) => {
          const isActive = activeTab === group.id;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => setActiveTab(group.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-[8px] border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                isActive
                  ? 'bg-[#172033] text-white border-[#172033]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {group.tabLabel} ({group.items.length})
            </button>
          );
        })}
      </div>

      {/* Table Card(s) */}
      <div className="space-y-4">
        {visibleGroups.map((group) => {
          const Icon = group.icon;
          return (
            <div
              key={group.id}
              className="rounded-[12px] border border-slate-200 bg-white overflow-hidden"
            >
              {/* Table Card Header */}
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
                <div className="flex items-center gap-2 text-sm font-bold text-[#172033]">
                  <Icon className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <span>
                    {group.number}. {group.title}
                  </span>
                </div>
                <span className="text-xs text-slate-500 tabular-nums shrink-0">
                  {group.items.length}개 항목
                </span>
              </div>

              {/* Specification Terms Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                      <th className="w-[34%] sm:w-[28%] px-5 py-3">항목</th>
                      <th className="px-5 py-3">설명</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <tr
                        key={item.term}
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="px-5 py-3.5 text-xs font-bold text-[#172033] align-top break-keep">
                          {item.term}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 leading-relaxed align-top break-keep">
                          {item.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
