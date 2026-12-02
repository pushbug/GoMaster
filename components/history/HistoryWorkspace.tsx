'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Award, Download, Flame, Layers, Trophy } from 'lucide-react';
import { HistoryCalendar } from '@/components/history/HistoryCalendar';
import { MatchReviewView } from '@/components/history/MatchReviewView';
import {
  buildMonthlyStats,
  downloadMatchSgf,
  toLocalDateKey,
} from '@/lib/storage/match-calendar';
import {
  getMatchHistory,
  MAX_SAVED_MATCHES,
  MatchRecord,
} from '@/lib/storage/match-history';

export function HistoryWorkspace() {
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [now] = useState(() => new Date());
  const [viewYear, setViewYear] = useState(() => now.getFullYear());
  const [viewMonthIndex, setViewMonthIndex] = useState(() => now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [reviewMatch, setReviewMatch] = useState<MatchRecord | null>(null);

  useEffect(() => {
    setMatches(getMatchHistory());
  }, []);

  const monthlyStats = useMemo(
    () => buildMonthlyStats(matches, viewYear, viewMonthIndex),
    [matches, viewYear, viewMonthIndex]
  );

  const displayedMatches = useMemo(() => {
    if (selectedDateKey) {
      return monthlyStats.byDate[selectedDateKey]?.matches ?? [];
    }
    return monthlyStats.sortedMatches;
  }, [monthlyStats, selectedDateKey]);

  const handlePrevMonth = () => {
    setSelectedDateKey(null);
    if (viewMonthIndex === 0) {
      setViewYear((y) => y - 1);
      setViewMonthIndex(11);
    } else {
      setViewMonthIndex((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setSelectedDateKey(null);
    if (viewMonthIndex === 11) {
      setViewYear((y) => y + 1);
      setViewMonthIndex(0);
    } else {
      setViewMonthIndex((m) => m + 1);
    }
  };

  if (reviewMatch) {
    return (
      <MatchReviewView
        match={reviewMatch}
        onBackToCalendar={() => setReviewMatch(null)}
      />
    );
  }

  return (
    <div
      data-testid="history-page"
      className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-zinc-950 text-zinc-100 overflow-x-hidden"
    >
      {/* Top Bar with Back Button to Home */}
      <header className="border-b border-zinc-800 bg-zinc-900 sticky top-0 z-30 px-3 sm:px-4 lg:px-6 py-2.5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Link
            href="/"
            data-testid="history-back-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-100 transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>กลับหน้าหลัก</span>
          </Link>

          <div className="hidden sm:flex w-8 h-8 rounded-lg bg-amber-500 items-center justify-center text-zinc-950 font-bold shrink-0">
            <Layers className="w-4 h-4 stroke-[2.5]" />
          </div>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-zinc-100 truncate">
              ปฏิทินประวัติการแข่งขัน (Match Calendar)
            </h1>
            <p className="text-[11px] text-zinc-400 truncate">
              เก็บประวัติล่าสุดสูงสุด {MAX_SAVED_MATCHES} เกม · คลิกเกมเพื่อเปิดกระดานทบทวน
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-300 shrink-0">
          {`${matches.length} / ${MAX_SAVED_MATCHES} เกม`}
        </span>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 min-h-0 max-w-[1700px] w-full mx-auto p-3 lg:px-6 lg:py-4">
        <div className="lg:h-full grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Panel: Monthly Calendar */}
          <div className="lg:col-span-6 xl:col-span-7 lg:h-full lg:overflow-y-auto min-w-0">
            <HistoryCalendar
              year={viewYear}
              monthIndex={viewMonthIndex}
              byDate={monthlyStats.byDate}
              selectedDateKey={selectedDateKey}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onSelectDate={setSelectedDateKey}
            />
          </div>

          {/* Right Panel: Monthly Summary + Pro-style Match List */}
          <aside className="lg:col-span-6 xl:col-span-5 lg:h-full min-h-0 flex flex-col gap-3 min-w-0">
            {/* Monthly Summary Card */}
            <section
              data-testid="history-summary-card"
              className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-3.5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                  <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>สรุปผลงานประจำเดือน</span>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-[11px] font-semibold text-amber-300">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  ชนะติดต่อกันสูงสุด: <span className="font-mono font-bold">{monthlyStats.maxWinStreak}</span> ครั้ง
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                  <div className="text-[10px] text-zinc-500">ทั้งหมด</div>
                  <div className="text-sm sm:text-base font-bold font-mono text-zinc-100">
                    {monthlyStats.total}
                  </div>
                </div>
                <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                  <div className="text-[10px] text-zinc-500">ชนะ</div>
                  <div className="text-sm sm:text-base font-bold font-mono text-emerald-400">
                    {monthlyStats.wins}
                  </div>
                </div>
                <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                  <div className="text-[10px] text-zinc-500">แพ้</div>
                  <div className="text-sm sm:text-base font-bold font-mono text-red-400">
                    {monthlyStats.losses}
                  </div>
                </div>
                <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                  <div className="text-[10px] text-zinc-500">Winrate</div>
                  <div className="text-sm sm:text-base font-bold font-mono text-amber-300">
                    {monthlyStats.winrate}%
                  </div>
                </div>
              </div>
            </section>

            {/* Pro-Games-Style Match List */}
            <section
              data-testid="history-match-list"
              className="flex-1 min-h-0 rounded-xl border border-zinc-800 bg-zinc-900 p-3 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2 shrink-0">
                <span className="text-xs font-bold text-zinc-200">
                  {selectedDateKey
                    ? `รายการวันที่ ${selectedDateKey}`
                    : 'รายการแข่งขันทั้งหมดในเดือนนี้'}
                </span>
                <span className="text-[11px] font-mono text-zinc-500">
                  {displayedMatches.length} เกม
                </span>
              </div>

              <div className="flex-1 overflow-y-auto pr-0.5 flex flex-col gap-2 min-h-[220px]">
                {displayedMatches.length === 0 ? (
                  <div className="py-12 text-center text-zinc-500 space-y-2">
                    <Award className="w-7 h-7 mx-auto text-zinc-600" />
                    <p className="text-xs font-medium">
                      {selectedDateKey
                        ? 'ไม่มีประวัติการแข่งในวันที่เลือก'
                        : 'ยังไม่มีประวัติการแข่งในเดือนนี้'}
                    </p>
                  </div>
                ) : (
                  displayedMatches.map((match) => {
                    const isWin = match.winner === 'Player';
                    const isDraw = match.winner === 'Draw';
                    const blackLabel =
                      match.playerColor === 'B' ? 'คุณ' : `AI (${match.botRank})`;
                    const whiteLabel =
                      match.playerColor === 'W' ? 'คุณ' : `AI (${match.botRank})`;
                    const dateText = toLocalDateKey(match.date);

                    return (
                      <div
                        key={match.id}
                        data-testid={`history-match-item-${match.id}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => setReviewMatch(match)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setReviewMatch(match);
                          }
                        }}
                        className="w-full text-left rounded-lg p-2.5 border bg-zinc-950/60 border-zinc-800/80 hover:border-amber-500/50 hover:bg-zinc-950 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 text-xs font-semibold text-zinc-100">
                            <span className="inline-flex items-center gap-1 min-w-0 truncate">
                              <span className="w-2.5 h-2.5 rounded-full bg-zinc-950 border border-zinc-400 shrink-0" />
                              <span className="truncate">{blackLabel}</span>
                            </span>
                            <span className="text-zinc-500 font-normal shrink-0">vs</span>
                            <span className="inline-flex items-center gap-1 min-w-0 truncate">
                              <span className="w-2.5 h-2.5 rounded-full bg-zinc-100 border border-zinc-400 shrink-0" />
                              <span className="truncate">{whiteLabel}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold ${
                                isWin
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : isDraw
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                  : 'bg-red-500/15 border-red-500/40 text-red-300'
                              }`}
                            >
                              {isWin ? 'ชนะ' : isDraw ? 'เสมอ' : 'แพ้'}
                            </span>

                            <button
                              type="button"
                              aria-label="ดาวน์โหลด SGF"
                              title="ดาวน์โหลด SGF"
                              onClick={(e) => {
                                e.stopPropagation();
                                downloadMatchSgf(match);
                              }}
                              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                          <div className="flex items-center gap-1.5 min-w-0 truncate">
                            <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                              {dateText}
                            </span>
                            <span className="text-zinc-600 shrink-0">·</span>
                            <span className="truncate text-zinc-300 font-medium">
                              {match.result}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-amber-300">
                              {match.accuracyScore}%
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-400">
                              {match.totalMoves} ตา
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
