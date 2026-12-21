import React from 'react';
import { Download } from 'lucide-react';
import {
  ForecastCostRow,
  ForecastPeriodKey,
  ForecastPeriodMeta,
  ForecastUnitMode,
} from '../../types';
import {
  formatEok,
  formatWon,
  getTotalMonths,
  parseWonInput,
} from '../../data/costForecastData';

interface ForecastTableCardProps {
  badgeText: string;
  title: string;
  unitMode: ForecastUnitMode;
  periods: ForecastPeriodMeta[];
  rows: ForecastCostRow[];
  totalsRow: ForecastCostRow;
  isEditable?: boolean;
  onCellChange?: (
    itemNumber: number,
    periodKey: ForecastPeriodKey,
    value: number
  ) => void;
  onPeriodChange?: (
    periodKey: ForecastPeriodKey,
    field: 'startDate' | 'endDate' | 'months',
    value: string | number
  ) => void;
}

export const ForecastTableCard: React.FC<ForecastTableCardProps> = ({
  badgeText,
  title,
  unitMode,
  periods,
  rows,
  totalsRow,
  isEditable = false,
  onCellChange,
  onPeriodChange,
}) => {
  const totalMonths = getTotalMonths(periods);

  const formatCell = (val: number) =>
    unitMode === 'won' ? formatWon(val) : formatEok(val, false);

  const status = (r: ForecastCostRow, key?: ForecastPeriodKey) => {
    if (!r.coverage) return undefined;
    const cells = key ? [r.coverage[key]] : Object.values(r.coverage);
    return {count:cells.reduce((n,c)=>n+(c?.count ?? 0),0), missing:cells.reduce((n,c)=>n+(c?.missing ?? 0),0),
      actual:cells.reduce((n,c)=>n+(c?.actual ?? 0),0), estimate:cells.reduce((n,c)=>n+(c?.estimate ?? 0),0)};
  };
  const display = (r: ForecastCostRow, val: number, key?: ForecastPeriodKey) => {
    const c = status(r,key);
    if (!c) return formatCell(val);
    if (!c.count) return <span title="미입력 또는 제외">—</span>;
    return <span title={`입력 ${formatWon(c.actual)||'0'}원 · 승인 추정 ${formatWon(c.estimate)||'0'}원`}>
      {c.missing>0 && <small className="text-amber-700 mr-1">일부</small>}
      {val === 0 ? '0' : unitMode==='eok' && val<1e6 ? (val/1e8).toPrecision(3) : formatCell(val)}
    </span>;
  };
  const csvValue = (r: ForecastCostRow,val:number,key?:ForecastPeriodKey) => {
    const c=status(r,key);
    if(c && !c.count) return '';
    return unitMode==='won'?String(val):String(val/1e8);
  };
  const handleExportCsv = () => {
    const headers = [
      '번호',
      '항목',
      ...periods.map((p) => `${p.label}(${p.startDate}~${p.endDate},${p.months}개월)`),
      `합계(${totalMonths}개월)`,
      '월평균',
    ];
    const escapeCsv = (s: string) => `"${s.replace(/"/g, '""')}"`;

    const dataLines = [...rows, totalsRow].map((r) => {
      const vals = periods.map(p=>csvValue(r,r.values[p.key],p.key));
      const totalStr=csvValue(r,r.total);
      const avgStr=csvValue(r,r.monthlyAvg);
      return [
        String(r.itemNumber),
        escapeCsv(r.name),
        ...vals,
        totalStr,
        avgStr,
      ].join(',');
    });

    const bom = '\uFEFF';
    const csv = bom + [headers.map(escapeCsv).join(','), ...dataLines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AIDC_운영비용전망_${rows.length}항목_${unitMode === 'won' ? '원단위' : '억단위'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card-enterprise bg-white overflow-hidden">
      {/* Card Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col gap-2 bg-white">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
            <span className="font-semibold text-[#2563EB]">{badgeText}</span>
            <span aria-hidden="true">·</span>
            <span>표 시각화</span>
            {isEditable && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-700">
                  직접 입력 모드 활성화
                </span>
              </>
            )}
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#172033]">
            {title}
          </h3>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-[8px] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {totalsRow.coverage && <p className="px-5 py-2 text-xs text-slate-600">— 집계 없음 · 일부: 미입력/제외 포함 소계 · 월평균은 표시된 전체 개월 기준 · CSV 공란은 미확인 금액</p>}
      {/* Spreadsheet-Fidelity Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            {/* Row 1: Period labels */}
            <tr className="bg-sky-200/80 text-[#172033] border-b border-sky-300/80">
              <th className="w-10 py-2 px-2 text-center font-mono font-semibold border-r border-sky-300/60 bg-slate-100 text-slate-500">
                #
              </th>
              <th className="min-w-[180px] py-2 px-3 text-left font-bold border-r border-sky-300/80 sticky left-0 z-10 bg-sky-200/95">
                비용 항목
              </th>
              {periods.map((p) => (
                <th
                  key={p.key}
                  className="min-w-[116px] py-2 px-2.5 text-center font-bold border-r border-sky-300/60 whitespace-nowrap"
                >
                  {p.label}
                </th>
              ))}
              <th className="min-w-[128px] py-2 px-2.5 text-center font-bold border-r border-sky-300/60 whitespace-nowrap">
                합계
              </th>
              <th className="min-w-[116px] py-2 px-2.5 text-center font-bold whitespace-nowrap">
                월평균
              </th>
            </tr>

            {/* Row 2: 기초 (Start date) */}
            <tr className="bg-sky-100/85 text-slate-700 border-b border-sky-200">
              <td className="py-1.5 px-2 text-center border-r border-sky-200/80 bg-slate-50" />
              <td className="py-1.5 px-3 font-semibold border-r border-sky-200 sticky left-0 z-10 bg-sky-100/95">
                기초
              </td>
              {periods.map((p) => (
                <td
                  key={p.key}
                  className="py-1.5 px-2 text-right font-mono tabular-nums border-r border-sky-200/70 whitespace-nowrap"
                >
                  {isEditable && onPeriodChange ? (
                    <input
                      type="text"
                      aria-label={`${p.label} 기초일`}
                      value={p.startDate}
                      onChange={(e) =>
                        onPeriodChange(p.key, 'startDate', e.target.value)
                      }
                      className="w-full px-1.5 py-0.5 text-right text-[11px] font-mono bg-white border border-sky-300 rounded focus:outline-none focus:border-[#2563EB]"
                    />
                  ) : (
                    p.startDate
                  )}
                </td>
              ))}
              <td className="py-1.5 px-2.5 border-r border-sky-200/70" />
              <td className="py-1.5 px-2.5" />
            </tr>

            {/* Row 3: 기말 (End date) */}
            <tr className="bg-sky-100/85 text-slate-700 border-b border-sky-200">
              <td className="py-1.5 px-2 text-center border-r border-sky-200/80 bg-slate-50" />
              <td className="py-1.5 px-3 font-semibold border-r border-sky-200 sticky left-0 z-10 bg-sky-100/95">
                기말
              </td>
              {periods.map((p) => (
                <td
                  key={p.key}
                  className="py-1.5 px-2 text-right font-mono tabular-nums border-r border-sky-200/70 whitespace-nowrap"
                >
                  {isEditable && onPeriodChange ? (
                    <input
                      type="text"
                      aria-label={`${p.label} 기말일`}
                      value={p.endDate}
                      onChange={(e) =>
                        onPeriodChange(p.key, 'endDate', e.target.value)
                      }
                      className="w-full px-1.5 py-0.5 text-right text-[11px] font-mono bg-white border border-sky-300 rounded focus:outline-none focus:border-[#2563EB]"
                    />
                  ) : (
                    p.endDate
                  )}
                </td>
              ))}
              <td className="py-1.5 px-2.5 border-r border-sky-200/70" />
              <td className="py-1.5 px-2.5" />
            </tr>

            {/* Row 4: 사용개월수 */}
            <tr className="bg-sky-100/85 text-[#172033] border-b border-slate-300">
              <td className="py-1.5 px-2 text-center border-r border-sky-200/80 bg-slate-50" />
              <td className="py-1.5 px-3 font-semibold border-r border-sky-200 sticky left-0 z-10 bg-sky-100/95">
                사용개월수
              </td>
              {periods.map((p) => (
                <td
                  key={p.key}
                  className="py-1.5 px-2 text-right font-mono tabular-nums font-medium border-r border-sky-200/70 whitespace-nowrap"
                >
                  {isEditable && onPeriodChange ? (
                    <div className="flex items-center justify-end gap-1">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        aria-label={`${p.label} 사용개월수`}
                        value={p.months}
                        onChange={(e) => {
                          const v = Math.max(
                            0,
                            Math.min(60, Math.round(Number(e.target.value) || 0))
                          );
                          onPeriodChange(p.key, 'months', v);
                        }}
                        className="w-14 px-1.5 py-0.5 text-right text-[11px] font-mono bg-white border border-sky-300 rounded focus:outline-none focus:border-[#2563EB]"
                      />
                      <span className="text-[11px] text-slate-500">개월</span>
                    </div>
                  ) : (
                    `${p.months} 개월`
                  )}
                </td>
              ))}
              <td className="py-1.5 px-2.5 text-right font-mono tabular-nums font-bold border-r border-sky-200/70 whitespace-nowrap">
                {totalMonths} 개월
              </td>
              <td className="py-1.5 px-2.5" />
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {rows.map((row) => (
              <tr
                key={row.itemNumber}
                className="hover:bg-blue-50/35 transition-colors group"
              >
                <td className="py-2 px-2 text-center font-mono text-[11px] text-slate-500 bg-slate-50 border-r border-slate-200 tabular-nums">
                  {row.itemNumber}
                </td>
                <td className="py-2 px-3 font-semibold text-rose-900 bg-rose-50/75 group-hover:bg-rose-100/60 border-r border-slate-200 sticky left-0 z-10 whitespace-nowrap transition-colors">
                  {row.name}
                </td>
                {periods.map(({key:periodKey}) => {
                  const val = row.values[periodKey];
                  const exactWonTooltip =
                    unitMode === 'eok' && val > 0
                      ? `${formatWon(val)} 원`
                      : undefined;

                  return (
                    <td
                      key={periodKey}
                      title={exactWonTooltip}
                      className={`py-1.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-100 whitespace-nowrap ${
                        val === 0 ? 'text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {isEditable && unitMode === 'won' && onCellChange ? (
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={`${row.name} ${periodKey} 금액`}
                          value={val === 0 ? '' : val.toLocaleString('ko-KR')}
                          placeholder="0"
                          onChange={(e) =>
                            onCellChange(
                              row.itemNumber,
                              periodKey,
                              parseWonInput(e.target.value)
                            )
                          }
                          className="w-full min-w-[96px] px-1.5 py-1 text-right text-xs font-mono tabular-nums text-[#172033] bg-blue-50/40 hover:bg-white focus:bg-white border border-slate-200 focus:border-[#2563EB] rounded focus:outline-none"
                        />
                      ) : (
                        display(row,val,periodKey)
                      )}
                    </td>
                  );
                })}
                <td
                  title={
                    unitMode === 'eok' && row.total > 0
                      ? `${formatWon(row.total)} 원`
                      : undefined
                  }
                  className={`py-2 px-2.5 text-right font-mono tabular-nums font-semibold border-r border-slate-200 bg-slate-50/60 whitespace-nowrap ${
                    row.total === 0 ? 'text-slate-400' : 'text-[#172033]'
                  }`}
                >
                  {display(row,row.total)}
                </td>
                <td
                  title={
                    unitMode === 'eok' && row.monthlyAvg > 0
                      ? `${formatWon(row.monthlyAvg)} 원`
                      : undefined
                  }
                  className={`py-2 px-2.5 text-right font-mono tabular-nums whitespace-nowrap ${
                    row.monthlyAvg === 0 ? 'text-slate-400' : 'text-slate-700'
                  }`}
                >
                  {display(row,row.monthlyAvg)}
                </td>
              </tr>
            ))}

            {/* Totals Row (합계) */}
            <tr className="bg-amber-300/85 text-[#172033] font-bold border-t-2 border-amber-400">
              <td className="py-2.5 px-2 text-center font-mono text-[11px] text-slate-700 bg-slate-100 border-r border-amber-400/70 tabular-nums">
                {totalsRow.itemNumber}
              </td>
              <td className="py-2.5 px-3 font-bold text-[#172033] bg-amber-300 border-r border-amber-400/70 sticky left-0 z-10 whitespace-nowrap">
                {totalsRow.name}
              </td>
              {periods.map(({key:periodKey}) => {
                const val = totalsRow.values[periodKey];
                return (
                  <td
                    key={periodKey}
                    title={
                      unitMode === 'eok' && val > 0
                        ? `${formatWon(val)} 원`
                        : undefined
                    }
                    className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-amber-400/50 whitespace-nowrap"
                  >
                    {display(totalsRow,val,periodKey)}
                  </td>
                );
              })}
              <td
                title={
                  unitMode === 'eok' && totalsRow.total > 0
                    ? `${formatWon(totalsRow.total)} 원`
                    : undefined
                }
                className="py-2.5 px-2.5 text-right font-mono tabular-nums border-r border-amber-400/60 whitespace-nowrap"
              >
                {display(totalsRow,totalsRow.total)}
              </td>
              <td
                title={
                  unitMode === 'eok' && totalsRow.monthlyAvg > 0
                    ? `${formatWon(totalsRow.monthlyAvg)} 원`
                    : undefined
                }
                className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap"
              >
                {display(totalsRow,totalsRow.monthlyAvg)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
