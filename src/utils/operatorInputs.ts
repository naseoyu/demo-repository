import type { AidcProjectSpecs } from '../types';

export function missingOperatorInputs(specs: AidcProjectSpecs): string[] {
  const missing: string[] = [];
  if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(specs.commencementDate ?? '')) missing.push('가동 시작일(매월 1일)');
  if (!/^(?:[1-9]|[1-5]\d|60)(?:개월)?$|^[1-5]년\s*\((?:12|24|36|48|60)개월\)$/.test(specs.usageDuration ?? '')) missing.push('사용 기간(1~60개월)');
  const rows = [specs, ...(specs.gpuSystems ?? [])];
  if (rows.some(row => !row.gpuSystemType)) missing.push('GPU 종류');
  if (rows.some(row => !/^[1-9]\d{0,8}$/.test(row.gpuCount ?? ''))) missing.push('GPU 개수');
  if (!specs.storageCapacity) missing.push('스토리지 용량');
  const bandwidth = specs.diaBandwidth?.trim() ?? '';
  if (!/^\d{1,6}(?:\.\d{1,6})?\s*(?:[mgt](?:bps)?)?$/i.test(bandwidth) || parseFloat(bandwidth) <= 0) missing.push('회선 대역폭');
  return missing;
}
