# Test Catalog — GoMaster

| Test ID | Description | File | Tier |
|---|---|---|---|
| `RULE-LIB-01` | Calculates 4 liberties for single center stone | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-LIB-02` | Calculates 3 liberties for edge stone, 2 for corner | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-CAP-01` | Captures single opponent stone when 0 liberties remain | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-CAP-02` | Captures multi-stone group when surrounded | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-SUI-01` | Rejects suicide move that creates 0-liberty group | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-SUI-02` | Allows move with 0 initial liberties if it captures opponent | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-KO-01` | Enforces simple Ko rule (prohibits immediate board repetition) | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-KO-02` | Allows recapture after intervening move (tenuki) | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-PASS-01` | Switches turn on pass without placing stone | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-SGF-01` | Correctly parses and encodes SGF format | `tests/go/rules.test.ts` | Tier 1 |
| `UI-BOARD-01` | Interactive board places stone and triggers callback | `tests/go/board-renderer.test.ts` | Tier 2 |
| `UI-COORD-01` | Correctly maps A-T (skipping I) coordinates | `tests/go/rules.test.ts` | Tier 1 |
| `ENG-JSON-01` | Generates valid KataGo JSON Analysis query structure | `tests/engine/katago-bridge.test.ts` | Tier 2 |
| `ENG-PARSE-01` | Parses winrate, scoreLead, ownership grid, and PV moves | `tests/engine/katago-bridge.test.ts` | Tier 2 |
| `ENG-MOCK-01` | Mock engine returns deterministic fallback analysis | `tests/engine/katago-bridge.test.ts` | Tier 2 |
| `ENG-VAL-01` | Rejects malformed coordinates and out-of-bounds sizes | `tests/engine/katago-bridge.test.ts` | Tier 2 |
| `ENG-API-01` | `/api/analyze` returns 200 with structured analysis | `tests/engine/katago-bridge.test.ts` | Tier 2 |
| `AI-RANK-01` | Rank calibration visits and temperature scaling 8k-9D | `tests/engine/difficulty.test.ts` | Tier 2 |
| `AI-BOT-01` | Bot move selection based on calibrated candidate moves | `tests/engine/difficulty.test.ts` | Tier 2 |
| `ACC-SCORE-01` | Move accuracy score calculation from score losses | `tests/engine/difficulty.test.ts` | Tier 2 |
| `HIST-STORE-01`| Match history schema and FIFO local storage | `tests/components/replay-navigation.test.ts` | Tier 2 |
| `UI-EVAL-01` | EvaluationBar component winrate and lead rendering | `tests/engine/evaluation-bar.test.ts` | Tier 2 |
| `ENG-DETECT-01` | Auto-detection of local KataGo binary and neural network paths | `tests/engine/katago-status.test.ts` | Tier 2 |
| `ENG-SMART-01` | Smart tactical Go heuristic (atari defense/capture, avoids 1-1/A19) | `tests/engine/katago-status.test.ts` | Tier 2 |
| `ENG-STAT-01` | Engine status endpoint and realistic territorial heatmap | `tests/engine/katago-status.test.ts` | Tier 2 |
| `COACH-PROMPT-01` | 9-Dan coach system and user prompt formatting with board metrics | `tests/coach/gemini-coach.test.ts` | Tier 2 |
| `COACH-API-01` | /api/coach-explain API schema validation and Gemini proxy | `tests/coach/gemini-coach.test.ts` | Tier 2 |
| `COACH-FALLBACK-01` | 9-Dan tactical Thai advice fallback across game phases | `tests/coach/gemini-coach.test.ts` | Tier 2 |
| `UI-COACH-01` | CoachAdviceCard initiative and strategic concept rendering | `tests/coach/gemini-coach.test.ts` | Tier 2 |
| `ENG-MODEL-01` | Bridge rejects models smaller than 1MB (prevents XML error stubs) | `tests/engine/katago-status.test.ts` | Tier 2 |
| `ENG-CFG-01` | KataGo analysis configuration contains required threading keys | `tests/engine/katago-status.test.ts` | Tier 2 |
| `UI-EVAL-SCORE-01` | EvaluationBar calculates and renders individual Black & White point totals alongside winrate percentages | `tests/engine/evaluation-bar.test.ts` | Tier 2 |
| `UI-BOARD-MARGIN-01` | GoBoard coordinate margin ensures clearance between outer boundary stones and alphanumeric labels | `tests/engine/evaluation-bar.test.ts` | Tier 2 |
| `ENG-PARSE-02` | Inverts White winrate/scoreLead correctly under SIDETOMOVE without double inversion | `tests/engine/katago-bridge.test.ts` | Tier 2 |
| `ENG-PARSE-03` | Inverts ownershipGrid polarity when currentPlayer is White so +1.0 = Black, -1.0 = White | `tests/engine/katago-bridge.test.ts` | Tier 2 |
| `UI-EVAL-SCORE-02` | EvaluationBar assigns territory points correctly during White-dominant turns without Black/White inversion | `tests/engine/evaluation-bar.test.ts` | Tier 2 |
| `UI-BOARD-CLEAN-01` | GoBoard render pipeline executes cleanly without rendering candidate moves overlay badges | `tests/go/board-renderer.test.ts` | Tier 2 |
| `UI-BOARD-BORDER-01` | Board background renders single perimeter line without redundant outer bevel border rectangle | `tests/go/board-renderer.test.ts` | Tier 2 |
| `UI-NEWGAME-01` | NewGameModal renders configuration controls and emits selected payload on start | `tests/components/new-game-modal.test.ts` | Tier 2 |
| `UI-BOARD-LAYOUT-01` | Board layout integrates turn indicator, captures, move number, and under-board actions | `tests/engine/evaluation-bar.test.ts` | Tier 2 |
| `UI-REPLAY-01` | Step navigation (|<<, <, >, >>|), snapshot board state rendering, and click-to-jump | `tests/components/replay-navigation.test.ts` | Tier 2 |
| `UI-REPLAY-02` | Keyboard arrow keys (ArrowLeft/ArrowRight), review mode board lock, and Back to Live | `tests/components/replay-navigation.test.ts` | Tier 2 |
| `UI-TABS-01` | 2-Tab Right Panel switching between AI Sensei Coach and Move History | `tests/components/heatmap-history-tabs.test.ts` | Tier 2 |
| `UI-HEATMAP-01` | Multi-mode Heatmap toggle ('none', 'both', 'black', 'white') and Canvas renderer territory filtering | `tests/components/heatmap-history-tabs.test.ts` | Tier 2 |
| `UI-HIST-DELTA-01` | 2-Column Move History (Black vs White) with per-move score delta (+/- points) calculation and active jump | `tests/components/heatmap-history-tabs.test.ts` | Tier 2 |
| `UI-EVAL-ID-01` | EvaluationBar dual-player identity badges (Player vs AI rank) mapped to playerColor | `tests/engine/evaluation-bar.test.ts` | Tier 2 |
| `UI-FONT-PROMPT-01` | Integration of Google Prompt font and 14px base typography scaling across GoMaster UI | `tests/components/typography-prompt.test.ts` | Tier 2 |
| `RULE-HCAP-01` | Handicap game initialization, White first turn, star point placement, and fallback | `tests/go/rules.test.ts` | Tier 1 |
| `UI-HEATMAP-RENDER-01` | Canvas renderer ownership heatmap mode filtering ('none', 'black', 'white', 'both') | `tests/go/board-renderer.test.ts` | Tier 2 |
| `UI-REPLAY-SNAP-01` | Snapshot reconstruction for Pass and Resign move records | `tests/components/replay-navigation.test.ts` | Tier 2 |
| `UI-HIST-PAIR-01` | 2-Column move pairing for White-first handicap games and neutral delta | `tests/components/heatmap-history-tabs.test.ts` | Tier 2 |
| `UI-NEWGAME-HCAP-01` | 13x13 handicap star points and 19x19 9-stone full handicap placement | `tests/components/new-game-modal.test.ts` | Tier 2 |
| `RULE-UNDO-HCAP-01` | Validates undoMove retains handicap stones and White turn when undoing moves | `tests/go/rules.test.ts` | Tier 1 |
| `RULE-HCAP-DOMAIN-01` | Pure domain Go handicap star points and Komi resolution in lib/go/handicap.ts | `tests/components/new-game-modal.test.ts` | Tier 1 |
| `HOOK-REPLAY-NAV-01` | Custom useReplayNavigation hook step transitions, boundary clamping, and key events | `tests/components/replay-navigation.test.ts` | Tier 2 |
| `UI-CONTROLS-01` | GoControls action bar single-line layout, Thai labels ("ผ่าน", "ยอมแพ้"), and 3-pill segmented heatmap switcher | `tests/components/go-controls.test.ts` | Tier 2 |
| `AI-BOT-02` | Bot move selection with authentic Kyu slack moves and calibrated blunder rates | `tests/engine/difficulty.test.ts` | Tier 2 |
| `PHASE-01` | Game phase domain transitions (Fuseki, Chuban, Yose) across 19x19, 13x13, 9x9 | `tests/components/game-phase-bar.test.ts` | Tier 2 |
| `COACH-INTENT-01` | Move intent analysis and tactical suggested move tagging | `tests/coach/gemini-coach.test.ts` | Tier 2 |
| `COACH-INTENT-02` | Guard opponent move color verification in coach prompt and fallback | `tests/coach/gemini-coach.test.ts` | Tier 1 |
| `CANDIDATE-CARD-01` | Top 3 candidate moves rendering and interaction card | `tests/components/candidate-moves-card.test.ts` | Tier 2 |
| `BOT-RACE-01` | Thinking state indicator during bot turns in CandidateMovesCard | `tests/components/candidate-moves-card.test.ts` | Tier 2 |
| `REPLAY-EVAL-01` | Replay evaluation synchronization and game-over banner suppression | `tests/engine/evaluation-bar.test.ts` | Tier 2 |
| `PROGRESS-BAR-01` | Unified single-line progress bar with inner phase text and redundant advice exclusion | `tests/components/game-phase-bar.test.ts` | Tier 2 |
| `OPPONENT-CARD-01` | Opponent move card rendering coordinates, intent, score delta, and Sente/Gote badge | `tests/components/opponent-move-card.test.ts` | Tier 2 |
| `CANDIDATE-CARD-02` | Zero-flicker candidate persistence and subtle thinking state in CandidateMovesCard | `tests/components/candidate-moves-card.test.ts` | Tier 2 |
| `BOT-RESIGN-01` | Evaluates bot resignation when trailing with <= 3% winrate and >= 30 score deficit | `tests/engine/bot-policy.test.ts` | Tier 2 |
| `BOT-RESIGN-02` | Early fuseki and hysteresis safety guards preventing premature bot resignation | `tests/engine/bot-policy.test.ts` | Tier 2 |
| `BOT-PASS-01` | Smart Pass policy when KataGo recommends pass or opponent passes in settled endgame | `tests/engine/bot-policy.test.ts` | Tier 2 |
| `DEAD-DETECT-01` | Dead stone detection using KataGo ownership grid threshold mismatch | `tests/go/dead-stones.test.ts` | Tier 1 |
| `DEAD-DRAGON-01` | BFS dragon group clustering and regional labelling | `tests/go/dead-stones.test.ts` | Tier 1 |
| `UI-DEAD-RENDER-01` | Board renderer dimming and dead stone cross markers | `tests/go/board-renderer.test.ts` | Tier 2 |
| `UI-VICTORY-MODAL-01` | Post-match VictoryModal renders winner, score lead, dead dragon breakdown, and toggles | `tests/components/victory-modal.test.ts` | Tier 2 |
| `BOT-CALIB-1D-01` | Calibrates 1D bot blunder rate and human-like move selection | `tests/engine/difficulty.test.ts` | Tier 2 |
| `COACH-CANDIDATE-EXP-01` | Dynamic 3-candidate tactical explanations with purpose, self-impact, and opponent-impact | `tests/coach/gemini-coach.test.ts` | Tier 2 |
| `UI-PV-PREVIEW-01` | Sequential PV ghost stones with numbered badges and interactive card preview toggle | `tests/go/board-renderer.test.ts` | Tier 2 |
| `HIST-QUAL-01` | Move quality classification boundary tests (Best/Good/Inaccuracy/Mistake/Blunder) | `tests/storage/match-history.test.ts` | Tier 1 |
| `HIST-ACC-01` | Accuracy exponential dampening formula with zero, negative, and catastrophic loss inputs | `tests/storage/match-history.test.ts` | Tier 1 |
| `HIST-STORE-02` | localStorage FIFO persistence, 100-game cap, invalid JSON recovery, and quota overflow | `tests/storage/match-history.test.ts` | Tier 2 |
| `API-COACH-01` | Coach explain API route payload validation, sanitization, and input truncation | `tests/api/coach-explain.test.ts` | Tier 2 |
| `API-COACH-02` | Coach explain API error handling: invalid JSON, null body, and Gemini timeout fallback | `tests/api/coach-explain.test.ts` | Tier 2 |
| `UI-HIST-PANEL-01` | MoveHistoryPanel 2-column layout, Black/White headers, PASS display, and data-testid selectors | `tests/components/move-history-panel.test.ts` | Tier 2 |
| `UI-HIST-PANEL-02` | MoveHistoryPanel score delta badges, neutral dash, and active review highlighting | `tests/components/move-history-panel.test.ts` | Tier 2 |
| `RULE-SGF-02` | SGF parser edge cases: pass moves, unsupported sizes, consecutive colors, malformed input, round-trip | `tests/go/sgf.test.ts` | Tier 1 |
| `HOOK-DEAD-01` | useDeadStonesDetection hook isolation, victory modal state, and effective canvas keys | `tests/hooks/use-sub-hooks.test.ts` | Tier 2 |
| `HOOK-ANALYSIS-01` | useGameAnalysis hook isolation, sequence invalidation, and neutral history reset | `tests/hooks/use-sub-hooks.test.ts` | Tier 2 |
| `HOOK-BOT-01` | useBotTurn hook isolation, idle thinking lifecycle, and sequence counter increment | `tests/hooks/use-sub-hooks.test.ts` | Tier 2 |
| `UI-PANEL-STABLE-01` | Zero-flicker silent background loading in CoachAdviceCard preserving previous advice without DOM replacement | `tests/components/panel-stabilization.test.ts` | Tier 2 |
| `UI-PANEL-STABLE-02` | Fixed-slot height reservation in OpponentMoveCard and CandidateMovesCard preventing layout shift (CLS) | `tests/components/panel-stabilization.test.ts` | Tier 2 |
| `UI-ZEN-01` | EvaluationBar Zen mode concealment of winrate and score lead numbers during unassisted play | `tests/components/zen-mode.test.ts` | Tier 2 |
| `UI-COLLAPSE-01` | Collapsible sidebar layout column calculation and Candidate move/PV preview suppression | `tests/components/zen-mode.test.ts` | Tier 2 |
| `TOOL-PORT-01` | Configures and validates default dev and launcher port 3500 across scripts | `tests/scripts/port-configuration.test.ts` | Tier 2 |
| `TOOL-CMD-01` | Validates .audit command gate prefixes, alias compatibility, and skill synchronization parity | `tests/scripts/command-gate.test.ts` | Tier 2 |
| `UI-FLAT-HEADER-01` | Validates flat header layout, KataGo status under logo, icon-only sidebar toggle, and 3-dots menu | `tests/components/app-header.test.ts` | Tier 2 |
| `REV-TREE-01` | Pure timeline branching, Ko/captures inheritance, sub-branching, and 2D SVG tree layout coordinates | `tests/go/timeline.test.ts` | Tier 1 |
| `REV-FORK-01` | Auto-fork on review/post-game board click, Main analysis/dead-stone preservation, and branch analysis cache | `tests/hooks/use-timeline-branches.test.ts` | Tier 2 |
| `REV-NAV-01` | Branch step forward/backward navigation, boundary clamping, and Return to Main timeline switching | `tests/hooks/use-timeline-branches.test.ts` | Tier 2 |
| `UI-TREE-01` | TimelineTreePanel SVG graph rendering, active ring highlight, branch badges, and action controls | `tests/components/timeline-tree-panel.test.ts` | Tier 2 |
| `CORE-SGF-TREE-01` | SGF FF[4] tree parser nested variations, AB/AW/PL setup stones, point rectangles, escapes, and metadata | `tests/go/sgf.test.ts` | Tier 1 |
| `CORE-SGF-SEC-01` | SGF parser AppSec guards: 2MB cap, balanced brackets, max depth/nodes, and comment sanitization | `tests/go/sgf.test.ts` | Tier 1 |
| `CORE-SETUP-01` | Setup game state initialization and initialStones preservation across handicap, replay, and branches | `tests/go/setup.test.ts` | Tier 1 |
| `ENG-INIT-01` | KataGo validator & mock engine initialStones/initialPlayer deduplication, bounds, and reconstruction | `tests/engine/katago-bridge.test.ts` | Tier 2 |
| `UI-MARKER-01` | Canvas geometric and label board markers (triangle, square, circle, cross, label, correct, wrong) | `tests/go/board-renderer.test.ts` | Tier 2 |
| `HOOK-TIMELINE-01` | useBoardTimeline scenario loading, initialStones preservation, and isolation from bot/storage side effects | `tests/hooks/use-board-timeline.test.ts` | Tier 2 |
| `PRO-DATA-01` | Curated Pro/AI Kifu catalog SGFs replay cleanly via loadSgfScenario with sanitized metadata | `tests/pro-games/catalog.test.ts` | Tier 1 |
| `PRO-UI-01` | ProGameSelectorPanel category filtering, game selection, and result badge rendering | `tests/components/pro-games.test.ts` | Tier 2 |
| `PRO-NAV-01` | AppHeader navigation links between Play (/) and Pro Games (/pro-games) | `tests/components/app-header.test.ts` | Tier 2 |
| `PRO-PAGE-01` | ProGamesWorkspace renders board, selector, timeline tree, and triggers zero auto-KataGo calls | `tests/components/pro-games.test.ts` | Tier 2 |
| `PRO-DATA-02` | Complete historical full-game Pro/AI kifu records (including 200+ move classics across categories) replay cleanly with captures, Ko, and key-move Thai comments | `tests/pro-games/catalog.test.ts` | Tier 1 |
| `PRO-UI-02` | ProGamesWorkspace initializes full 0..N replay snapshots on mount and ProGameSelectorPanel displays move-count badge | `tests/components/pro-games.test.ts` | Tier 2 |
| `PRO-CAT-01` | Expanded 50-game Pro/AI catalog and category dropdown (all, alphago, alphago-2017, shusaku, classic, modern) | `tests/components/pro-games.test.ts` | Tier 2 |
| `HIST-CAP-01` | Match history storage cap increased to 100 games (MAX_SAVED_MATCHES = 100) with FIFO eviction | `tests/storage/match-calendar.test.ts` | Tier 1 |
| `HIST-CAL-01` | Local-timezone YYYY-MM-DD calendar grouping, monthly winrate, maxWinStreak, and day color tiers | `tests/storage/match-calendar.test.ts` | Tier 1 |
| `HIST-UI-01` | Dedicated /history calendar workspace, summary card, pro-style list, SGF download, Back link, and review board | `tests/components/history.test.ts` | Tier 2 |


