import React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MatchHistoryModal } from '../../components/go/MatchHistoryModal';
import { HistoryCalendar } from '../../components/history/HistoryCalendar';
import { HistoryWorkspace } from '../../components/history/HistoryWorkspace';
import { MatchReviewView } from '../../components/history/MatchReviewView';
import { buildMonthlyStats } from '../../lib/storage/match-calendar';
import { MatchRecord } from '../../lib/storage/match-history';

function makeSampleMatch(overrides: Partial<MatchRecord> = {}): MatchRecord {
  return {
    id: 'm_1',
    date: new Date(2026, 11, 2, 10, 0, 0).toISOString(),
    boardSize: 19,
    playerColor: 'B',
    botRank: '8k',
    result: 'บอทยอมแพ้ (แต้มตามหลัง 44.9 แต้ม)',
    winner: 'Player',
    totalMoves: 4,
    accuracyScore: 95.5,
    sgf: '(;GM[1]FF[4]SZ[19];B[pd];W[dp];B[pp];W[dd])',
    winrateHistory: [50, 52, 55, 60],
    scoreLeadHistory: [0, 0.5, 1.2, 2.0],
    ...overrides,
  };
}

describe('Match History Calendar & Review UI (HIST-UI-01)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders HistoryWorkspace with Back link to /, calendar, summary card, and match list', () => {
    const html = renderToString(React.createElement(HistoryWorkspace));

    expect(html).toContain('data-testid="history-page"');
    expect(html).toContain('data-testid="history-back-btn"');
    expect(html).toContain('href="/"');
    expect(html).toContain('data-testid="history-calendar"');
    expect(html).toContain('data-testid="history-month-prev"');
    expect(html).toContain('data-testid="history-month-next"');
    expect(html).toContain('data-testid="history-summary-card"');
    expect(html).toContain('data-testid="history-match-list"');
    expect(html).toContain('/ 100 เกม');
  });

  it('renders color-coded HistoryCalendar cells for all-win and all-loss days', () => {
    const matches = [
      makeSampleMatch({ id: 'w1', date: new Date(2026, 11, 2, 10, 0).toISOString(), winner: 'Player' }),
      makeSampleMatch({ id: 'l1', date: new Date(2026, 11, 3, 10, 0).toISOString(), winner: 'AI' }),
    ];
    const stats = buildMonthlyStats(matches, 2026, 11);

    const html = renderToString(
      React.createElement(HistoryCalendar, {
        year: 2026,
        monthIndex: 11,
        byDate: stats.byDate,
        selectedDateKey: null,
        onPrevMonth: () => {},
        onNextMonth: () => {},
        onSelectDate: () => {},
      })
    );

    expect(html).toContain('data-testid="history-day-2026-12-02"');
    expect(html).toContain('data-testid="history-day-2026-12-03"');
    expect(html).toContain('bg-emerald-900/75');
    expect(html).toContain('bg-red-900/70');
  });

  it('renders MatchReviewView with GoBoard, SGF download, Back button, and zero auto /api/analyze calls', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const html = renderToString(
      React.createElement(MatchReviewView, {
        match: makeSampleMatch(),
        onBackToCalendar: () => {},
      })
    );

    expect(html).toContain('data-testid="history-review-view"');
    expect(html).toContain('data-testid="history-review-back-btn"');
    expect(html).toContain('data-testid="history-review-download-btn"');
    expect(html).toContain('data-testid="history-review-board"');
    expect(html).toContain('data-testid="go-board-wrapper"');
    expect(html).toContain('data-testid="timeline-tree-panel"');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders Calendar link button inside MatchHistoryModal', () => {
    const html = renderToString(
      React.createElement(MatchHistoryModal, {
        isOpen: true,
        onClose: () => {},
      })
    );

    expect(html).toContain('data-testid="btn-open-history-calendar"');
    expect(html).toContain('href="/history"');
  });
});
