import { SAMPLE_DATA_CENTER_PRESETS } from '../data/costTaxonomyData';
import type { UploadedDataCenterDoc } from '../types';

// [BE1 연동] CSV · DOCX · PDF 업로드 허용 (BE1 /v1/intake/preview 가 실제 형식을 다시 검사)
export const SUPPORTED_UPLOAD_RE = /\.(pdf|csv|docx|xlsx)$/i;

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

export function readFileAsBase64(file: File): Promise<string | undefined> {
  // Keep inline PDF payload reasonable (<= 15MB) for API requests
  if (file.size > 15 * 1024 * 1024) {
    return Promise.resolve(undefined);
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : undefined);
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export function parseDurationToMonths(durationText: string): number | null {
  const trimmed = durationText.trim();
  if (!trimmed) return null;

  const yearAndMonthMatch = trimmed.match(/^[^()]*?(\d+(?:\.\d+)?)\s*년\s*(\d+)\s*개월/);
  if (yearAndMonthMatch) {
    const months =
      Math.round(Number(yearAndMonthMatch[1]) * 12) + Number(yearAndMonthMatch[2]);
    return months > 0 ? months : null;
  }

  const monthMatch = trimmed.match(/(\d+)\s*개월/);
  if (monthMatch) {
    const months = Number(monthMatch[1]);
    return months > 0 ? months : null;
  }

  const yearMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*년/);
  if (yearMatch) {
    const months = Math.round(Number(yearMatch[1]) * 12);
    return months > 0 ? months : null;
  }

  if (/^\d+$/.test(trimmed)) {
    const months = Number(trimmed);
    return months > 0 ? months : null;
  }

  return null;
}

export function calculateUsageEndDate(
  commencementDate: string,
  durationText: string
): string | null {
  const dateMatch = commencementDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;

  const durationMonths = parseDurationToMonths(durationText);
  if (!durationMonths || durationMonths <= 0 || durationMonths > 60) return null;

  const totalMonths = year * 12 + (month - 1) + durationMonths;
  const endYear = Math.floor(totalMonths / 12);
  const endMonthZeroBased = totalMonths % 12;
  const lastDayOfEndMonth = new Date(endYear, endMonthZeroBased + 1, 0).getDate();
  const endDay = Math.min(day, lastDayOfEndMonth);

  return `${endYear}-${String(endMonthZeroBased + 1).padStart(2, '0')}-${String(
    endDay
  ).padStart(2, '0')}`;
}

export function getSelectedDurationYears(durationText: string): number {
  const yearMatch = durationText.match(/(\d+(?:\.\d+)?)\s*년/);
  if (yearMatch) {
    return Math.min(5, Math.max(1, Math.round(Number(yearMatch[1]))));
  }
  const monthMatch = durationText.match(/(\d+)\s*개월/);
  if (monthMatch) {
    return Math.min(5, Math.max(1, Math.round(Number(monthMatch[1]) / 12)));
  }
  return 3;
}

export function buildAutoDocTitle(
  fileName: string,
  existingCount: number,
  indexOffset = 0
): string {
  const seq = String(existingCount + indexOffset + 1).padStart(2, '0');
  const cleanBase = fileName.replace(/\.pdf$/i, '').trim();
  return cleanBase ? `AIDC 비용 문서 #${seq} (${cleanBase})` : `AIDC 비용 문서 #${seq}`;
}

export async function parseUploadedFiles(
  fileList: FileList | File[],
  existingCount: number,
  customTitleInput: string
): Promise<{ validDocs: UploadedDataCenterDoc[]; errors: string[] }> {
  const files = Array.from(fileList);
  const validDocs: UploadedDataCenterDoc[] = [];
  const errors: string[] = [];

  const pdfCount = files.filter(
    (f) => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf'
  ).length;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const isSupported =
      SUPPORTED_UPLOAD_RE.test(file.name) || file.type === 'application/pdf';
    if (!isSupported) {
      errors.push(`${file.name}: 표준 XLSX, CSV, DOCX, PDF 형식만 업로드할 수 있습니다.`);
      continue;
    }

    if (file.size > 50 * 1024 * 1024) {
      errors.push(`${file.name}: 파일 용량은 최대 50MB까지 가능합니다.`);
      continue;
    }

    const matchedPreset = SAMPLE_DATA_CENTER_PRESETS.find(
      (p) => p.name.toLowerCase() === file.name.toLowerCase()
    );
    const base64Data = await readFileAsBase64(file);
    const resolvedTitle = customTitleInput
      ? pdfCount > 1
        ? `${customTitleInput} (${validDocs.length + 1})`
        : customTitleInput
      : buildAutoDocTitle(file.name, existingCount, validDocs.length);

    validDocs.push({
      id: `doc-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      name: resolvedTitle,
      originalFileName: file.name,
      isCustomTitle: Boolean(customTitleInput),
      sizeBytes: file.size,
      uploadedAt: new Date(),
      pageCount: matchedPreset
        ? matchedPreset.pageCount
        : Math.max(8, Math.round(file.size / (180 * 1024))),
      sourceType: matchedPreset ? 'preset_sample' : 'local_upload',
      documentSummary:
        matchedPreset?.summary ||
        '데이터센터 운영 및 비용 입력 문서',
      base64Data,
    });
  }

  return { validDocs, errors };
}
