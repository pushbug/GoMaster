'use client';

import React from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DayColorTier,
  DayMatchSummary,
  getCalendarGridDays,
  toLocalDateKey,
} from '@/lib/storage/match-calendar';

interface HistoryCalendarProps {
  year: number;
  monthIndex: number;
  byDate: Record<string, DayMatchSummary>;
  selectedDateKey: string | null;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (dateKey: string | null) => void;
}

const WEEKDAY_LABELS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

const THAI_MONTH_NAMES = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const TIER_CLASSES: Record<DayColorTier, string> = {
  none: 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700',
  'all-win':
    'bg-emerald-900/75 border-emerald-500/60 text-emerald-100 hover:border-emerald-400',
  'mostly-win':
    'bg-gradient-to-br from-emerald-900/65 to-amber-900/45 border-emerald-500/45 text-emerald-100 hover:border-emerald-400',
  even:
    'bg-amber-900/45 border-amber-500/50 text-amber-100 hover:border-amber-400',
  'mostly-loss':
    'bg-gradient-to-br from-amber-900/35 to-red-900/55 border-red-500/45 text-red-100 hover:border-red-400',
  'all-loss':
    'bg-red-900/70 border-red-500/60 text-red-100 hover:border-red-400',
};

export function HistoryCalendar({
  year,
  monthIndex,
  byDate,
  selectedDateKey,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
}: HistoryCalendarProps) {
  const cells = getCalendarGridDays(year, monthIndex);
  const todayKey = toLocalDateKey(new Date());
  const displayYearBE = year + 543;

  return (
    <section
      data-testid="history-calendar"
      className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 sm:p-4 flex flex-col gap-3 min-w-0"
    >
      {/* Month Navigation Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <h2
            data-testid="history-month-label"
            className="text-sm sm:text-base font-bold text-zinc-100 truncate"
          >
            {THAI_MONTH_NAMES[monthIndex]} {displayYearBE}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedDateKey && (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              className="px-2 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-medium text-amber-300 transition-colors cursor-pointer"
            >
              ดูทั้งเดือน
            </button>
          )}
          <button
            type="button"
            data-testid="history-month-prev"
            onClick={onPrevMonth}
            aria-label="เดือนก่อนหน้า"
            className="p-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="history-month-next"
            onClick={onNextMonth}
            aria-label="เดือนถัดไป"
            className="p-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekday Header */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
        {WEEKDAY_LABELS.map((label, idx) => (
          <div
            key={label}
            className={`text-[11px] font-semibold py-1 ${
              idx === 0 ? 'text-red-400/80' : 'text-zinc-500'
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((cell) => {
          const summary = cell.isCurrentMonth ? byDate[cell.dateKey] : undefined;
          const isSelected = selectedDateKey === cell.dateKey;
          const isToday = cell.dateKey === todayKey;
          const tier: DayColorTier = summary?.tier ?? 'none';

          if (!cell.isCurrentMonth) {
            return (
              <div
                key={cell.dateKey}
                className="min-h-[54px] sm:min-h-[72px] rounded-lg border border-zinc-900/80 bg-zinc-950/25 p-1 sm:p-1.5 text-zinc-700 select-none"
              >
                <span className="text-[11px] font-mono">{cell.dayNumber}</span>
              </div>
            );
          }

          return (
            <button
              key={cell.dateKey}
              type="button"
              data-testid={`history-day-${cell.dateKey}`}
              onClick={() => onSelectDate(isSelected ? null : cell.dateKey)}
              className={`min-h-[54px] sm:min-h-[72px] rounded-lg border p-1 sm:p-1.5 flex flex-col justify-between text-left transition-all cursor-pointer min-w-0 ${
                TIER_CLASSES[tier]
              } ${
                isSelected
                  ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-zinc-900'
                  : isToday
                  ? 'ring-1 ring-zinc-400/60'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  className={`text-[11px] font-mono font-bold leading-none ${
                    isToday ? 'text-amber-300' : ''
                  }`}
                >
                  {cell.dayNumber}
                </span>
                {summary && (
                  <span className="text-[10px] font-mono font-bold px-1 rounded bg-black/30 text-zinc-100 leading-tight">
                    {summary.total}
                  </span>
                )}
              </div>

              {summary ? (
                <div className="mt-1 flex flex-col gap-0.5 min-w-0">
                  <span className="hidden sm:inline text-[10px] font-medium truncate opacity-90">
                    {summary.total} เกม
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-mono font-semibold truncate">
                    <span className="text-emerald-300">{summary.wins}W</span>
                    {' '}
                    <span className="text-red-300">{summary.losses}L</span>
                  </span>
                </div>
              ) : (
                <span className="text-[10px] text-zinc-700 font-mono">-</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/80 text-[10px] text-zinc-400">
        <span>สีช่องตามผลงานรายวัน:</span>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-900 border border-emerald-500/60" />
            ชนะทั้งหมด
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-900/60 border border-amber-500/50" />
            สลับ/เท่ากัน
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-900/75 border border-red-500/60" />
            แพ้มากกว่า
          </span>
        </div>
      </div>
    </section>
  );
}
