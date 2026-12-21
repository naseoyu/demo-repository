/** UI-only preview. Never use these example totals as production quotes. */
import { CORE_COST_ITEMS } from '../data/costTaxonomyData';
import { GPU_SYSTEM_CATALOG, STORAGE_CAPACITY_OPTIONS } from '../data/gpuSystemSpecsData';
import { parseDurationToMonths } from '../utils/uploadHelpers';
import type { UsageQuote, VirtualCenter } from './clientAnalysis';

// Synthetic, deliberately non-production assumptions. GPU names and cost labels
// are reused only from the existing frontend catalog. No BE snapshot is shipped.
const fakeStorageTiers = [
  { id: 1, storagePowerRatio: 0.08, networkPowerRatio: 0.04 },
  { id: 2, storagePowerRatio: 0.12, networkPowerRatio: 0.06 },
  { id: 3, storagePowerRatio: 0.18, networkPowerRatio: 0.09 },
];
const centers = (['A', 'B'] as const).map(id => {
  const air = id === 'A';
  const cooling = air ? 'Air Cooling' : 'Direct Liquid Cooling';
  const itCapacityMw = 12;
  const allocationRatio = 1;
  return {
    id, name: air ? 'A센터 (공기냉각)' : 'B센터 (액체냉각)', cooling,
    utilityMw: 20, itCapacityMw, allocationRatio, itLoadRatio: 0.75,
    estimatedOperatingPue: { annual: air ? 1.45 : 1.20 },
    gpuSystems: GPU_SYSTEM_CATALOG.filter(g => g.coolingType === cooling).map(g => {
      const itKw = Number.parseFloat(g.itPowerKw);
      return { id: g.number, name: g.id, unit: g.systemUnit, itKw,
        maxSystemCountByTier: Object.fromEntries(fakeStorageTiers.map(t => [
          t.id, Math.floor((itCapacityMw * 1000 - 2) / (itKw * (1 + t.storagePowerRatio + t.networkPowerRatio))),
        ])) };
    }),
    costAssumptions: CORE_COST_ITEMS.map(item => ({
      id: item.itemNumber, label: item.name,
      summary: '미리보기 · ' + (air && [9,19].includes(item.itemNumber) ? '해당 없음 (예시)' : item.description),
    })),
    costAssumptionNote: '디자인 테스트용 가상 데이터입니다. 실제 센터 사양·요율은 백엔드 연결 후 조회합니다.',
    storageTiers: fakeStorageTiers,
    diaMonthlyKrwPerGbps: 1_000_000,
  };
});

export const TENANT_UI_PREVIEW = import.meta.env?.VITE_UI_PREVIEW_MOCK === 'true';

// Preview-only supplier configuration. Production rates must be owned by BE.
export function previewSupplierMarkup(centerId: 'A' | 'B'): string {
  const raw = centerId === 'A' ? import.meta.env?.VITE_PREVIEW_CENTER_A_MARKUP : import.meta.env?.VITE_PREVIEW_CENTER_B_MARKUP;
  const value = raw === undefined || raw.trim() === '' ? 10 : Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error('미리보기 공급자 가산율을 확인하세요.');
  return String(value);
}

export function mockVirtualCenters(): VirtualCenter[] {
  return structuredClone(centers);
}

export function mockTenantQuote(input: {
  dataCenterId: string; commencementDate: string; usageDuration: string; gpuSystemType: string;
  gpuCount: string; storageCapacity: string; diaBandwidth: string; marginRate: string;
}): UsageQuote {
  const center = centers.find(c => c.id === input.dataCenterId);
  const gpu = center?.gpuSystems.find(g => g.name === input.gpuSystemType);
  const tierId = STORAGE_CAPACITY_OPTIONS.findIndex(t => t === input.storageCapacity) + 1;
  const tier = center?.storageTiers.find(t => t.id === tierId);
  const count = Number(input.gpuCount);
  const months = parseDurationToMonths(input.usageDuration);
  const diaMatch = input.diaBandwidth.trim().match(/^(\d+(?:\.\d+)?)\s*(?:Gbps)?$/i);
  const dia = diaMatch ? Number(diaMatch[1]) : NaN;
  const margin = Number(input.marginRate);
  if (!center || !gpu || !tier || !months || !Number.isInteger(months) || months > 60 ||
      !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(input.commencementDate) ||
      !/^[1-9]\d*$/.test(input.gpuCount) || !Number.isSafeInteger(count) ||
      !Number.isFinite(dia) || dia <= 0 || !input.marginRate.trim() ||
      !Number.isFinite(margin) || margin < 0 || margin > 100) {
    throw new Error('센터와 지원 GPU, 양의 수량, 이용 기간(1~60개월), 스토리지, 회선 및 마진율(0~100%)을 확인하세요.');
  }
  const gpuKw = gpu.itKw * count;
  const requestedItKw = Math.ceil(gpuKw) + Math.ceil(gpuKw * tier.storagePowerRatio) + Math.ceil(gpuKw * tier.networkPowerRatio);
  const capacityKw = center.itCapacityMw * 1000 * center.allocationRatio;
  if (requestedItKw > capacityKw) throw new Error('선택한 가상 센터의 IT 용량을 초과했습니다.');
  // Intentionally fictitious monthly IT rate, only to exercise responsive result cards.
  const monthlySample = requestedItKw * 1_000_000 + dia * center.diaMonthlyKrwPerGbps;
  const baseCost = Math.round(monthlySample * months);
  const markup = Math.round(baseCost * margin / 100);
  const totalFee = baseCost + markup;
  const averageMonthlyFee = Math.round(totalFee / months);
  if (![baseCost, markup, totalFee, averageMonthlyFee].every(Number.isSafeInteger)) throw new Error('입력 금액 범위를 확인하세요.');
  return { dataCenterId: center.id as 'A' | 'B', dataCenterName: center.name, requestedItKw,
    allocatedShare: requestedItKw / capacityKw, baseCost, markup, totalFee, averageMonthlyFee,
    usageMonths: months, marginRate: input.marginRate, systemUnit: gpu.unit, fxKrwPerUsd: 1300,
    utilization: center.allocationRatio, centerItCapacityMw: center.itCapacityMw, centerUtilityMw: center.utilityMw };
}
