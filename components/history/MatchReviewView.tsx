'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Cpu, Download, Loader2, Sparkles, Trophy } from 'lucide-react';
import { GoBoard } from '@/components/go/GoBoard';
import { GoControls } from '@/components/go/GoControls';
import { TimelineTreePanel } from '@/components/go/TimelineTreePanel';
import { EngineAnalysisResult } from '@/lib/engine/types';
import { HeatmapMode } from '@/lib/go/history-analysis';
import { createInitialGameState } from '@/lib/go/rules';
import { loadSgfScenario } from '@/lib/go/setup';
import { MAIN_TIMELINE_ID } from '@/lib/go/timeline';
import { GameState, Point } from '@/lib/go/types';
import { useBoardTimeline } from '@/lib/hooks/useBoardTimeline';
import { downloadMatchSgf } from '@/lib/storage/match-calendar';
import { MatchRecord } from '@/lib/storage/match-history';

interface MatchReviewViewProps {
  match: MatchRecord;
  onBackToCalendar: () => void;
}

export function MatchReviewView({ match, onBackToCalendar }: MatchReviewViewProps) {
  const [showCoordinates, setShowCoordinates] = useState(true);
  const [heatmapMode, setHeatmapMode] = useState<HeatmapMode>('none');
  const [manualAnalysis, setManualAnalysis] = useState<EngineAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const loadedScenario = useMemo(() => loadSgfScenario(match.sgf), [match.sgf]);
  const fallbackBase = useMemo(
    () => createInitialGameState(match.boardSize),
    [match.boardSize]
  );

  const initialBaseState =
    loadedScenario.success && loadedScenario.initialState
      ? loadedScenario.initialState
      : fallbackBase;
  const initialFinalState =
    loadedScenario.success && loadedScenario.finalState
      ? loadedScenario.finalState
      : initialBaseState;

  const buildAnalyzePayload = useCallback(
    (state: GameState, maxVisits: number) => ({
      boardSize: state.boardSize,
      moves: state.history
        .filter((m) => !m.isResign)
        .map((m) => ({
          color: (m.color === 2 ? 'W' : 'B') as 'B' | 'W',
          point: m.point,
        })),
      initialStones: state.initialStones,
      initialPlayer: state.initialTurn === 2 ? 'W' : 'B',
      komi: 6.5,
      maxVisits,
    }),
    []
  );

  const requestBranchAnalysis = useCallback(
    async (state: GameState): Promise<EngineAnalysisResult | null> => {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildAnalyzePayload(state, 200)),
      });
      if (!response.ok) return null;
      const data = await response.json();
      return data.analysis ?? null;
    },
    [buildAnalyzePayload]
  );

  const timeline = useBoardTimeline({
    initialBoardSize: match.boardSize,
    initialBaseState,
    initialState: initialFinalState,
    initialReviewStep: 0,
    soundEnabled: true,
    requestAnalysis: requestBranchAnalysis,
  });

  const handlePlayBoardMove = useCallback(
    (point: Point) => {
      setManualAnalysis(null);
      setAnalyzeError(null);
      timeline.playInReviewOrBranch(point);
    },
    [timeline]
  );

  const handleSelectTreeNode = useCallback(
    (branchId: string, step: number) => {
      setManualAnalysis(null);
      setAnalyzeError(null);
      timeline.handleSelectTreeNode(branchId, step);
    },
    [timeline]
  );

  const handleAnalyzeOnDemand = useCallback(async () => {
    setIsAnalyzing(true);
    setAnalyzeError(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildAnalyzePayload(timeline.displayGameState, 250)),
      });
      if (!response.ok) {
        throw new Error(`Analysis request failed (${response.status})`);
      }
      const data = await response.json();
      if (data.analysis) {
        setManualAnalysis(data.analysis);
      }
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'ไม่สามารถวิเคราะห์กระดานได้');
    } finally {
      setIsAnalyzing(false);
    }
  }, [timeline.displayGameState, buildAnalyzePayload]);

  useEffect(() => {
    if (heatmapMode === 'none' || manualAnalysis) return;

    const controller = new AbortController();
    fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildAnalyzePayload(timeline.displayGameState, 50)),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!controller.signal.aborted && data?.analysis) {
          setManualAnalysis(data.analysis);
        }
      })
      .catch(() => {
        // Ignore abort errors
      });

    return () => controller.abort();
  }, [heatmapMode, manualAnalysis, timeline.displayGameState, buildAnalyzePayload]);

  const currentMainStep =
    timeline.reviewStep === null ? timeline.gameState.history.length : timeline.reviewStep;
  const activeStepForTree = timeline.isBranchActive ? timeline.branchStep : currentMainStep;
  const isWin = match.winner === 'Player';

  return (
    <div
      data-testid="history-review-view"
      className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-zinc-950 text-zinc-100 overflow-x-hidden"
    >
      {/* Review Top Bar */}
      <header className="border-b border-zinc-800 bg-zinc-900 sticky top-0 z-30 px-3 sm:px-4 lg:px-6 py-2.5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            data-testid="history-review-back-btn"
            onClick={onBackToCalendar}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-100 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>กลับปฏิทิน</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-zinc-100 truncate">
              ทบทวนเกม vs AI ({match.botRank}) · {match.boardSize}x{match.boardSize}
            </h1>
            <p className="text-[11px] text-zinc-400 truncate">
              {new Date(match.date).toLocaleString('th-TH')} · {match.result}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowCoordinates((prev) => !prev)}
            className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 transition-colors cursor-pointer"
          >
            {showCoordinates ? 'ซ่อนพิกัด' : 'แสดงพิกัด'}
          </button>
          <button
            type="button"
            data-testid="history-review-download-btn"
            onClick={() => downloadMatchSgf(match)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ดาวน์โหลด SGF</span>
          </button>
        </div>
      </header>

      <main className="relative flex-1 min-h-0 max-w-[1700px] w-full mx-auto p-3 lg:px-6 lg:py-4">
        <div className="lg:h-full grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Match Banner + Interactive GoBoard + Replay Controls */}
          <div className="lg:col-span-8 lg:h-full min-h-0 flex flex-col gap-2.5 min-w-0">
            <div className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 text-xs text-zinc-300">
                <span
                  className={`px-2 py-0.5 rounded font-bold shrink-0 ${
                    isWin
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-red-500/20 text-red-300 border border-red-500/30'
                  }`}
                >
                  {isWin ? 'ชนะ' : match.winner === 'AI' ? 'แพ้' : 'เสมอ'}
                </span>
                <span className="truncate">
                  {match.playerColor === 'B' ? 'คุณ (ดำ)' : `AI ${match.botRank} (ดำ)`} vs{' '}
                  {match.playerColor === 'W' ? 'คุณ (ขาว)' : `AI ${match.botRank} (ขาว)`}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-xs font-mono font-bold text-amber-300 shrink-0">
                ความแม่นยำ {match.accuracyScore}%
              </span>
            </div>

            {!loadedScenario.success && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-300">
                ไม่สามารถอ่าน SGF ของเกมนี้ได้สมบูรณ์ ({loadedScenario.error})
              </div>
            )}

            <div
              data-testid="history-review-board"
              className="w-full flex-1 min-h-[200px] aspect-square flex flex-col min-w-0"
            >
              <GoBoard
                gameState={timeline.displayGameState}
                onPlayMove={handlePlayBoardMove}
                interactive={true}
                showCoordinates={showCoordinates}
                soundEnabled={true}
                ownershipMap={manualAnalysis?.ownershipGrid ?? null}
                heatmapMode={heatmapMode}
                className="w-full flex-1 min-h-[200px] aspect-square"
              />
            </div>

            <GoControls
              gameState={timeline.gameState}
              hideMatchActions={true}
              heatmapMode={heatmapMode}
              onSelectHeatmapMode={setHeatmapMode}
              reviewStep={timeline.reviewStep}
              isReviewing={timeline.isReviewing}
              onStepFirst={() => {
                setManualAnalysis(null);
                timeline.handleStepFirst();
              }}
              onStepPrev={() => {
                setManualAnalysis(null);
                timeline.handleStepPrev();
              }}
              onStepNext={() => {
                setManualAnalysis(null);
                timeline.handleStepNext();
              }}
              onStepLast={() => {
                setManualAnalysis(null);
                timeline.handleStepLast();
              }}
              onReturnToLive={() => {
                setManualAnalysis(null);
                timeline.handleReturnToLive();
              }}
              isBranchActive={timeline.isBranchActive}
              branchStep={timeline.branchStep}
              branchTotalMoves={timeline.activeBranch?.moves.length ?? 0}
              branchForkMoveNumber={timeline.activeBranch?.forkMoveNumber ?? 0}
            />
          </div>

          {/* Right Column: Match Summary + On-Demand KataGo + Variation Tree */}
          <aside className="lg:col-span-4 lg:h-full lg:overflow-y-auto min-h-0 flex flex-col gap-3 min-w-0">
            <section className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                  <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>สรุปผลการแข่งขัน</span>
                </div>
                <span className="text-[11px] font-mono text-zinc-400">
                  #{match.totalMoves} เม็ด
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                  <div className="text-[10px] text-zinc-500">ผลการแข่ง</div>
                  <div className="font-semibold text-zinc-100 truncate">{match.result}</div>
                </div>
                <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                  <div className="text-[10px] text-zinc-500">ความแม่นยำ</div>
                  <div className="font-mono font-bold text-amber-400">
                    {match.accuracyScore}%
                  </div>
                </div>
              </div>
            </section>

            <section className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                  <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>วิเคราะห์ตำแหน่งด้วย KataGo</span>
                </div>
                <button
                  type="button"
                  onClick={handleAnalyzeOnDemand}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isAnalyzing ? 'กำลังวิเคราะห์...' : 'วิเคราะห์ตานี้'}</span>
                </button>
              </div>
              {analyzeError && <p className="text-xs text-red-400">{analyzeError}</p>}
              {manualAnalysis && (
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                    <div className="text-[10px] text-zinc-500">Winrate (ดำ)</div>
                    <div className="font-mono font-bold text-zinc-100">
                      {manualAnalysis.winrate.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                    <div className="text-[10px] text-zinc-500">Score Lead</div>
                    <div className="font-mono font-bold text-amber-300">
                      {manualAnalysis.scoreLead > 0 ? '+' : ''}
                      {manualAnalysis.scoreLead.toFixed(1)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                    <div className="text-[10px] text-zinc-500">หมากแนะนำ</div>
                    <div className="font-mono font-bold text-emerald-300">
                      {manualAnalysis.suggestedMoves[0]?.coord ?? '-'}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <TimelineTreePanel
              className="min-h-[180px] lg:flex-1"
              mainHistory={timeline.gameState.history}
              branches={timeline.branches}
              activeBranchId={
                timeline.isBranchActive ? timeline.activeBranchId : MAIN_TIMELINE_ID
              }
              activeStep={activeStepForTree}
              isReviewing={timeline.isReviewing}
              isBranchAiReplying={timeline.isBranchAiReplying}
              onSelectNode={handleSelectTreeNode}
              onReturnToMain={timeline.handleReturnToMain}
              onBotReplyInBranch={timeline.handleBotReplyInBranch}
              onClearBranches={timeline.handleClearBranches}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
