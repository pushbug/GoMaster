'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CoachAdviceResponse } from '../coach/gemini-coach';
import { Rank, selectBotMove } from '../engine/difficulty';
import { EngineAnalysisResult } from '../engine/types';
import { arePointsEqual } from '../go/board';
import { stoneSoundEngine } from '../go/sound';
import {
  forkBranch,
  getBranchDisplayState,
  MAIN_TIMELINE_ID,
  playMoveInBranch,
  resolveMainForkPoint,
  TimelineBranch,
  updateBranchEvaluation,
} from '../go/timeline';
import { GameState, Point, ReplaySnapshot } from '../go/types';

export interface MainEvaluationSnapshot {
  analysis: EngineAnalysisResult | null;
  coachAdvice: CoachAdviceResponse | null;
}

export interface UseTimelineBranchesOptions {
  mainGameState: GameState;
  mainSnapshots: ReplaySnapshot[];
  mainWinrateHistory: number[];
  mainScoreLeadHistory: number[];
  reviewStep: number | null;
  setReviewStep: React.Dispatch<React.SetStateAction<number | null>>;
  selectedRank: Rank;
  soundEnabled?: boolean;
  zenMode?: boolean;
  analysis: EngineAnalysisResult | null;
  setAnalysis: React.Dispatch<React.SetStateAction<EngineAnalysisResult | null>>;
  coachAdvice: CoachAdviceResponse | null;
  setCoachAdvice: React.Dispatch<React.SetStateAction<CoachAdviceResponse | null>>;
  requestAnalysis: (state: GameState, rank: Rank) => Promise<EngineAnalysisResult | null>;
  requestCoachAdvice: (state: GameState, analysisResult: EngineAnalysisResult | null) => Promise<void>;
  cancelInflightRequests: () => void;
  analysisSeqRef: React.MutableRefObject<number>;
}

export interface UseTimelineBranchesReturn {
  branches: TimelineBranch[];
  activeBranchId: string;
  activeBranch: TimelineBranch | null;
  isBranchActive: boolean;
  branchStep: number;
  isBranchAiReplying: boolean;
  activeBranchDisplayState: GameState | null;
  activeBranchWinrateHistory: number[];
  activeBranchScoreLeadHistory: number[];
  playInReviewOrBranch: (point: Point | 'PASS') => Promise<boolean>;
  handleSelectTreeNode: (branchId: string, step: number) => void;
  handleReturnToMain: () => void;
  handleBranchStepPrev: () => void;
  handleBranchStepNext: () => void;
  handleBranchStepFirst: () => void;
  handleBranchStepLast: () => void;
  handleBotReplyInBranch: () => Promise<boolean>;
  handleClearBranches: () => void;
  resetBranches: () => void;
}

export function getCacheKey(branchId: string, step: number): string {
  return `${branchId}:${step}`;
}

/**
 * Pure helper to select an AI reply move from a KataGo evaluation result.
 * Falls back to PASS if no valid candidate point exists.
 */
export function pickAiReplyMove(
  state: GameState,
  evalResult: EngineAnalysisResult | null,
  rank: Rank
): Point | 'PASS' {
  if (!evalResult || evalResult.suggestedMoves.length === 0) {
    return 'PASS';
  }
  const chosen = selectBotMove(evalResult.suggestedMoves, rank, state);
  const candidates = [
    chosen,
    ...evalResult.suggestedMoves.filter(m => m !== chosen),
  ];
  for (const cand of candidates) {
    if (cand?.point) {
      return cand.point;
    }
  }
  return 'PASS';
}

/**
 * Manages post-game and review-mode variation branches, sub-branching,
 * Main timeline analysis preservation, KataGo branch caching, and on-demand AI reply.
 */
export function useTimelineBranches(
  options: UseTimelineBranchesOptions
): UseTimelineBranchesReturn {
  const {
    mainGameState,
    mainSnapshots,
    mainWinrateHistory,
    mainScoreLeadHistory,
    reviewStep,
    setReviewStep,
    selectedRank,
    soundEnabled = true,
    zenMode = false,
    analysis,
    setAnalysis,
    coachAdvice,
    setCoachAdvice,
    requestAnalysis,
    requestCoachAdvice,
    cancelInflightRequests,
    analysisSeqRef,
  } = options;

  const [branches, setBranches] = useState<TimelineBranch[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>(MAIN_TIMELINE_ID);
  const [branchStep, setBranchStep] = useState<number>(0);
  const [isBranchAiReplying, setIsBranchAiReplying] = useState<boolean>(false);

  // Refs prevent stale closures across rapid clicks and async KataGo responses
  const branchesRef = useRef<TimelineBranch[]>(branches);
  const activeBranchIdRef = useRef<string>(activeBranchId);
  const branchStepRef = useRef<number>(branchStep);
  const mainAnalysisSnapshotRef = useRef<MainEvaluationSnapshot | null>(null);
  const branchAnalysisCacheRef = useRef<Map<string, EngineAnalysisResult>>(new Map());
  const isMountedRef = useRef<boolean>(true);

  branchesRef.current = branches;
  activeBranchIdRef.current = activeBranchId;
  branchStepRef.current = branchStep;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const activeBranch = useMemo(
    () => branches.find(b => b.id === activeBranchId) ?? null,
    [branches, activeBranchId]
  );

  const isBranchActive = activeBranchId !== MAIN_TIMELINE_ID && activeBranch !== null;

  const activeBranchDisplayState = useMemo(() => {
    if (!isBranchActive || !activeBranch) return null;
    return getBranchDisplayState(activeBranch, branchStep);
  }, [isBranchActive, activeBranch, branchStep]);

  const activeBranchWinrateHistory = useMemo(() => {
    if (!isBranchActive || !activeBranch) return mainWinrateHistory;
    return activeBranch.winrateHistory;
  }, [isBranchActive, activeBranch, mainWinrateHistory]);

  const activeBranchScoreLeadHistory = useMemo(() => {
    if (!isBranchActive || !activeBranch) return mainScoreLeadHistory;
    return activeBranch.scoreLeadHistory;
  }, [isBranchActive, activeBranch, mainScoreLeadHistory]);

  const snapshotMainEvaluationIfNeeded = useCallback(() => {
    if (
      activeBranchIdRef.current === MAIN_TIMELINE_ID &&
      mainAnalysisSnapshotRef.current === null
    ) {
      mainAnalysisSnapshotRef.current = {
        analysis,
        coachAdvice,
      };
    }
  }, [analysis, coachAdvice]);

  const restoreMainEvaluationIfSaved = useCallback(() => {
    const saved = mainAnalysisSnapshotRef.current;
    if (saved) {
      setAnalysis(saved.analysis);
      setCoachAdvice(saved.coachAdvice);
      mainAnalysisSnapshotRef.current = null;
    }
  }, [setAnalysis, setCoachAdvice]);

  const analyzeBranchNode = useCallback(
    async (branchId: string, step: number, state: GameState): Promise<EngineAnalysisResult | null> => {
      const cacheKey = getCacheKey(branchId, step);
      const cached = branchAnalysisCacheRef.current.get(cacheKey);
      if (cached) {
        setAnalysis(cached);
        return cached;
      }

      const seq = ++analysisSeqRef.current;
      const evalResult = await requestAnalysis(state, selectedRank);
      if (!isMountedRef.current || seq !== analysisSeqRef.current || !evalResult) {
        return null;
      }

      branchAnalysisCacheRef.current.set(cacheKey, evalResult);
      setAnalysis(evalResult);

      if (branchId !== MAIN_TIMELINE_ID) {
        const nextBranches = updateBranchEvaluation(
          branchesRef.current,
          branchId,
          step,
          evalResult.winrate,
          evalResult.scoreLead
        );
        branchesRef.current = nextBranches;
        setBranches(nextBranches);
      }

      if (!zenMode) {
        requestCoachAdvice(state, evalResult);
      }
      return evalResult;
    },
    [analysisSeqRef, requestAnalysis, selectedRank, setAnalysis, zenMode, requestCoachAdvice]
  );

  const playInReviewOrBranch = useCallback(
    async (point: Point | 'PASS'): Promise<boolean> => {
      if (activeBranchIdRef.current === MAIN_TIMELINE_ID) {
        // If stepping through Main history and user clicks the exact next move in Main, advance instead of duplicating
        if (
          reviewStep !== null &&
          reviewStep < mainGameState.history.length &&
          point !== 'PASS'
        ) {
          const existingNext = mainGameState.history[reviewStep];
          if (existingNext?.point && arePointsEqual(existingNext.point, point)) {
            const nextStep = reviewStep + 1;
            setReviewStep(nextStep >= mainGameState.history.length ? null : nextStep);
            if (soundEnabled) stoneSoundEngine.playStoneClick();
            return true;
          }
        }

        snapshotMainEvaluationIfNeeded();
        const { forkStep, forkGameState } = resolveMainForkPoint(
          mainGameState,
          mainSnapshots,
          reviewStep
        );

        const forkWinrate = mainWinrateHistory[forkStep] ?? analysis?.winrate ?? 50;
        const forkScoreLead = mainScoreLeadHistory[forkStep] ?? analysis?.scoreLead ?? 0;

        const outcome = forkBranch({
          branches: branchesRef.current,
          parentId: MAIN_TIMELINE_ID,
          parentStateAtFork: forkGameState,
          forkMoveNumber: forkStep,
          forkWinrate,
          forkScoreLead,
          firstMove: point,
        });

        if (!outcome.success) {
          return false;
        }

        branchesRef.current = outcome.branches;
        activeBranchIdRef.current = outcome.activeBranchId;
        branchStepRef.current = outcome.step;
        setBranches(outcome.branches);
        setActiveBranchId(outcome.activeBranchId);
        setBranchStep(outcome.step);
        setReviewStep(null);

        if (soundEnabled) stoneSoundEngine.playStoneClick();
        void analyzeBranchNode(outcome.activeBranchId, outcome.step, outcome.nextState);
        return true;
      }

      // Already inside an exploration branch
      const outcome = playMoveInBranch({
        branches: branchesRef.current,
        activeBranchId: activeBranchIdRef.current,
        currentStep: branchStepRef.current,
        point,
      });

      if (!outcome.success) {
        return false;
      }

      branchesRef.current = outcome.branches;
      activeBranchIdRef.current = outcome.activeBranchId;
      branchStepRef.current = outcome.step;
      setBranches(outcome.branches);
      setActiveBranchId(outcome.activeBranchId);
      setBranchStep(outcome.step);

      if (soundEnabled) stoneSoundEngine.playStoneClick();
      void analyzeBranchNode(outcome.activeBranchId, outcome.step, outcome.nextState);
      return true;
    },
    [
      reviewStep,
      mainGameState,
      mainSnapshots,
      mainWinrateHistory,
      mainScoreLeadHistory,
      analysis,
      setReviewStep,
      soundEnabled,
      snapshotMainEvaluationIfNeeded,
      analyzeBranchNode,
    ]
  );

  const handleSelectTreeNode = useCallback(
    (branchId: string, step: number) => {
      cancelInflightRequests();

      if (branchId === MAIN_TIMELINE_ID) {
        const totalMain = mainGameState.history.length;
        const targetStep = step >= totalMain ? null : Math.max(0, step);

        activeBranchIdRef.current = MAIN_TIMELINE_ID;
        branchStepRef.current = 0;
        setActiveBranchId(MAIN_TIMELINE_ID);
        setBranchStep(0);
        setReviewStep(targetStep);

        if (soundEnabled) stoneSoundEngine.playStoneClick();

        if (targetStep === null) {
          restoreMainEvaluationIfSaved();
        } else {
          snapshotMainEvaluationIfNeeded();
          const cached = branchAnalysisCacheRef.current.get(getCacheKey(MAIN_TIMELINE_ID, targetStep));
          if (cached) {
            setAnalysis(cached);
          }
        }
        return;
      }

      const targetBranch = branchesRef.current.find(b => b.id === branchId);
      if (!targetBranch) return;

      snapshotMainEvaluationIfNeeded();
      const clampedStep = Math.max(0, Math.min(step, targetBranch.moves.length));
      activeBranchIdRef.current = branchId;
      branchStepRef.current = clampedStep;
      setActiveBranchId(branchId);
      setBranchStep(clampedStep);
      setReviewStep(null);

      if (soundEnabled) stoneSoundEngine.playStoneClick();

      const cached = branchAnalysisCacheRef.current.get(getCacheKey(branchId, clampedStep));
      if (cached) {
        setAnalysis(cached);
      } else if (clampedStep > 0) {
        void analyzeBranchNode(
          branchId,
          clampedStep,
          getBranchDisplayState(targetBranch, clampedStep)
        );
      }
    },
    [
      cancelInflightRequests,
      mainGameState.history.length,
      setReviewStep,
      soundEnabled,
      restoreMainEvaluationIfSaved,
      snapshotMainEvaluationIfNeeded,
      setAnalysis,
      analyzeBranchNode,
    ]
  );

  const handleReturnToMain = useCallback(() => {
    handleSelectTreeNode(MAIN_TIMELINE_ID, mainGameState.history.length);
  }, [handleSelectTreeNode, mainGameState.history.length]);

  const stepActiveBranch = useCallback(
    (targetStep: number) => {
      const branch = branchesRef.current.find(b => b.id === activeBranchIdRef.current);
      if (!branch) return;

      const clamped = Math.max(0, Math.min(targetStep, branch.moves.length));
      if (clamped === branchStepRef.current) return;

      branchStepRef.current = clamped;
      setBranchStep(clamped);
      if (soundEnabled) stoneSoundEngine.playStoneClick();

      const cached = branchAnalysisCacheRef.current.get(getCacheKey(branch.id, clamped));
      if (cached) {
        setAnalysis(cached);
      }
    },
    [soundEnabled, setAnalysis]
  );

  const handleBranchStepPrev = useCallback(() => {
    stepActiveBranch(branchStepRef.current - 1);
  }, [stepActiveBranch]);

  const handleBranchStepNext = useCallback(() => {
    stepActiveBranch(branchStepRef.current + 1);
  }, [stepActiveBranch]);

  const handleBranchStepFirst = useCallback(() => {
    stepActiveBranch(0);
  }, [stepActiveBranch]);

  const handleBranchStepLast = useCallback(() => {
    const branch = branchesRef.current.find(b => b.id === activeBranchIdRef.current);
    if (!branch) return;
    stepActiveBranch(branch.moves.length);
  }, [stepActiveBranch]);

  const handleBotReplyInBranch = useCallback(async (): Promise<boolean> => {
    if (isBranchAiReplying) return false;

    let currentState: GameState;
    const cacheId = activeBranchIdRef.current;
    let cacheStep = branchStepRef.current;

    if (activeBranchIdRef.current === MAIN_TIMELINE_ID) {
      const { forkStep, forkGameState } = resolveMainForkPoint(
        mainGameState,
        mainSnapshots,
        reviewStep
      );
      currentState = forkGameState;
      cacheStep = forkStep;
    } else {
      const branch = branchesRef.current.find(b => b.id === activeBranchIdRef.current);
      if (!branch) return false;
      currentState = getBranchDisplayState(branch, branchStepRef.current);
    }

    setIsBranchAiReplying(true);
    try {
      const cacheKey = getCacheKey(cacheId, cacheStep);
      let evalResult = branchAnalysisCacheRef.current.get(cacheKey) ?? null;
      if (!evalResult) {
        evalResult = await requestAnalysis(currentState, selectedRank);
        if (!isMountedRef.current) return false;
        if (evalResult) {
          branchAnalysisCacheRef.current.set(cacheKey, evalResult);
        }
      }

      const moveTarget = pickAiReplyMove(currentState, evalResult, selectedRank);
      return await playInReviewOrBranch(moveTarget);
    } finally {
      if (isMountedRef.current) {
        setIsBranchAiReplying(false);
      }
    }
  }, [
    isBranchAiReplying,
    mainGameState,
    mainSnapshots,
    reviewStep,
    requestAnalysis,
    selectedRank,
    playInReviewOrBranch,
  ]);

  const handleClearBranches = useCallback(() => {
    cancelInflightRequests();
    branchesRef.current = [];
    activeBranchIdRef.current = MAIN_TIMELINE_ID;
    branchStepRef.current = 0;
    branchAnalysisCacheRef.current.clear();
    setBranches([]);
    setActiveBranchId(MAIN_TIMELINE_ID);
    setBranchStep(0);
    setIsBranchAiReplying(false);
    restoreMainEvaluationIfSaved();
  }, [cancelInflightRequests, restoreMainEvaluationIfSaved]);

  const resetBranches = useCallback(() => {
    mainAnalysisSnapshotRef.current = null;
    branchAnalysisCacheRef.current.clear();
    branchesRef.current = [];
    activeBranchIdRef.current = MAIN_TIMELINE_ID;
    branchStepRef.current = 0;
    setBranches([]);
    setActiveBranchId(MAIN_TIMELINE_ID);
    setBranchStep(0);
    setIsBranchAiReplying(false);
  }, []);

  return {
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
  };
}
