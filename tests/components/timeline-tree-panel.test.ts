import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { TimelineTreePanel } from '../../components/go/TimelineTreePanel';
import { reconstructReplaySnapshots } from '../../lib/go/replay';
import { createInitialGameState, playMove } from '../../lib/go/rules';
import {
  forkBranch,
  MAIN_TIMELINE_ID,
  resolveMainForkPoint,
} from '../../lib/go/timeline';

describe('TimelineTreePanel Component (UI-TREE-01)', () => {
  it('renders SVG variation tree graph, active node ring, and branch controls', () => {
    const initial = createInitialGameState(9);
    const m1 = playMove(initial, { x: 2, y: 2 }).state;
    const m2 = playMove(m1, { x: 6, y: 6 }).state;
    const snapshots = reconstructReplaySnapshots(initial, m2.history);
    const { forkStep, forkGameState } = resolveMainForkPoint(m2, snapshots, 1);

    const forked = forkBranch({
      branches: [],
      parentId: MAIN_TIMELINE_ID,
      parentStateAtFork: forkGameState,
      forkMoveNumber: forkStep,
      firstMove: { x: 4, y: 4 },
    });
    if (!forked.success) throw new Error('Expected fork to succeed');

    const html = renderToString(
      React.createElement(TimelineTreePanel, {
        mainHistory: m2.history,
        branches: forked.branches,
        activeBranchId: 'branch-1',
        activeStep: 1,
        isReviewing: false,
        isGameOver: false,
        onSelectNode: vi.fn(),
        onReturnToMain: vi.fn(),
        onBotReplyInBranch: vi.fn(),
        onClearBranches: vi.fn(),
      })
    );

    expect(html).toContain('data-testid="timeline-tree-panel"');
    expect(html).toContain('data-testid="timeline-svg-graph"');
    expect(html).toContain('data-testid="active-branch-badge"');
    expect(html).toContain('data-testid="timeline-node-main-0"');
    expect(html).toContain('data-testid="timeline-node-main-1"');
    expect(html).toContain('data-testid="timeline-node-branch-1-1"');
    expect(html).toContain('data-testid="btn-return-main"');
    expect(html).toContain('data-testid="btn-branch-ai-reply"');
    expect(html).toContain('data-testid="btn-clear-branches"');
    expect(html).toContain('ทางแยก #1 (+1)');
    expect(html).toContain('stroke="#f59e0b"');
    expect(html).not.toContain('ย้อนหลังหรือจบเกมแล้วคลิกกระดาน');
  });

  it('renders Main timeline state cleanly without Return/Clear buttons when no branches exist', () => {
    const initial = createInitialGameState(9);
    const m1 = playMove(initial, { x: 2, y: 2 }).state;

    const html = renderToString(
      React.createElement(TimelineTreePanel, {
        mainHistory: m1.history,
        branches: [],
        activeBranchId: MAIN_TIMELINE_ID,
        activeStep: 1,
        isReviewing: false,
        isGameOver: false,
        onSelectNode: vi.fn(),
        onReturnToMain: vi.fn(),
        onBotReplyInBranch: vi.fn(),
        onClearBranches: vi.fn(),
      })
    );

    expect(html).toContain('เส้นหลัก');
    expect(html).not.toContain('data-testid="btn-return-main"');
    expect(html).not.toContain('data-testid="btn-clear-branches"');
  });
});
