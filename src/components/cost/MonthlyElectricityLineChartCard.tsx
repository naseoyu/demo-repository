import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  TrendingUp,
  Upload,
  Zap,
  AlertCircle,
} from 'lucide-react';
import type {
  Be1AnalysisReport,
  ForecastUnitMode,
  MonthlyElectricitySeries,
  UploadedDataCenterDoc,
} from '../../types';
import { formatEok, formatWon } from '../../data/costForecastData';
import {
  extractMonthlyElectricityFromDocs,
  extractMonthlyElectricityFromText,
} from '../../utils/monthlyElectricityParser';
import { parseUploadedFiles } from '../../utils/uploadHelpers';

interface MonthlyElectricityLineChartCardProps {
  uploadedDocs: UploadedDataCenterDoc[];
  be1Report?: Be1AnalysisReport;
  initialSeries?: MonthlyElectricitySeries;
  unitMode: ForecastUnitMode;
  syncKey?: string;
}

function formatKoreanShort(val: number): string {
  if (val <= 0) return '0';
  if (val >= 100_000_000) {
    const eok = val / 100_000_000;
    if (Math.abs(eok - Math.round(eok)) < 1e-6) {
      return `${Math.round(eok).toLocaleString('ko-KR')}억`;
    }
    return `${eok.toLocaleString('ko-KR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}억`;
  }
  if (val >= 10_000) {
    return `${Math.round(val / 10_000).toLocaleString('ko-KR')}만`;
  }
  return `${Math.round(val).toLocaleString('ko-KR')}원`;
}

function computeNiceAxis(maxVal: number): { max: number; step: number; ticks: number[] } {
  if (maxVal <= 0) {
    return { max: 100_000_000, step: 25_000_000, ticks: [0, 25_000_000, 50_000_000, 75_000_000, 100_000_000] };
  }
  const padded = maxVal * 1.15;
  const candidates = [
    100_000,
    250_000,
    500_000,
    1_000_000,
    2_000_000,
    5_000_000,
    10_000_000,
    20_000_000,
    50_000_000,
    100_000_000,
    200_000_000,
    500_000_000,
    1_000_000_000,
    2_000_000_000,
    5_000_000_000,
    10_000_000_000,
  ];
  for (const step of candidates) {
    const count = Math.ceil(padded / step);
    if (count >= 3 && count <= 5) {
      const ticks = Array.from({ length: count + 1 }, (_, i) => i * step);
      return { max: count * step, step, ticks };
    }
  }
  const rawStep = padded / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const niceStep = Math.ceil(rawStep / mag) * mag;
  const count = Math.max(4, Math.ceil(padded / niceStep));
  const ticks = Array.from({ length: count + 1 }, (_, i) => i * niceStep);
  return { max: count * niceStep, step: niceStep, ticks };
}

export const MonthlyElectricityLineChartCard: React.FC<
  MonthlyElectricityLineChartCardProps
> = ({
  uploadedDocs,
  be1Report,
  initialSeries,
  unitMode,
  syncKey = 'default',
}) => {
  const [series, setSeries] = useState<MonthlyElectricitySeries | null>(
    initialSeries ?? null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const [showAverageLine, setShowAverageLine] = useState(true);
  const [hasManualOverride, setHasManualOverride] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const docsSignature = useMemo(
    () =>
      uploadedDocs
        .map(
          (d) =>
            `${d.id}:${d.originalFileName || d.name}:${d.base64Data?.length ?? 0}`
        )
        .join('|'),
    [uploadedDocs]
  );

  // Automatically extract monthly electricity data from uploaded documents (or BE1 report text)
  useEffect(() => {
    if (hasManualOverride) return;

    if (initialSeries && initialSeries.points.length > 0) {
      setSeries(initialSeries);
      setIsLoading(false);
      return;
    }

    const docsWithBytes = uploadedDocs.filter((d) => Boolean(d.base64Data));
    const controller = new AbortController();

    async function runExtraction() {
      if (docsWithBytes.length > 0) {
        setIsLoading(true);
        try {
          const extracted = await extractMonthlyElectricityFromDocs(
            docsWithBytes,
            controller.signal
          );
          if (extracted && extracted.points.length > 0) {
            setSeries(extracted);
            setIsLoading(false);
            return;
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }

      // Secondary fallback: scan BE1 report blocks if present
      if (be1Report?.blocks?.length) {
        const reportText = be1Report.blocks.map((b) => b.text).join('\n');
        const fromReport = extractMonthlyElectricityFromText(
          reportText,
          be1Report.title || 'BE1 분석 리포트'
        );
        if (fromReport && fromReport.points.length > 0) {
          setSeries({ ...fromReport, extractionMethod: 'be_result' });
          setIsLoading(false);
          return;
        }
      }

      setSeries(null);
      setIsLoading(false);
    }

    void runExtraction();
    return () => controller.abort();
  }, [docsSignature, syncKey, initialSeries, be1Report, hasManualOverride]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset manual override when switching analysis history entries
  useEffect(() => {
    setHasManualOverride(false);
    setUploadError(null);
    setHoveredIdx(null);
  }, [syncKey]);

  const handleDirectUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);
    setIsLoading(true);

    try {
      const { validDocs, errors } = await parseUploadedFiles(files, 0, '');
      if (errors.length > 0 && validDocs.length === 0) {
        setUploadError(errors.join(' '));
        setIsLoading(false);
        return;
      }
      const extracted = await extractMonthlyElectricityFromDocs(validDocs);
      if (extracted && extracted.points.length > 0) {
        setSeries(extracted);
        setHasManualOverride(true);
        setHoveredIdx(null);
      } else {
        setUploadError(
          '업로드한 파일에서 월별 전기세(전력료·전기요금) 수치를 찾지 못했습니다. 월(예: 2026-01, 1월)과 금액이 포함된 CSV·DOCX·PDF 형식인지 확인해 주세요.'
        );
      }
    } catch {
      setUploadError('파일을 읽는 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsLoading(false);
      e.target.value = '';
    }
  };

  const formatMetric = (val: number): string => {
    if (val <= 0) return '-';
    return unitMode === 'won'
      ? `${formatWon(val)} 원`
      : `${formatEok(val, false)} 억 원`;
  };

  const points = series?.points ?? [];
  const hasData = points.length > 0;
  const hasUsageKwh = points.some((p) => typeof p.usageKwh === 'number' && p.usageKwh > 0);
  const docsWithContentCount = uploadedDocs.filter((d) => Boolean(d.base64Data)).length;

  const stats = useMemo(() => {
    if (points.length === 0) return null;
    const total = points.reduce((sum, p) => sum + p.amountKrw, 0);
    const avg = Math.round(total / points.length);
    let maxPt = points[0];
    let minPt = points[0];
    for (const pt of points) {
      if (pt.amountKrw > maxPt.amountKrw) maxPt = pt;
      if (pt.amountKrw < minPt.amountKrw) minPt = pt;
    }
    return { total, avg, maxPt, minPt };
  }, [points]);

  // SVG Layout geometry
  const svgW = 860;
  const svgH = 290;
  const padL = 68;
  const padR = 26;
  const padT = 28;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const yAxis = useMemo(
    () => computeNiceAxis(stats?.maxPt.amountKrw ?? 0),
    [stats?.maxPt.amountKrw]
  );

  const coords = useMemo(() => {
    if (points.length === 0) return [];
    return points.map((pt, idx) => {
      const x =
        points.length === 1
          ? padL + plotW / 2
          : padL + (idx / (points.length - 1)) * plotW;
      const y = padT + plotH - (yAxis.max > 0 ? (pt.amountKrw / yAxis.max) * plotH : 0);
      return { x, y, pt, idx };
    });
  }, [points, yAxis.max, plotW, plotH]);

  const linePath = useMemo(() => {
    if (coords.length < 2) return '';
    return coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
      .join(' ');
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length < 2) return '';
    const baseY = padT + plotH;
    return [
      `M ${coords[0].x.toFixed(2)} ${baseY.toFixed(2)}`,
      ...coords.map((c) => `L ${c.x.toFixed(2)} ${c.y.toFixed(2)}`),
      `L ${coords[coords.length - 1].x.toFixed(2)} ${baseY.toFixed(2)}`,
      'Z',
    ].join(' ');
  }, [coords, plotH]);

  const avgY =
    stats && yAxis.max > 0
      ? padT + plotH - (stats.avg / yAxis.max) * plotH
      : null;

  const labelStep =
    points.length <= 12 ? 1 : points.length <= 24 ? 2 : Math.ceil(points.length / 12);

  const activeCoord = hoveredIdx !== null ? coords[hoveredIdx] ?? null : null;
  const prevAmount =
    activeCoord && activeCoord.idx > 0
      ? points[activeCoord.idx - 1].amountKrw
      : null;
  const momPct =
    activeCoord && prevAmount && prevAmount > 0
      ? ((activeCoord.pt.amountKrw - prevAmount) / prevAmount) * 100
      : null;

  return (
    <div className="card-enterprise bg-white overflow-hidden">
      {/* Hidden Direct Upload Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.docx,.pdf"
        multiple
        className="hidden"
        onChange={handleDirectUpload}
      />

      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          {hasData && series && (
            <div className="text-xs text-slate-500 mb-0.5">
              <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                {points.length}개월 추출 완료 (기준 단위: {series.unitDetected})
              </span>
            </div>
          )}
          <h3 className="text-sm sm:text-base font-bold text-[#172033] flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#2563EB] shrink-0" />
            <span>월별 전기세 추이 꺾은선 그래프</span>
          </h3>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {hasData && (
            <button
              type="button"
              onClick={() => setShowAverageLine((v) => !v)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-[8px] border transition-colors cursor-pointer whitespace-nowrap ${
                showAverageLine
                  ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              월평균 기준선 {showAverageLine ? '표시 중' : '숨김'}
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:bg-blue-400 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{hasData ? '전기세 서류 다시 불러오기' : '전기세 서류 업로드'}</span>
          </button>
        </div>
      </div>

      {/* Upload / Parse Error Banner */}
      {uploadError && (
        <div className="mx-5 mt-4 p-3 rounded-[8px] bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{uploadError}</span>
        </div>
      )}

      {/* Body */}
      <div className="p-5 sm:p-6">
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-xs text-slate-600">
            <Loader2 className="w-6 h-6 text-[#2563EB] animate-spin" />
            <span>업로드한 서류에서 월별 전기세(전력료) 내역을 추출하고 있습니다...</span>
          </div>
        ) : !hasData || !stats || !series ? (
          /* Honest Empty State (Zero fabricated numbers) */
          <div className="rounded-[12px] border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-[10px] bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="max-w-lg mx-auto space-y-1.5">
              <p className="text-sm font-bold text-[#172033]">
                업로드된 서류에서 월별 전기세 내역을 아직 찾지 못했습니다
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {docsWithContentCount > 0
                  ? `첨부된 서류 ${docsWithContentCount}건을 확인했으나 월별(예: 2026-01, 1월 등) 전기세·전력료 금액 항목이 식별되지 않았습니다. 임의의 가상 수치로 그래프를 채우지 않습니다.`
                  : '현재 이력에 원본 파일 데이터가 남아 있지 않거나 서류가 첨부되지 않았습니다. 임의의 가상 수치로 그래프를 채우지 않습니다.'}
              </p>
              <p className="text-[11px] text-slate-500">
                월별 전기요금 청구서 또는 전력료 내역이 담긴 <strong>CSV · DOCX · PDF</strong> 파일을 업로드하면 즉시 꺾은선 그래프로 표시됩니다.
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-[8px] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>월별 전기세 서류 파일 선택</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Source Doc Meta + Hover Readout Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-slate-600 min-w-0">
                <FileText className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span className="font-semibold text-slate-700">참고 서류:</span>
                <span className="font-mono text-[11px] text-slate-600 truncate max-w-[380px]">
                  {series.sourceDocNames.join(', ')}
                </span>
              </div>

              <div className="font-mono tabular-nums text-[#172033]">
                {activeCoord ? (
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
                    <span className="font-sans font-bold">{activeCoord.pt.label}</span>
                    <span className="text-slate-400">·</span>
                    <strong className="text-[#2563EB]">
                      {formatMetric(activeCoord.pt.amountKrw)}
                    </strong>
                    {typeof activeCoord.pt.usageKwh === 'number' &&
                      activeCoord.pt.usageKwh > 0 && (
                        <span className="text-slate-500">
                          ({activeCoord.pt.usageKwh.toLocaleString('ko-KR')} kWh)
                        </span>
                      )}
                    {momPct !== null && (
                      <span
                        className={`text-[11px] font-semibold ${
                          momPct > 0
                            ? 'text-red-600'
                            : momPct < 0
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }`}
                      >
                        전월 대비 {momPct > 0 ? '+' : ''}
                        {momPct.toFixed(1)}%
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="font-sans text-[11px] text-slate-400">
                    그래프 위의 월별 포인트에 마우스를 올리면 상세 금액과 전월 대비 증감률이 표시됩니다
                  </span>
                )}
              </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-[10px] bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-medium text-slate-500">
                  추출 기간 합계 ({points.length}개월)
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-[#172033] tabular-nums mt-0.5">
                  {formatMetric(stats.total)}
                </div>
              </div>
              <div className="p-3.5 rounded-[10px] bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-medium text-slate-500">월평균 전기세</div>
                <div className="text-sm sm:text-base font-bold font-mono text-[#2563EB] tabular-nums mt-0.5">
                  {formatMetric(stats.avg)}
                </div>
              </div>
              <div className="p-3.5 rounded-[10px] bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-medium text-slate-500">
                  최고 월 ({stats.maxPt.label})
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-red-600 tabular-nums mt-0.5">
                  {formatMetric(stats.maxPt.amountKrw)}
                </div>
              </div>
              <div className="p-3.5 rounded-[10px] bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-medium text-slate-500">
                  최저 월 ({stats.minPt.label})
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-emerald-700 tabular-nums mt-0.5">
                  {formatMetric(stats.minPt.amountKrw)}
                </div>
              </div>
            </div>

            {/* Responsive SVG Line Chart */}
            <div className="w-full overflow-x-auto">
              <div className="min-w-[540px]">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label="월별 전기세 추이 꺾은선 그래프"
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <defs>
                    <linearGradient id="elecAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid Lines & Y-Axis Labels */}
                  {yAxis.ticks.map((val) => {
                    const y =
                      padT + plotH - (yAxis.max > 0 ? (val / yAxis.max) * plotH : 0);
                    return (
                      <g key={val}>
                        <line
                          x1={padL}
                          x2={svgW - padR}
                          y1={y}
                          y2={y}
                          stroke={val === 0 ? '#cbd5e1' : '#f1f5f9'}
                          strokeWidth={1}
                        />
                        <text
                          x={padL - 10}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-500 text-[11px] font-mono tabular-nums"
                        >
                          {unitMode === 'eok'
                            ? val === 0
                              ? '0'
                              : `${formatEok(val)}억`
                            : formatKoreanShort(val)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Vertical Y-Axis Line */}
                  <line
                    x1={padL}
                    x2={padL}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="#cbd5e1"
                    strokeWidth={1}
                  />

                  {/* Average Reference Line */}
                  {showAverageLine && avgY !== null && (
                    <g>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={avgY}
                        y2={avgY}
                        stroke="#10B981"
                        strokeWidth={1.5}
                        strokeDasharray="5 4"
                      />
                      <text
                        x={svgW - padR - 4}
                        y={Math.max(padT + 10, avgY - 6)}
                        textAnchor="end"
                        className="fill-emerald-700 text-[10px] font-semibold font-mono"
                      >
                        평균 {formatKoreanShort(stats.avg)}
                      </text>
                    </g>
                  )}

                  {/* Area under line */}
                  {areaPath && <path d={areaPath} fill="url(#elecAreaGrad)" />}

                  {/* Main Line */}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Hovered vertical crosshair */}
                  {activeCoord && (
                    <line
                      x1={activeCoord.x}
                      x2={activeCoord.x}
                      y1={padT}
                      y2={padT + plotH}
                      stroke="#2563EB"
                      strokeWidth={1}
                      strokeDasharray="3 3"
                      opacity={0.5}
                    />
                  )}

                  {/* Data Points & X-Axis Labels */}
                  {coords.map((c) => {
                    const isHovered = hoveredIdx === c.idx;
                    const showXLabel =
                      c.idx % labelStep === 0 || c.idx === coords.length - 1;
                    const showValueLabel =
                      isHovered || points.length <= 12;

                    return (
                      <g key={c.pt.monthKey}>
                        {/* Invisible wide hit target for smooth hover */}
                        <rect
                          x={c.x - Math.max(14, plotW / Math.max(points.length * 2, 2))}
                          y={padT}
                          width={Math.max(28, plotW / Math.max(points.length, 1))}
                          height={plotH + 10}
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredIdx(c.idx)}
                        />

                        {/* Point Marker */}
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={isHovered ? 6 : 4}
                          fill={isHovered ? '#2563EB' : '#ffffff'}
                          stroke="#2563EB"
                          strokeWidth={isHovered ? 2.5 : 2}
                          className="pointer-events-none transition-all duration-100"
                        />

                        {/* Data Value above point */}
                        {showValueLabel && (
                          <text
                            x={c.x}
                            y={Math.max(14, c.y - (isHovered ? 12 : 9))}
                            textAnchor="middle"
                            className={`text-[10px] font-mono tabular-nums pointer-events-none ${
                              isHovered
                                ? 'fill-[#2563EB] font-bold'
                                : 'fill-[#172033] font-semibold'
                            }`}
                          >
                            {unitMode === 'eok'
                              ? `${formatEok(c.pt.amountKrw)}억`
                              : formatKoreanShort(c.pt.amountKrw)}
                          </text>
                        )}

                        {/* X-Axis Month Label */}
                        {showXLabel && (
                          <text
                            x={c.x}
                            y={padT + plotH + 22}
                            textAnchor="middle"
                            className={`text-[11px] font-mono tabular-nums ${
                              isHovered
                                ? 'fill-[#2563EB] font-bold'
                                : 'fill-slate-600'
                            }`}
                          >
                            {c.pt.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Collapsible Extracted Data Table for Audit */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowTable((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#2563EB] cursor-pointer transition-colors"
              >
                {showTable ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
                <span>
                  추출된 월별 전기세 수치 표 {showTable ? '접기' : '보기'} ({points.length}개월)
                </span>
              </button>

              {showTable && (
                <div className="mt-3 overflow-x-auto border border-slate-200 rounded-[10px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2.5 px-3.5 font-semibold">월</th>
                        <th className="py-2.5 px-3.5 font-semibold text-right">
                          전기세 ({unitMode === 'eok' ? '억 원' : '원'})
                        </th>
                        <th className="py-2.5 px-3.5 font-semibold text-right">
                          전월 대비
                        </th>
                        {hasUsageKwh && (
                          <th className="py-2.5 px-3.5 font-semibold text-right">
                            사용량 (kWh)
                          </th>
                        )}
                        <th className="py-2.5 px-3.5 font-semibold">출처 서류</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {points.map((pt, idx) => {
                        const prev = idx > 0 ? points[idx - 1].amountKrw : null;
                        const diffPct =
                          prev && prev > 0
                            ? ((pt.amountKrw - prev) / prev) * 100
                            : null;
                        return (
                          <tr key={pt.monthKey} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3.5 font-mono font-semibold text-[#172033]">
                              {pt.label}
                            </td>
                            <td className="py-2 px-3.5 font-mono text-right text-[#172033] tabular-nums">
                              {formatMetric(pt.amountKrw)}
                            </td>
                            <td
                              className={`py-2 px-3.5 font-mono text-right tabular-nums ${
                                diffPct === null
                                  ? 'text-slate-400'
                                  : diffPct > 0
                                  ? 'text-red-600'
                                  : diffPct < 0
                                  ? 'text-emerald-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {diffPct === null
                                ? '-'
                                : `${diffPct > 0 ? '+' : ''}${diffPct.toFixed(1)}%`}
                            </td>
                            {hasUsageKwh && (
                              <td className="py-2 px-3.5 font-mono text-right text-slate-600 tabular-nums">
                                {pt.usageKwh
                                  ? pt.usageKwh.toLocaleString('ko-KR')
                                  : '-'}
                              </td>
                            )}
                            <td className="py-2 px-3.5 text-slate-500 truncate max-w-[260px]">
                              {pt.sourceDocName}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
