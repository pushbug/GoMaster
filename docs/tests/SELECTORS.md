# Selector Registry (`data-testid`) — GoMaster

| Element | Selector (`data-testid`) | Description |
|---|---|---|
| Go Board Canvas/Container | `go-board` | Root container for the interactive board |
| Board Intersection | `board-cell-{x}-{y}` | Individual clickable intersection (if DOM/SVG) |
| Pass Button | `btn-pass` | Pass current turn |
| Resign Button | `btn-resign` | Resign current game |
| Undo Move Button | `btn-undo` | Step back one move |
| Redo Move Button | `btn-redo` | Step forward one move |
| Board Size Selector | `select-board-size` | Dropdown for 19x19, 13x13, 9x9 |
| Turn Indicator | `turn-indicator` | Displays Black or White to move |
| Black Captures Counter | `counter-black-captures`| Number of white stones captured by Black |
| White Captures Counter | `counter-white-captures`| Number of black stones captured by White |
| Evaluation Bar | `eval-bar` | Winrate and Score Lead bar |
| Coach Advice Panel | `coach-advice-panel` | Gemini Flash feedback box |
| Heatmap Toggle | `toggle-heatmap` | Toggle KataGo ownership overlay |
| New Game Header Button | `btn-new-game` | Header button to trigger New Game modal |
| New Game Modal Container | `modal-new-game` | Dialog container for game setup |
| Start Game Confirm Button | `btn-start-game` | Confirm and start new configured game |
| Replay First Move Button | `btn-replay-first` | Jump to move 0 (initial board) |
| Replay Prev Move Button | `btn-replay-prev` | Step backward one move (ArrowLeft) |
| Replay Next Move Button | `btn-replay-next` | Step forward one move (ArrowRight) |
| Replay Last Move Button | `btn-replay-last` | Jump to latest move / return to live game |
| Replay Step Indicator | `replay-step-indicator` | Displays current move index and total moves |
| Coach Advice Tab | `tab-coach` | Tab button for AI Sensei Coach advice |
| Move History Tab | `tab-history` | Tab button for Move History |
| Heatmap Mode Container | `toggle-heatmap-mode` | Multi-mode heatmap segmented switcher in bottom bar |
| Heatmap All Button | `btn-heatmap-all` | Toggle combined black and white territory heatmap |
| Heatmap Black Button | `btn-heatmap-black` | Toggle Black territory heatmap overlay |
| Heatmap White Button | `btn-heatmap-white` | Toggle White territory heatmap overlay |
| Black Player Badge | `eval-player-black` | Player identity badge for Black in EvaluationBar |
| White Player Badge | `eval-player-white` | Player identity badge for White in EvaluationBar |
| History Black Column | `history-col-black` | Black move column in history panel |
| History White Column | `history-col-white` | White move column in history panel |
| Game Phase Progress Bar | `game-phase-bar` | Segmented opening/middle/endgame progress indicator |
| Coach Advice Card | `coach-advice-card` | Container for AI Sensei 9-Dan tactical coaching guidance |
| Opponent Move Card | `opponent-move-card` | Dedicated card displaying opponent's last move coord, intent, and delta |
| Opponent Move Coord | `opponent-move-coord` | Coordinate badge for opponent's last move |
| Opponent Score Delta | `opponent-score-delta` | Point delta badge (+/- points) for opponent's move |
| Candidate Moves Card | `candidate-moves-card` | Container for Top 3 KataGo candidate move recommendations |
| Candidate Move Item | `candidate-move-item` | Clickable move choice with tactical tag and metrics |
| Move Intent Box | `move-intent-box` | Strategic explanation of opponent's previous move intent |
| Candidate Thinking State | `candidate-thinking-state` | Loader indicator displayed while opponent bot is computing move |
| Logo Target Badge | `logo-target-badge` | 1-Dan target rank badge in header logo branding |
| Victory Modal Container | `modal-victory` | Dialog container for post-match victory and dead dragon autopsy |
| Toggle Dead Stones Button | `btn-toggle-dead-stones` | Toggle button to highlight dead stones on the board |
| Dragon Summary Card | `dragon-summary-card` | Autopsy card displaying dead dragon count, coordinates, and region |
| Victory Replay Button | `btn-victory-replay` | Dismiss modal to inspect the final board in replay mode |
| Victory New Game Button | `btn-victory-new-game` | Start a new game directly from victory modal |
| Candidate PV Preview Button | `candidate-pv-preview-btn` | Button to toggle sequential PV variation ghost preview on board |
| Candidate Explanation Box | `candidate-explanation-box` | Pedagogical tactical breakdown box (Retired: omitted to streamline card UI) |
| Coach Silent Loader | `coach-silent-loader` | Micro-loader in CoachAdviceCard header during silent background fetch |
| Zen Mode Toggle Button | `btn-toggle-zen` | Header button to toggle unassisted Zen mode |
| Sidebar Toggle Button | `btn-toggle-sidebar` | Header button to collapse/expand AI advice sidebar |
| Header Menu Button | `btn-header-menu` | 3-dots more options dropdown button in header |
| Header Menu Dropdown | `header-menu-dropdown` | Dropdown panel container holding auxiliary actions |
| Menu Item History | `menu-item-history` | Dropdown menu link navigating directly to `/history` Match Calendar |
| Menu Item Coordinates | `menu-item-coordinates` | Dropdown menu item for board coordinates toggle |
| Menu Item Zen Mode | `menu-item-zen` | Dropdown menu item for zen mode toggle |
| Logo KataGo Status | `logo-katago-status` | KataGo engine status indicator located beneath header logo |
| Timeline Tree Panel | `timeline-tree-panel` | Container for the post-game review & variation tree graph |
| Timeline SVG Graph | `timeline-svg-graph` | Interactive SVG node graph displaying main and forked branches |
| Timeline Tree Node | `timeline-node-{branchId}-{step}` | Clickable stone node inside the variation tree graph |
| Active Branch Badge | `active-branch-badge` | Badge indicating current timeline (Main or Branch fork move) |
| Return to Main Button | `btn-return-main` | One-click button to switch back to Main game timeline |
| Branch AI Reply Button | `btn-branch-ai-reply` | On-demand button triggering KataGo to play 1 reply move in branch |
| Clear Branches Button | `btn-clear-branches` | Button to reset all exploration branches in the session |
| Header Play Nav Link | `nav-link-play` | Top header navigation link to Play (/) |
| Header Pro Games Nav Link | `nav-link-pro-games` | Top header navigation link to Pro Games (/pro-games) |
| Pro Game Selector Panel | `pro-game-selector` | Right-sidebar container for curated Pro/AI game list |
| Pro Game Item | `pro-game-item-{id}` | Clickable Pro/AI game card in the selector list |
| Pro Game Category Filter | `pro-game-category-select` | Category filter dropdown (all, alphago, alphago-2017, shusaku, classic, modern) |
| Pro Game Result Badge | `pro-game-result-badge` | Badge displaying game score/result (e.g. W+R, B+3.5) |
| Pro Analyze KataGo Button | `btn-pro-analyze-katago` | On-demand button to run KataGo analysis on current position |
| Pro Move Comment Box | `pro-move-comment-box` | Box displaying SGF commentary for the active move |
| Pro Game Moves Badge | `pro-game-moves-badge` | Badge displaying total move count (e.g. 325 ตา) on each game card |
| Open History Calendar Button | `btn-open-history-calendar` | Button in MatchHistoryModal linking to `/history` |
| History Calendar Page | `history-page` | Root container for `/history` Match Calendar workspace |
| History Back Button | `history-back-btn` | Back link returning to `/` |
| History Calendar Panel | `history-calendar` | Left-panel monthly calendar grid |
| History Month Prev Button | `history-month-prev` | Button to navigate to previous month |
| History Month Next Button | `history-month-next` | Button to navigate to next month |
| History Calendar Day Cell | `history-day-{YYYY-MM-DD}` | Clickable calendar day cell with game count and W/L color tier |
| History Summary Card | `history-summary-card` | Monthly summary card showing total, wins, losses, winrate, and max win streak |
| History Match List | `history-match-list` | Pro-style scrollable match list for selected month or day |
| History Match Item | `history-match-item-{id}` | Clickable match card opening interactive board review |
| History Review Board | `history-review-board` | Container wrapping `GoBoard` in `/history` review mode |
| History Review Back Button | `history-review-back-btn` | Button exiting review mode back to calendar list |
| History Review Download Button | `history-review-download-btn` | Button downloading SGF file from review mode |
