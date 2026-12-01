import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { loadSgfScenario } from '../../lib/go/setup';
import { BLACK, WHITE } from '../../lib/go/types';
import { useBoardTimeline } from '../../lib/hooks/useBoardTimeline';

describe('useBoardTimeline Hook (HOOK-TIMELINE-01)', () => {
  it('initializes cleanly from a loaded SGF scenario with initialStones and reviewStep', () => {
    const sgf = `(;GM[1]FF[4]SZ[9]PL[W]AB[ba][ca]AW[ab];W[bb];B[cc])`;
    const scenario = loadSgfScenario(sgf);
    if (!scenario.success || !scenario.initialState || !scenario.finalState) {
      throw new Error('Expected scenario to load');
    }

    let captured: ReturnType<typeof useBoardTimeline> | null = null;
    function TestHarness() {
      captured = useBoardTimeline({
        initialBoardSize: 9,
        initialState: scenario.finalState,
        soundEnabled: false,
      });
      return React.createElement('div', null, 'harness');
    }

    renderToString(React.createElement(TestHarness));
    expect(captured).not.toBeNull();
    expect(captured!.gameState.history).toHaveLength(2);
    expect(captured!.gameState.initialStones).toHaveLength(3);
    expect(captured!.gameState.initialTurn).toBe(WHITE);
    expect(captured!.displayGameState.board[1][1]).toBe(WHITE); // bb
    expect(captured!.displayGameState.board[2][2]).toBe(BLACK); // cc
    expect(captured!.isBranchActive).toBe(false);
    expect(captured!.branches).toEqual([]);
  });

  it('exposes loadScenario and resetTimeline without requiring bot or storage dependencies', () => {
    let captured: ReturnType<typeof useBoardTimeline> | null = null;
    function TestHarness() {
      captured = useBoardTimeline({ initialBoardSize: 13, soundEnabled: false });
      return React.createElement('div', null, 'harness');
    }

    renderToString(React.createElement(TestHarness));
    expect(captured).not.toBeNull();
    expect(captured!.gameState.boardSize).toBe(13);
    expect(typeof captured!.loadScenario).toBe('function');
    expect(typeof captured!.resetTimeline).toBe('function');
    expect(typeof captured!.appendMainMove).toBe('function');
  });

  it('reconstructs full 0..N snapshots on mount when initialBaseState and initialReviewStep are provided', () => {
    const sgf = `(;GM[1]FF[4]SZ[19];B[pd];W[dp];B[cd])`;
    const scenario = loadSgfScenario(sgf);
    if (!scenario.success || !scenario.initialState || !scenario.finalState) {
      throw new Error('Expected scenario to load');
    }

    let captured: ReturnType<typeof useBoardTimeline> | null = null;
    function TestHarness() {
      captured = useBoardTimeline({
        initialBoardSize: 19,
        initialBaseState: scenario.initialState,
        initialState: scenario.finalState,
        initialReviewStep: 0,
        soundEnabled: false,
      });
      return React.createElement('div', null, 'harness');
    }

    renderToString(React.createElement(TestHarness));
    expect(captured).not.toBeNull();
    expect(captured!.reviewStep).toBe(0);
    expect(captured!.historySnapshots).toHaveLength(4);
    expect(captured!.displayGameState.history).toHaveLength(0);
  });
});
