'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Cpu, Loader2, MessageSquareText, Sparkles } from 'lucide-react';
import { AppHeader } from '@/components/go/AppHeader';
import { GoBoard } from '@/components/go/GoBoard';
import { GoControls } from '@/components/go/GoControls';
import { TimelineTreePanel } from '@/components/go/TimelineTreePanel';
import { ProGameSelectorPanel } from '@/components/pro-games/ProGameSelectorPanel';
import { EngineAnalysisResult } from '@/lib/engine/types';
import { HeatmapMode } from '@/lib/go/history-analysis';
import { MAIN_TIMELINE_ID } from '@/lib/go/timeline';
import { GameState, Point } from '@/lib/go/types';
import { useBoardTimeline } from '@/lib/hooks/useBoardTimeline';
import {
  filterProGames,
  getProGamesCatalog,
  loadProGameScenario,
} from '@/lib/pro-games/catalog';
import { ProGameCategory, ProGameEntry } from '@/lib/pro-games/types';

export function ProGamesWorkspace() {
  const catalog = useMemo(() => getProGamesCatalog(), []);
  const [activeCategory, setActiveCategory] = useState<ProGameCategory>('all');
  const [selectedGame, setSelectedGame] = useState<ProGameEntry>(() => catalog[0]);
  const [showCoordinates, setShowCoordinates] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [heatmapMode, setHeatmapMode] = useState<HeatmapMode>('none');

  // Explicit on-demand KataGo analysis state (never auto-fetched on load or step)
  const [manualAnalysis, setManualAnalysis] = useState<EngineAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const initialLoaded = useMemo(() => loadProGameScenario(catalog[0]), [catalog]);
  const [commentsByStep, setCommentsByStep] = useState<Record<number, string>>(
    () => initialLoaded.commentsByStep
  );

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
      komi: selectedGame.komi,
      maxVisits,
    }),
    [selectedGame.komi]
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
    initialBoardSize: initialLoaded.entry.boardSize,
    initialBaseState: initialLoaded.scenario.initialState,
    initialState: initialLoaded.scenario.finalState ?? initialLoaded.scenario.initialState,
    initialReviewStep: 0,
    soundEnabled,
    requestAnalysis: requestBranchAnalysis,
  });

  const filteredGames = useMemo(
    () => filterProGames(catalog, activeCategory),
    [catalog, activeCategory]
  );

  const handleSelectGame = useCallback(
    (entry: ProGameEntry) => {
      const loaded = loadProGameScenario(entry);
      if (!loaded.scenario.success || !loaded.scenario.initialState) return;

      setSelectedGame(entry);
      setCommentsByStep(loaded.commentsByStep);
      setManualAnalysis(null);
      setAnalyzeError(null);
      timeline.loadScenario({
        initialState: loaded.scenario.initialState,
        finalState: loaded.scenario.finalState ?? loaded.scenario.initialState,
        reviewStep: 0,
      });
    },
    [timeline]
  );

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
      const state = timeline.displayGameState;
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildAnalyzePayload(state, 250)),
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

  // Auto-fetch ownership grid when territory heatmap is active (abortable, fast 50 visits)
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
        // Ignore abort errors when stepping quickly or toggling off
      });

    return () => controller.abort();
  }, [heatmapMode, manualAnalysis, timeline.displayGameState, buildAnalyzePayload]);

  const currentMainStep =
    timeline.reviewStep === null ? timeline.gameState.history.length : timeline.reviewStep;
  const activeStepForTree = timeline.isBranchActive
    ? timeline.branchStep
    : currentMainStep;

  const activeComment = timeline.isBranchActive
    ? 'กำลังสำรวจทางแยก (What-if Branch) — กด "กลับสายหลัก" เพื่ออ่านคำอธิบายเกมต้นฉบับต่อ'
    : commentsByStep[currentMainStep] ??
      (currentMainStep === 0 ? selectedGame.summaryTh : 'ไม่มีคำอธิบายเพิ่มเติมในตานี้');

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-zinc-950 text-zinc-100 overflow-x-hidden">
      <AppHeader
        activeRoute="/pro-games"
        showCoordinates={showCoordinates}
        soundEnabled={soundEnabled}
        isSidebarOpen={isSidebarOpen}
        isMobileSidebarOpen={isMobileSidebarOpen}
        isEngineMock={false}
        onToggleCoordinates={() => setShowCoordinates((prev) => !prev)}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
      />

      <main className="relative flex-1 min-h-0 max-w-[1700px] w-full mx-auto p-3 lg:px-6 lg:py-4">
        <div className="lg:h-full grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Match Info Bar + Interactive GoBoard + GoControls */}
          <div
            className={`${
              isSidebarOpen ? 'lg:col-span-8' : 'lg:col-span-12'
            } lg:h-full min-h-0 flex flex-col gap-2.5 min-w-0`}
          >
          {/* Active Game Metadata Banner */}
          <div className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-zinc-100 truncate">
                {selectedGame.titleTh.replace(/\s*\(\d{4}\)$/, '')}
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                ดำ: {selectedGame.blackPlayer} ({selectedGame.blackRank}) vs ขาว:{' '}
                {selectedGame.whitePlayer} ({selectedGame.whiteRank}) · โคมิ {selectedGame.komi}
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-xs font-mono font-bold text-amber-300 shrink-0">
              {selectedGame.result}
            </span>
          </div>

          {/* Interactive Go Board */}
          <GoBoard
            gameState={timeline.displayGameState}
            onPlayMove={handlePlayBoardMove}
            interactive={true}
            showCoordinates={showCoordinates}
            soundEnabled={soundEnabled}
            ownershipMap={manualAnalysis?.ownershipGrid ?? null}
            heatmapMode={heatmapMode}
            className="w-full flex-1 min-h-[200px] aspect-square"
          />

            {/* Replay-only Controls */}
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

          {/* Right Column: Selector + Move Comment + On-Demand KataGo + TimelineTreePanel */}
          {(isSidebarOpen || isMobileSidebarOpen) && (
            <aside
              id="game-analysis"
              className={`lg:col-span-4 lg:h-full lg:overflow-y-auto min-h-0 flex flex-col gap-3 min-w-0 ${
                isMobileSidebarOpen ? 'block' : 'hidden lg:flex'
              }`}
            >
              <ProGameSelectorPanel
                games={filteredGames}
                selectedGameId={selectedGame.id}
                activeCategory={activeCategory}
                onSelectCategory={setActiveCategory}
                onSelectGame={handleSelectGame}
              />

              {/* SGF Move Comment Box */}
              <section
                data-testid="pro-move-comment-box"
                className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-3 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                    <MessageSquareText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>คำอธิบายประจำตา</span>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500">
                    {timeline.isBranchActive
                      ? `Branch #${timeline.branchStep}`
                      : `Move #${currentMainStep}`}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">
                  {activeComment}
                </p>
              </section>

              {/* Explicit On-Demand KataGo Analysis */}
              <section className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-200">
                    <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>วิเคราะห์ตำแหน่งด้วย KataGo</span>
                  </div>
                  <button
                    type="button"
                    data-testid="btn-pro-analyze-katago"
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

                {analyzeError && (
                  <p className="text-xs text-red-400">{analyzeError}</p>
                )}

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

              {/* Variation Sandbox Tree */}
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
          )}
        </div>
      </main>
    </div>
  );
}
