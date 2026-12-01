'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { CoachAdviceResponse } from '../coach/gemini-coach';
import { Rank } from '../engine/difficulty';
import { EngineAnalysisResult } from '../engine/types';
import {
  createReplaySnapshot,
  getDisplayState,
  reconstructReplaySnapshots,
} from '../go/replay';
import { createInitialGameState } from '../go/rules';
import { BoardSize, GameState, ReplaySnapshot } from '../go/types';
import { BranchNavigationOverride, useReplayNavigation } from './useReplayNavigation';
import { useTimelineBranches } from './useTimelineBranches';

export interface UseBoardTimelineOptions {
  initialBoardSize?: BoardSize;
  initialState?: GameState;
  initialBaseState?: GameState;
  initialReviewStep?: number | null;
  soundEnabled?: boolean;
  zenMode?: boolean;
  selectedRank?: Rank;
  analysis?: EngineAnalysisResult | null;
  setAnalysis?: React.Dispatch<React.SetStateAction<EngineAnalysisResult | null>>;
  coachAdvice?: CoachAdviceResponse | null;
  setCoachAdvice?: React.Dispatch<React.SetStateAction<CoachAdviceResponse | null>>;
  winrateHistory?: number[];
  scoreLeadHistory?: number[];
  requestAnalysis?: (state: GameState, rank: Rank) => Promise<EngineAnalysisResult | null>;
  requestCoachAdvice?: (
    state: GameState,
    analysisResult: EngineAnalysisResult | null
  ) => Promise<void>;
  cancelInflightRequests?: () => void;
  analysisSeqRef?: React.MutableRefObject<number>;
}

const NOOP_SET_ANALYSIS: React.Dispatch<React.SetStateAction<EngineAnalysisResult | null>> = () => {};
const NOOP_SET_COACH: React.Dispatch<React.SetStateAction<CoachAdviceResponse | null>> = () => {};
const NOOP_ANALYSIS = async (): Promise<EngineAnalysisResult | null> => null;
const NOOP_COACH = async (): Promise<void> => {};
const NOOP_CANCEL = (): void => {};

/**
 * Reusable board state, replay snapshot, and multi-level timeline branching hook.
 * Decoupled from bot turns and localStorage match persistence so Pro Games,
 * Tsumego, Positional Drills, and vs-AI mode can share one timeline core.
 */
export function useBoardTimeline(options: UseBoardTimelineOptions = {}) {
  const {
    initialBoardSize = 19,
    initialState,
    initialBaseState,
    initialReviewStep = null,
    soundEnabled = true,
    zenMode = false,
    selectedRank = '1D',
    analysis = null,
    setAnalysis = NOOP_SET_ANALYSIS,
    coachAdvice = null,
    setCoachAdvice = NOOP_SET_COACH,
    winrateHistory = [50],
    scoreLeadHistory = [0],
    requestAnalysis = NOOP_ANALYSIS,
    requestCoachAdvice = NOOP_COACH,
    cancelInflightRequests = NOOP_CANCEL,
    analysisSeqRef: externalAnalysisSeqRef,
  } = options;

  const internalSeqRef = useRef<number>(0);
  const analysisSeqRef = externalAnalysisSeqRef ?? internalSeqRef;

  const [gameState, setGameState] = useState<GameState>(
    () => initialState ?? createInitialGameState(initialBoardSize)
  );
  const [historySnapshots, setHistorySnapshots] = useState<ReplaySnapshot[]>(() => {
    const start = initialState ?? createInitialGameState(initialBoardSize);
    if (initialBaseState && start.history.length > 0) {
      return reconstructReplaySnapshots(initialBaseState, start.history);
    }
    return [createReplaySnapshot(start)];
  });

  const branchOverrideRef = useRef<BranchNavigationOverride | null>(null);

  const {
    reviewStep,
    setReviewStep,
    isReviewing,
    handleStepPrev: navStepPrev,
    handleStepNext: navStepNext,
    handleStepFirst: navStepFirst,
    handleStepLast: navStepLast,
    handleReturnToLive: navReturnToLive,
    handleSelectStep: navSelectStep,
  } = useReplayNavigation({
    totalMoves: gameState.history.length,
    initialReviewStep,
    soundEnabled,
    branchOverrideRef,
  });

  const {
    branches,
    activeBranchId,
    activeBranch,
    isBranchActive,
    branchStep,
    isBranchAiReplying,
    activeBranchDisplayState,
    activeBranchWinrateHistory,
    activeBranchScoreLeadHistory,
    playInReviewOrBranch,
    handleSelectTreeNode,
    handleReturnToMain,
    handleBranchStepPrev,
    handleBranchStepNext,
    handleBranchStepFirst,
    handleBranchStepLast,
    handleBotReplyInBranch,
    handleClearBranches,
    resetBranches,
  } = useTimelineBranches({
    mainGameState: gameState,
    mainSnapshots: historySnapshots,
    mainWinrateHistory: winrateHistory,
    mainScoreLeadHistory: scoreLeadHistory,
    reviewStep,
    setReviewStep,
    selectedRank,
    soundEnabled,
    zenMode,
    analysis,
    setAnalysis,
    coachAdvice,
    setCoachAdvice,
    requestAnalysis,
    requestCoachAdvice,
    cancelInflightRequests,
    analysisSeqRef,
  });

  branchOverrideRef.current = {
    isBranchActive,
    prev: handleBranchStepPrev,
    next: handleBranchStepNext,
    first: handleBranchStepFirst,
    last: handleBranchStepLast,
  };

  const displayGameState = useMemo(
    () =>
      isBranchActive && activeBranchDisplayState
        ? activeBranchDisplayState
        : getDisplayState(gameState, historySnapshots, reviewStep),
    [isBranchActive, activeBranchDisplayState, gameState, historySnapshots, reviewStep]
  );

  const appendMainMove = useCallback((nextState: GameState) => {
    setGameState(nextState);
    setHistorySnapshots(prev => [...prev, createReplaySnapshot(nextState)]);
  }, []);

  const resetTimeline = useCallback(
    (nextInitialState: GameState) => {
      resetBranches();
      setGameState(nextInitialState);
      setHistorySnapshots([createReplaySnapshot(nextInitialState)]);
      setReviewStep(null);
    },
    [resetBranches, setReviewStep]
  );

  /**
   * Loads a complete scenario (e.g., Pro Kifu, Tsumego setup, Positional drill)
   * with full snapshot reconstruction and optional initial review step.
   */
  const loadScenario = useCallback(
    (params: {
      initialState: GameState;
      finalState?: GameState;
      reviewStep?: number | null;
    }) => {
      const { initialState: base, finalState, reviewStep: targetStep = null } = params;
      resetBranches();
      const target = finalState ?? base;
      const snapshots =
        target.history.length > 0
          ? reconstructReplaySnapshots(base, target.history)
          : [createReplaySnapshot(base)];

      setGameState(target);
      setHistorySnapshots(snapshots);
      setReviewStep(targetStep);
    },
    [resetBranches, setReviewStep]
  );

  const handleStepPrev = isBranchActive ? handleBranchStepPrev : navStepPrev;
  const handleStepNext = isBranchActive ? handleBranchStepNext : navStepNext;
  const handleStepFirst = isBranchActive ? handleBranchStepFirst : navStepFirst;
  const handleStepLast = isBranchActive ? handleBranchStepLast : navStepLast;
  const handleReturnToLive = isBranchActive ? handleReturnToMain : navReturnToLive;
  const handleSelectStep = useCallback(
    (step: number) => {
      if (isBranchActive && activeBranch) {
        if (step <= activeBranch.forkMoveNumber) {
          handleSelectTreeNode(activeBranch.parentId, step);
        } else {
          handleSelectTreeNode(activeBranchId, step - activeBranch.forkMoveNumber);
        }
        return;
      }
      navSelectStep(step);
    },
    [isBranchActive, activeBranch, activeBranchId, handleSelectTreeNode, navSelectStep]
  );

  return {
    gameState,
    setGameState,
    historySnapshots,
    setHistorySnapshots,
    displayGameState,
    reviewStep,
    setReviewStep,
    isReviewing,
    branches,
    activeBranchId,
    activeBranch,
    isBranchActive,
    branchStep,
    isBranchAiReplying,
    activeBranchWinrateHistory,
    activeBranchScoreLeadHistory,
    playInReviewOrBranch,
    handleSelectTreeNode,
    handleReturnToMain,
    handleBotReplyInBranch,
    handleClearBranches,
    resetBranches,
    appendMainMove,
    resetTimeline,
    loadScenario,
    handleStepPrev,
    handleStepNext,
    handleStepFirst,
    handleStepLast,
    handleReturnToLive,
    handleSelectStep,
  };
}
