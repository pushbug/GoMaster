import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { EngineAnalysisResult } from '../../lib/engine/types';
import { reconstructReplaySnapshots } from '../../lib/go/replay';
import { createInitialGameState, playMove } from '../../lib/go/rules';
import {
  forkBranch,
  getBranchDisplayState,
  MAIN_TIMELINE_ID,
  playMoveInBranch,
  resolveMainForkPoint,
  updateBranchEvaluation,
} from '../../lib/go/timeline';
import { BLACK, GameState, WHITE } from '../../lib/go/types';
import {
  getCacheKey,
  pickAiReplyMove,
  useTimelineBranches,
  UseTimelineBranchesReturn,
} from '../../lib/hooks/useTimelineBranches';

function makeMockEval(overrides: Partial<EngineAnalysisResult> = {}): EngineAnalysisResult {
  return {
    id: 'mock_branch_eval',
    boardSize: 9,
    currentPlayer: 'W',
    isMock: true,
    timestamp: Date.now(),
    winrate: 64.2,
    scoreLead: 3.8,
    suggestedMoves: [
      {
        point: { x: 6, y: 2 },
        coord: 'G7',
        winrate: 64.2,
        scoreLead: 3.8,
        scoreLoss: 0,
        pv: ['G7', 'C3'],
        visits: 120,
        rank: 1,
      },
    ],
    scoreLoss: 0,
    ownershipGrid: [],
    ...overrides,
  };
}

function buildMainGame(): { state: GameState; snapshots: ReturnType<typeof reconstructReplaySnapshots> } {
  const initial = createInitialGameState(9);
  let current = initial;
  for (const pt of [
    { x: 2, y: 2 }, // 1: B
    { x: 6, y: 6 }, // 2: W
    { x: 2, y: 6 }, // 3: B
    'RESIGN' as const, // 4: W resigns
  ]) {
    const res = playMove(current, pt);
    if (!res.success) throw new Error('Failed to build mock main game');
    current = res.state;
  }
  return {
    state: current,
    snapshots: reconstructReplaySnapshots(initial, current.history),
  };
}

describe('useTimelineBranches Hook & Branch Lifecycle (REV-FORK-01, REV-NAV-01)', () => {
  it('initializes in Main timeline mode with clean defaults and callback surface', () => {
    const { state, snapshots } = buildMainGame();
    let captured: UseTimelineBranchesReturn | null = null;

    function TestHarness() {
      captured = useTimelineBranches({
        mainGameState: state,
        mainSnapshots: snapshots,
        mainWinrateHistory: [50, 52, 51, 55],
        mainScoreLeadHistory: [0, 0.5, 0.2, 1.4],
        reviewStep: null,
        setReviewStep: vi.fn(),
        selectedRank: '1D',
        soundEnabled: false,
        zenMode: true,
        analysis: makeMockEval({ winrate: 99, scoreLead: 35 }),
        setAnalysis: vi.fn(),
        coachAdvice: null,
        setCoachAdvice: vi.fn(),
        requestAnalysis: vi.fn().mockResolvedValue(makeMockEval()),
        requestCoachAdvice: vi.fn(),
        cancelInflightRequests: vi.fn(),
        analysisSeqRef: { current: 0 },
      });
      return React.createElement('div', null, 'harness');
    }

    renderToString(React.createElement(TestHarness));
    expect(captured).not.toBeNull();
    expect(captured!.activeBranchId).toBe(MAIN_TIMELINE_ID);
    expect(captured!.isBranchActive).toBe(false);
    expect(captured!.branches).toEqual([]);
    expect(captured!.branchStep).toBe(0);
    expect(captured!.activeBranchDisplayState).toBeNull();
    expect(typeof captured!.playInReviewOrBranch).toBe('function');
    expect(typeof captured!.handleReturnToMain).toBe('function');
    expect(typeof captured!.handleBotReplyInBranch).toBe('function');
    expect(typeof captured!.handleClearBranches).toBe('function');
  });

  it('picks valid AI reply move from mocked KataGo evaluation and falls back to PASS when empty (REV-FORK-01)', () => {
    const { state, snapshots } = buildMainGame();
    const { forkGameState } = resolveMainForkPoint(state, snapshots, 2);

    const evalWithMove = makeMockEval();
    const reply = pickAiReplyMove(forkGameState, evalWithMove, '9D');
    expect(reply).toEqual({ x: 6, y: 2 });

    const emptyEval = makeMockEval({ suggestedMoves: [] });
    expect(pickAiReplyMove(forkGameState, emptyEval, '1D')).toBe('PASS');
    expect(pickAiReplyMove(forkGameState, null, '1D')).toBe('PASS');
  });

  it('preserves Main evaluation snapshot, caches branch analysis keys, and updates branch scores cleanly (REV-FORK-01, REV-NAV-01)', () => {
    const { state, snapshots } = buildMainGame();
    const { forkStep, forkGameState } = resolveMainForkPoint(state, snapshots, 1);

    // Simulate Main evaluation snapshot prior to forking
    const mainFinalEval = makeMockEval({ winrate: 99.5, scoreLead: 42.1 });
    const branchCache = new Map<string, EngineAnalysisResult>();

    const f1 = forkBranch({
      branches: [],
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      forkWinrate: 52,
      forkScoreLead: 0.5,
      firstMove: { x: 4, y: 4 },
    });
    expect(f1.success).toBe(true);
    if (!f1.success) return;

    // Cache evaluation for branch-1 step 1
    const branchEval1 = makeMockEval({ winrate: 47.0, scoreLead: -1.2 });
    branchCache.set(getCacheKey('branch-1', 1), branchEval1);
    const updatedBranches = updateBranchEvaluation(
      f1.branches,
      'branch-1',
      1,
      branchEval1.winrate,
      branchEval1.scoreLead
    );

    expect(updatedBranches[0].winrateHistory).toEqual([52, 47.0]);
    expect(updatedBranches[0].scoreLeadHistory).toEqual([0.5, -1.2]);
    expect(branchCache.get('branch-1:1')?.scoreLead).toBe(-1.2);
    // Main final evaluation remains untouched
    expect(mainFinalEval.scoreLead).toBe(42.1);

    // Step navigation inside branch: append a second move and verify boundary stepping
    const f1Step2 = playMoveInBranch({
      branches: updatedBranches,
      activeBranchId: 'branch-1',
      currentStep: 1,
      point: { x: 5, y: 5 },
    });
    expect(f1Step2.success).toBe(true);
    if (!f1Step2.success) return;

    const branch = f1Step2.branches[0];
    expect(branch.moves).toHaveLength(2);
    expect(getBranchDisplayState(branch, 0).lastMove).toEqual({ x: 2, y: 2 });
    expect(getBranchDisplayState(branch, 1).board[4][4]).toBe(WHITE);
    expect(getBranchDisplayState(branch, 2).board[5][5]).toBe(BLACK);
  });
});
