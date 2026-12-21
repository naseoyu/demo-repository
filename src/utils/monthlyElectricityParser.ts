import type {
  MonthlyElectricityPoint,
  MonthlyElectricitySeries,
  UploadedDataCenterDoc,
} from '../types';

type UnitLabel = '원' | '천원' | '만원' | '백만원' | '억원';

const ELECTRICITY_KEYWORD_RE =
  /(전력료|전기세|전기요금|전기료|전력\s*비용|전력비|한전\s*요금|electricity|power\s*cost|power\s*bill|utility\s*bill)/i;

const EXCLUDE_ROW_RE =
  /(인상률|단가|증감률|비중|비율|%|pue|용량|kw\b|kwh|mwh|사용량|계약전력|합계|총계|총합|소계|평균|total|average|avg)/i;

const USAGE_KWH_HEADER_RE = /(사용량|kwh|전력량|mwh)/i;

const UNIT_MULTIPLIER: Record<UnitLabel, number> = {
  원: 1,
  천원: 1_000,
  만원: 10_000,
  백만원: 1_000_000,
  억원: 100_000_000,
};

function detectUnitFromText(text: string): UnitLabel {
  if (/(\(|\[|\s)(억\s*원|억)(\)|\]|\s|$)/.test(text) || /단위\s*[:：]?\s*억/.test(text)) {
    return '억원';
  }
  if (/백만\s*원/.test(text)) {
    return '백만원';
  }
  if (/(\(|\[|\s)(만\s*원|만원)(\)|\]|\s|$)/.test(text) || /단위\s*[:：]?\s*만\s*원/.test(text)) {
    return '만원';
  }
  if (/(\(|\[|\s)(천\s*원|천원)(\)|\]|\s|$)/.test(text) || /단위\s*[:：]?\s*천\s*원/.test(text)) {
    return '천원';
  }
  return '원';
}

function parseKoreanMonthToken(
  raw: string
): { monthKey: string; label: string; sortKey: number } | null {
  const s = raw.trim();
  if (!s) return null;

  // YYYY-MM, YYYY.MM, YYYY/MM, YYYY년 M월
  const ymMatch = s.match(
    /(?:^|[^\d])((?:19|20)\d{2})\s*[-./년]\s*(0?[1-9]|1[0-2])\s*(?:월)?(?:$|[^\d])/
  );
  if (ymMatch) {
    const year = Number(ymMatch[1]);
    const month = Number(ymMatch[2]);
    const mm = String(month).padStart(2, '0');
    return {
      monthKey: `${year}-${mm}`,
      label: `${year}.${mm}`,
      sortKey: year * 100 + month,
    };
  }

  // YY-MM, YY.MM, YY년 M월 (e.g., 26년 1월, 26-01)
  const shortYmMatch = s.match(
    /(?:^|[^\d])(2\d)\s*(?:년|[-./])\s*(0?[1-9]|1[0-2])\s*(?:월)(?:$|[^\d])/
  );
  if (shortYmMatch) {
    const year = 2000 + Number(shortYmMatch[1]);
    const month = Number(shortYmMatch[2]);
    const mm = String(month).padStart(2, '0');
    return {
      monthKey: `${year}-${mm}`,
      label: `${year}.${mm}`,
      sortKey: year * 100 + month,
    };
  }

  // YYYYMM (e.g. 202601)
  const compactYm = s.match(/^(20\d{2})(0[1-9]|1[0-2])$/);
  if (compactYm) {
    const year = Number(compactYm[1]);
    const month = Number(compactYm[2]);
    const mm = String(month).padStart(2, '0');
    return {
      monthKey: `${year}-${mm}`,
      label: `${year}.${mm}`,
      sortKey: year * 100 + month,
    };
  }

  // Month name only: 1월 ~ 12월
  const mOnly = s.match(/^(0?[1-9]|1[0-2])\s*월$/);
  if (mOnly) {
    const month = Number(mOnly[1]);
    const mm = String(month).padStart(2, '0');
    return {
      monthKey: `M-${mm}`,
      label: `${month}월`,
      sortKey: month,
    };
  }

  // English month names (Jan 2026, 2026 Jan, Jan)
  const monthNames = [
    'jan',
    'feb',
    'mar',
    'apr',
    'may',
    'jun',
    'jul',
    'aug',
    'sep',
    'oct',
    'nov',
    'dec',
  ];
  const engMatch = s.match(
    /^(?:(20\d{2})\s*[-./ ]?\s*)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s*[-./ ]?\s*(20\d{2}))?$/i
  );
  if (engMatch) {
    const monthIdx = monthNames.indexOf(engMatch[2].toLowerCase()) + 1;
    const mm = String(monthIdx).padStart(2, '0');
    const yearStr = engMatch[1] || engMatch[3];
    if (yearStr) {
      const year = Number(yearStr);
      return {
        monthKey: `${year}-${mm}`,
        label: `${year}.${mm}`,
        sortKey: year * 100 + monthIdx,
      };
    }
    return {
      monthKey: `M-${mm}`,
      label: `${monthIdx}월`,
      sortKey: monthIdx,
    };
  }

  return null;
}

function parseMonetaryValue(
  raw: string,
  defaultUnit: UnitLabel
): { amountKrw: number; unitUsed: UnitLabel; rawText: string } | null {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned === '-' || cleaned === 'N/A' || cleaned === 'n/a') {
    return null;
  }

  // Check compound Korean format: e.g. "1억 8,500만" or "1억 8500만원"
  const compoundEokMan = cleaned.match(
    /(\d+(?:,\d{3})*(?:\.\d+)?)\s*억(?:\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*만)?\s*원?/
  );
  if (compoundEokMan) {
    const eokPart = Number(compoundEokMan[1].replace(/,/g, ''));
    const manPart = compoundEokMan[2]
      ? Number(compoundEokMan[2].replace(/,/g, ''))
      : 0;
    const val = Math.round(eokPart * 100_000_000 + manPart * 10_000);
    if (Number.isFinite(val) && val > 0) {
      return { amountKrw: val, unitUsed: '원', rawText: cleaned };
    }
  }

  // Inline single unit suffix
  const suffixed = cleaned.match(
    /([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)\s*(백만원|천원|만원|억원|백만|천|만|억|원)/
  );
  if (suffixed) {
    const num = Number(suffixed[1].replace(/,/g, ''));
    if (!Number.isFinite(num) || num <= 0) return null;
    const unitToken = suffixed[2];
    let mult = 1;
    let unitUsed: UnitLabel = '원';
    if (unitToken.startsWith('억')) {
      mult = 100_000_000;
      unitUsed = '억원';
    } else if (unitToken.startsWith('백만')) {
      mult = 1_000_000;
      unitUsed = '백만원';
    } else if (unitToken.startsWith('만')) {
      mult = 10_000;
      unitUsed = '만원';
    } else if (unitToken.startsWith('천')) {
      mult = 1_000;
      unitUsed = '천원';
    }
    return {
      amountKrw: Math.round(num * mult),
      unitUsed,
      rawText: cleaned,
    };
  }

  // Pure numeric token (e.g., "185,000,000" or "₩185,000,000" or "18500")
  const stripped = cleaned.replace(/[₩\\$,\s원]/g, '');
  if (!/^\d+(?:\.\d+)?$/.test(stripped)) return null;
  const num = Number(stripped);
  if (!Number.isFinite(num) || num <= 0) return null;

  return {
    amountKrw: Math.round(num * UNIT_MULTIPLIER[defaultUnit]),
    unitUsed: defaultUnit,
    rawText: cleaned,
  };
}

function parseUsageNumber(raw: string): number | undefined {
  const cleaned = raw.trim().replace(/,/g, '');
  const m = cleaned.match(/(\d+(?:\.\d+)?)\s*(mwh|kwh)?/i);
  if (!m) return undefined;
  const num = Number(m[1]);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  if (m[2]?.toLowerCase() === 'mwh') return Math.round(num * 1000);
  return Math.round(num);
}

/** RFC-4180 style CSV parser handling quoted commas and CRLF/LF newlines */
function parseCsvRows(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === '\t') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

interface InternalPoint extends MonthlyElectricityPoint {
  sortKey: number;
}

export function extractMonthlyElectricityFromTableRows(
  rows: string[][],
  sourceDocName: string,
  fullTextHint = ''
): { points: InternalPoint[]; unitDetected: UnitLabel } {
  if (rows.length === 0) return { points: [], unitDetected: '원' };

  const docUnit = detectUnitFromText(fullTextHint || rows.slice(0, 4).flat().join(' '));

  // Strategy 1: Wide table (a header row with >= 2 month columns, and an electricity row)
  for (let hIdx = 0; hIdx < Math.min(rows.length, 10); hIdx++) {
    const headerRow = rows[hIdx];
    const monthCols: Array<{
      colIdx: number;
      monthKey: string;
      label: string;
      sortKey: number;
    }> = [];
    for (let c = 0; c < headerRow.length; c++) {
      const m = parseKoreanMonthToken(headerRow[c]);
      if (m) {
        monthCols.push({ colIdx: c, ...m });
      }
    }
    if (monthCols.length >= 2) {
      for (let rIdx = hIdx + 1; rIdx < rows.length; rIdx++) {
        const dataRow = rows[rIdx];
        const rowLabel = dataRow.slice(0, 3).join(' ').trim();
        if (
          !ELECTRICITY_KEYWORD_RE.test(rowLabel) ||
          EXCLUDE_ROW_RE.test(rowLabel)
        ) {
          continue;
        }
        const rowUnit = detectUnitFromText(rowLabel);
        const unitToUse = rowUnit !== '원' ? rowUnit : docUnit;
        const points: InternalPoint[] = [];
        for (const mc of monthCols) {
          const cell = dataRow[mc.colIdx] ?? '';
          const parsed = parseMonetaryValue(cell, unitToUse);
          if (parsed) {
            points.push({
              monthKey: mc.monthKey,
              label: mc.label,
              amountKrw: parsed.amountKrw,
              sourceDocName,
              rawValueText: parsed.rawText,
              sortKey: mc.sortKey,
            });
          }
        }
        if (points.length >= 1) {
          return { points, unitDetected: unitToUse };
        }
      }
    }
  }

  // Strategy 2: Long table (header row identifies month column & electricity cost column)
  for (let hIdx = 0; hIdx < Math.min(rows.length, 10); hIdx++) {
    const headerRow = rows[hIdx];
    const monthColIdx = headerRow.findIndex((h) =>
      /(월|기간|청구월|년월|날짜|일자|month|date|period)/i.test(h)
    );
    const powerColIdx = headerRow.findIndex(
      (h) => ELECTRICITY_KEYWORD_RE.test(h) && !EXCLUDE_ROW_RE.test(h)
    );
    const usageColIdx = headerRow.findIndex((h) => USAGE_KWH_HEADER_RE.test(h));

    if (powerColIdx >= 0) {
      const colUnit = detectUnitFromText(headerRow[powerColIdx]);
      const unitToUse = colUnit !== '원' ? colUnit : docUnit;
      const points: InternalPoint[] = [];

      for (let rIdx = hIdx + 1; rIdx < rows.length; rIdx++) {
        const dataRow = rows[rIdx];
        let monthParsed =
          monthColIdx >= 0
            ? parseKoreanMonthToken(dataRow[monthColIdx] ?? '')
            : null;
        if (!monthParsed) {
          for (let c = 0; c < dataRow.length; c++) {
            if (c === powerColIdx) continue;
            const candidate = parseKoreanMonthToken(dataRow[c] ?? '');
            if (candidate) {
              monthParsed = candidate;
              break;
            }
          }
        }
        if (!monthParsed) continue;
        // Skip summary rows
        if (dataRow.slice(0, 2).some((v) => /(합계|총계|평균|total|avg)/i.test(v))) {
          continue;
        }
        const parsedVal = parseMonetaryValue(dataRow[powerColIdx] ?? '', unitToUse);
        if (!parsedVal) continue;
        const usageKwh =
          usageColIdx >= 0 ? parseUsageNumber(dataRow[usageColIdx] ?? '') : undefined;

        points.push({
          monthKey: monthParsed.monthKey,
          label: monthParsed.label,
          amountKrw: parsedVal.amountKrw,
          usageKwh,
          sourceDocName,
          rawValueText: parsedVal.rawText,
          sortKey: monthParsed.sortKey,
        });
      }

      if (points.length >= 1) {
        return { points, unitDetected: unitToUse };
      }
    }
  }

  // Strategy 3: Generic 2-column (Month, Amount) CSV when filename itself hints electricity/power
  if (ELECTRICITY_KEYWORD_RE.test(sourceDocName) || /청구|요금|bill/i.test(sourceDocName)) {
    const startIdx = parseKoreanMonthToken(rows[0]?.[0] ?? '') ? 0 : 1;
    const headerUnit =
      startIdx === 1 ? detectUnitFromText(rows[0].join(' ')) : docUnit;
    const points: InternalPoint[] = [];
    for (let rIdx = startIdx; rIdx < rows.length; rIdx++) {
      const dataRow = rows[rIdx];
      if (dataRow.length < 2) continue;
      const monthParsed = parseKoreanMonthToken(dataRow[0] ?? '');
      if (!monthParsed) continue;
      const valParsed = parseMonetaryValue(dataRow[1] ?? '', headerUnit);
      if (!valParsed) continue;
      points.push({
        monthKey: monthParsed.monthKey,
        label: monthParsed.label,
        amountKrw: valParsed.amountKrw,
        sourceDocName,
        rawValueText: valParsed.rawText,
        sortKey: monthParsed.sortKey,
      });
    }
    if (points.length >= 1) {
      return { points, unitDetected: headerUnit };
    }
  }

  return { points: [], unitDetected: docUnit };
}

/** Extract monthly electricity values from unstructured text (PDF, DOCX paragraphs, reports) */
export function extractMonthlyElectricityFromText(
  text: string,
  sourceDocName: string
): MonthlyElectricitySeries | null {
  if (!text || !text.trim()) return null;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // First try treating tab-delimited or true comma-delimited table lines (ignore thousands-separator commas inside numbers)
  const hasRealCsvSeparator = (line: string): boolean => {
    if (line.includes('\t')) return true;
    const withoutNumericCommas = line.replace(/\d,(?=\d{3}(?:\D|$))/g, '');
    return withoutNumericCommas.includes(',');
  };

  const csvCandidateRows = lines
    .filter(hasRealCsvSeparator)
    .map((line) =>
      line.includes('\t') ? line.split('\t').map((c) => c.trim()) : parseCsvRows(line)[0] || []
    )
    .filter((r) => r.length >= 2);

  if (csvCandidateRows.length >= 2) {
    const fromTable = extractMonthlyElectricityFromTableRows(
      csvCandidateRows,
      sourceDocName,
      text.slice(0, 1200)
    );
    if (fromTable.points.length >= 1) {
      return finalizeSeries(fromTable.points, [sourceDocName], fromTable.unitDetected, 'document_parse');
    }
  }

  // Fallback: Line-by-line regex extraction (PDF / DOCX prose)
  const docUnit = detectUnitFromText(text.slice(0, 2000));
  const points: InternalPoint[] = [];
  const docMentionsElectricity = ELECTRICITY_KEYWORD_RE.test(text);

  // Track if we are inside a section mentioning electricity/power
  let inElectricitySection = false;
  let sectionCountdown = 0;

  for (const line of lines) {
    const lineHasKeyword = ELECTRICITY_KEYWORD_RE.test(line);
    if (lineHasKeyword) {
      inElectricitySection = true;
      sectionCountdown = 15;
    } else if (sectionCountdown > 0) {
      sectionCountdown--;
      if (sectionCountdown === 0) inElectricitySection = false;
    }

    // Skip lines that are clearly percentages or non-cost totals
    if (/(인상률|감가상각|인건비|보험료|세금과공과|회선)/.test(line) && !lineHasKeyword) {
      continue;
    }

    const shouldScanLine = lineHasKeyword || inElectricitySection || (docMentionsElectricity && /전력|전기/.test(sourceDocName));
    if (!shouldScanLine) continue;

    // Extract month token at start or within the line
    const monthRegex =
      /(?:(?:19|20)\d{2}\s*[-./년]\s*(?:0?[1-9]|1[0-2])\s*월?|\b2\d\s*년\s*(?:0?[1-9]|1[0-2])\s*월|(?:^|[^\d])(?:0?[1-9]|1[0-2])\s*월)/g;
    const monthMatches = Array.from(line.matchAll(monthRegex));
    if (monthMatches.length === 0) continue;

    const lineUnit = detectUnitFromText(line);
    const unitToUse = lineUnit !== '원' ? lineUnit : docUnit;

    // Case A: Single month on this line — look for monetary value after the month token
    if (monthMatches.length === 1) {
      const mText = monthMatches[0][0];
      const mIdx = (monthMatches[0].index ?? 0) + mText.length;
      const monthParsed = parseKoreanMonthToken(mText);
      if (!monthParsed) continue;

      const tail = line.slice(mIdx);
      // Avoid grabbing kWh numbers as KRW
      const cleanedTail = tail.replace(
        /\d+(?:,\d{3})*(?:\.\d+)?\s*(?:kwh|mwh|kw|%|개월|년|일|대|기)/gi,
        ' '
      );
      const valMatch = cleanedTail.match(
        /(\d+(?:,\d{3})*(?:\.\d+)?\s*억(?:\s*\d+(?:,\d{3})*(?:\.\d+)?\s*만)?\s*원?|\d+(?:,\d{3})*(?:\.\d+)?\s*(?:백만원|천원|만원|억원|백만|만|천|원)|\d{1,3}(?:,\d{3})+|\d{5,})/
      );
      if (!valMatch) continue;
      const parsedVal = parseMonetaryValue(valMatch[1], unitToUse);
      if (!parsedVal) continue;

      const usageMatch = tail.match(/(\d+(?:,\d{3})*(?:\.\d+)?\s*(?:kwh|mwh))/i);
      const usageKwh = usageMatch ? parseUsageNumber(usageMatch[1]) : undefined;

      points.push({
        monthKey: monthParsed.monthKey,
        label: monthParsed.label,
        amountKrw: parsedVal.amountKrw,
        usageKwh,
        sourceDocName,
        rawValueText: parsedVal.rawText,
        sortKey: monthParsed.sortKey,
      });
    } else if (monthMatches.length >= 2) {
      // Case B: Multiple "1월: 1.2억, 2월: 1.3억" pairs on a single line
      for (let i = 0; i < monthMatches.length; i++) {
        const cur = monthMatches[i];
        const next = monthMatches[i + 1];
        const monthParsed = parseKoreanMonthToken(cur[0]);
        if (!monthParsed) continue;
        const start = (cur.index ?? 0) + cur[0].length;
        const end = next ? (next.index ?? line.length) : line.length;
        const slice = line
          .slice(start, end)
          .replace(
            /\d+(?:,\d{3})*(?:\.\d+)?\s*(?:kwh|mwh|kw|%|개월|년|일|대|기)/gi,
            ' '
          );
        const valMatch = slice.match(
          /(\d+(?:,\d{3})*(?:\.\d+)?\s*억(?:\s*\d+(?:,\d{3})*(?:\.\d+)?\s*만)?\s*원?|\d+(?:,\d{3})*(?:\.\d+)?\s*(?:백만원|천원|만원|억원|백만|만|천|원)|\d{1,3}(?:,\d{3})+|\d{5,})/
        );
        if (!valMatch) continue;
        const parsedVal = parseMonetaryValue(valMatch[1], unitToUse);
        if (!parsedVal) continue;
        points.push({
          monthKey: monthParsed.monthKey,
          label: monthParsed.label,
          amountKrw: parsedVal.amountKrw,
          sourceDocName,
          rawValueText: parsedVal.rawText,
          sortKey: monthParsed.sortKey,
        });
      }
    }
  }

  if (points.length === 0) return null;
  return finalizeSeries(points, [sourceDocName], docUnit, 'document_parse');
}

function finalizeSeries(
  rawPoints: InternalPoint[],
  sourceDocNames: string[],
  unitDetected: UnitLabel,
  extractionMethod: 'be_result' | 'document_parse'
): MonthlyElectricitySeries | null {
  if (rawPoints.length === 0) return null;

  // Deduplicate by monthKey (keep the latest/most informative entry)
  const map = new Map<string, InternalPoint>();
  for (const pt of rawPoints) {
    const existing = map.get(pt.monthKey);
    if (!existing || (pt.usageKwh && !existing.usageKwh)) {
      map.set(pt.monthKey, pt);
    }
  }

  const sorted = Array.from(map.values())
    .sort((a, b) => a.sortKey - b.sortKey)
    .map(({ sortKey: _omit, ...rest }) => rest);

  return {
    points: sorted,
    sourceDocNames: Array.from(new Set(sourceDocNames)),
    unitDetected,
    extractionMethod,
  };
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Decode Korean CSV files supporting UTF-8 (with/without BOM) and EUC-KR fallback */
function decodeCsvBytes(bytes: Uint8Array): string {
  try {
    const utf8 = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return utf8;
  } catch {
    try {
      return new TextDecoder('euc-kr').decode(bytes);
    } catch {
      return new TextDecoder('utf-8').decode(bytes);
    }
  }
}

/** Lightweight ZIP reader using native DecompressionStream to extract word/document.xml from DOCX */
async function readDocxXmlText(bytes: Uint8Array): Promise<string | null> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;
  const targetName = 'word/document.xml';

  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break; // Local file header signature

    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const fileNameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const nameBytes = bytes.slice(nameStart, nameStart + fileNameLen);
    const fileName = new TextDecoder('utf-8').decode(nameBytes);
    const dataStart = nameStart + fileNameLen + extraLen;
    const dataEnd = dataStart + compressedSize;

    if (fileName === targetName && compressedSize > 0 && dataEnd <= bytes.length) {
      const payload = bytes.slice(dataStart, dataEnd);
      if (compressionMethod === 0) {
        return new TextDecoder('utf-8').decode(payload);
      }
      if (compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        await writer.write(payload);
        await writer.close();
        const decompressed = await new Response(ds.readable).arrayBuffer();
        return new TextDecoder('utf-8').decode(decompressed);
      }
      return null;
    }

    if (compressedSize === 0) {
      // Fallback: scan End of Central Directory / Central Directory if data descriptor flag used
      break;
    }
    offset = dataEnd;
  }

  // Fallback Central Directory scan (handles DOCX files written with data descriptors)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return null;
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let pos = cdOffset;
  for (let e = 0; e < totalEntries && pos + 46 <= bytes.length; e++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    const name = new TextDecoder('utf-8').decode(bytes.slice(pos + 46, pos + 46 + nameLen));
    if (name === targetName && localOffset + 30 <= bytes.length) {
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dStart = localOffset + 30 + lNameLen + lExtraLen;
      const payload = bytes.slice(dStart, dStart + compSize);
      if (method === 0) {
        return new TextDecoder('utf-8').decode(payload);
      }
      if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        await writer.write(payload);
        await writer.close();
        const decompressed = await new Response(ds.readable).arrayBuffer();
        return new TextDecoder('utf-8').decode(decompressed);
      }
      return null;
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }

  return null;
}

function parseDocxXmlToRowsAndText(xml: string): { rows: string[][]; text: string } {
  if (typeof DOMParser === 'undefined') {
    return { rows: [], text: xml.replace(/<[^>]+>/g, ' ') };
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const rows: string[][] = [];
  const tblRows = Array.from(doc.getElementsByTagName('w:tr'));
  for (const tr of tblRows) {
    const cells = Array.from(tr.getElementsByTagName('w:tc')).map((tc) =>
      Array.from(tc.getElementsByTagName('w:t'))
        .map((t) => t.textContent || '')
        .join('')
        .trim()
    );
    if (cells.some((c) => c.length > 0)) {
      rows.push(cells);
    }
  }
  const paragraphs = Array.from(doc.getElementsByTagName('w:p')).map((p) =>
    Array.from(p.getElementsByTagName('w:t'))
      .map((t) => t.textContent || '')
      .join('')
      .trim()
  );
  return { rows, text: paragraphs.filter(Boolean).join('\n') };
}

/**
 * Extract monthly electricity cost series from uploaded CSV / DOCX / PDF documents.
 * CSV & DOCX are parsed client-side; PDF is parsed via /api/documents/extract-monthly-electricity.
 */
export async function extractMonthlyElectricityFromDocs(
  docs: UploadedDataCenterDoc[],
  signal?: AbortSignal
): Promise<MonthlyElectricitySeries | null> {
  const allPoints: InternalPoint[] = [];
  const sourceDocNames: string[] = [];
  let detectedUnit: UnitLabel = '원';

  for (const doc of docs) {
    if (!doc.base64Data) continue;
    const fileName = doc.originalFileName || doc.name;
    const lower = fileName.toLowerCase();

    try {
      if (lower.endsWith('.csv')) {
        const bytes = base64ToUint8Array(doc.base64Data);
        const text = decodeCsvBytes(bytes);
        const rows = parseCsvRows(text);
        const parsed = extractMonthlyElectricityFromTableRows(rows, doc.name, text.slice(0, 1000));
        if (parsed.points.length > 0) {
          allPoints.push(...parsed.points);
          sourceDocNames.push(doc.name);
          detectedUnit = parsed.unitDetected;
        } else {
          const fallback = extractMonthlyElectricityFromText(text, doc.name);
          if (fallback && fallback.points.length > 0) {
            for (const pt of fallback.points) {
              const m = parseKoreanMonthToken(pt.label);
              allPoints.push({ ...pt, sortKey: m?.sortKey ?? allPoints.length + 1 });
            }
            sourceDocNames.push(doc.name);
            detectedUnit = fallback.unitDetected;
          }
        }
      } else if (lower.endsWith('.docx')) {
        const bytes = base64ToUint8Array(doc.base64Data);
        const xml = await readDocxXmlText(bytes);
        if (xml) {
          const { rows, text } = parseDocxXmlToRowsAndText(xml);
          const fromTbl = extractMonthlyElectricityFromTableRows(rows, doc.name, text.slice(0, 1200));
          if (fromTbl.points.length > 0) {
            allPoints.push(...fromTbl.points);
            sourceDocNames.push(doc.name);
            detectedUnit = fromTbl.unitDetected;
          } else {
            const fromTxt = extractMonthlyElectricityFromText(text, doc.name);
            if (fromTxt && fromTxt.points.length > 0) {
              for (const pt of fromTxt.points) {
                const m = parseKoreanMonthToken(pt.label);
                allPoints.push({ ...pt, sortKey: m?.sortKey ?? allPoints.length + 1 });
              }
              sourceDocNames.push(doc.name);
              detectedUnit = fromTxt.unitDetected;
            }
          }
        }
      } else if (lower.endsWith('.pdf')) {
        const res = await fetch('/api/documents/extract-monthly-electricity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            fileName: doc.name,
            base64Data: doc.base64Data,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            series?: MonthlyElectricitySeries | null;
          };
          if (data.series && data.series.points.length > 0) {
            for (const pt of data.series.points) {
              const m = parseKoreanMonthToken(pt.label) || parseKoreanMonthToken(pt.monthKey);
              allPoints.push({ ...pt, sortKey: m?.sortKey ?? allPoints.length + 1 });
            }
            sourceDocNames.push(doc.name);
            detectedUnit = data.series.unitDetected;
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      // Continue inspecting remaining documents safely
    }
  }

  return finalizeSeries(allPoints, sourceDocNames, detectedUnit, 'document_parse');
}
