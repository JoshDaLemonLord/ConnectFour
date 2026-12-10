const ROWS = 6;
const COLS = 7;
const TOKEN_SCALE = 1.15;
const AI_PLAYER = "yellow";
const HUMAN_PLAYER = "red";
const STORAGE_KEY = "connect4_parlor_state_v5";
const TOKEN_IMAGES = {
  red: "Images/Connect4Red.jpg",
  yellow: "Images/Connect4Blue.jpeg",
};

const THEMES = {
  parlor: {
    label: "Parlor Mahogany",
    sheen: ["#1e40af", "#1d4ed8", "#172554"],
    metaColor: "#23140c",
  },
  arcade: {
    label: "Midnight Arcade",
    sheen: ["#0284c7", "#1d4ed8", "#0f172a"],
    metaColor: "#0c1322",
  },
  billiards: {
    label: "Emerald Billiards",
    sheen: ["#047857", "#065f46", "#064e3b"],
    metaColor: "#113325",
  },
  velvet: {
    label: "Royal Velvet",
    sheen: ["#831843", "#701a75", "#4a044e"],
    metaColor: "#2f1023",
  },
  birch: {
    label: "Nordic Birch",
    sheen: ["#334155", "#1e293b", "#0f172a"],
    metaColor: "#e6dfd3",
  },
};

const AI_LEVELS = [
  { label: "Casual", depth: 3 },
  { label: "Tactical", depth: 5 },
  { label: "Master", depth: 6 },
];

const statusEl = document.getElementById("status");
const turnDotEl = document.getElementById("turn-dot");
const boardEl = document.getElementById("board-container");
const tokensLayerEl = document.getElementById("tokens-layer");
const columnControlsEl = document.getElementById("column-controls");
const resetBtnEl = document.getElementById("reset-btn");
const undoBtnEl = document.getElementById("undo-btn");
const aiToggleBtnEl = document.getElementById("ai-toggle-btn");
const aiLevelBtnEl = document.getElementById("ai-level-btn");
const soundToggleBtnEl = document.getElementById("sound-toggle-btn");
const resetScoreBtnEl = document.getElementById("reset-score-btn");
const slotMaskEl = document.getElementById("slot-holes");
const sheenStop1El = document.getElementById("sheen-stop-1");
const sheenStop2El = document.getElementById("sheen-stop-2");
const sheenStop3El = document.getElementById("sheen-stop-3");
const themeFormEl = document.getElementById("theme-form");
const themeSelectEl = document.getElementById("theme-select");
const themeColorMetaEl = document.querySelector('meta[name="theme-color"]');
const redWinsEl = document.getElementById("red-wins");
const yellowWinsEl = document.getElementById("yellow-wins");
const yellowLabelEl = document.getElementById("yellow-label");
const drawsEl = document.getElementById("draws");

const highlightEl = document.createElement("div");
highlightEl.className = "col-highlight";
boardEl.prepend(highlightEl);

let board, tokenElements, moveHistory, currentPlayer, startingPlayer, gameOver, winningCells;
let currentTheme = "parlor";
let aiEnabled = false;
let aiLevelIndex = 1;
let soundEnabled = true;
let aiTimeoutId = null;
let audioCtx = null;
let scores = { red: 0, yellow: 0, draws: 0 };

function applyTheme(themeKey) {
  const safeKey = Object.prototype.hasOwnProperty.call(THEMES, themeKey) ? themeKey : "parlor";
  currentTheme = safeKey;
  document.documentElement.setAttribute("data-theme", safeKey);
  if (themeSelectEl) themeSelectEl.value = safeKey;

  const palette = THEMES[safeKey];
  if (sheenStop1El && sheenStop2El && sheenStop3El) {
    sheenStop1El.setAttribute("stop-color", palette.sheen[0]);
    sheenStop2El.setAttribute("stop-color", palette.sheen[1]);
    sheenStop3El.setAttribute("stop-color", palette.sheen[2]);
  }
  if (themeColorMetaEl) {
    themeColorMetaEl.setAttribute("content", palette.metaColor);
  }
}

function getAudioContext() {
  if (!soundEnabled) return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, { type = "sine", gainPeak = 0.12, delay = 0, endFreq = null } = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playDropSound(player) {
  const baseFreq = player === "red" ? 290 : 240;
  playTone(baseFreq, 0.11, { type: "triangle", gainPeak: 0.14, endFreq: baseFreq * 0.58 });
  playTone(baseFreq * 2.1, 0.045, { type: "sine", gainPeak: 0.05, delay: 0.06, endFreq: baseFreq * 1.4 });
}

function playWinSound() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone(freq, 0.22, { type: "triangle", gainPeak: 0.12, delay: idx * 0.085 });
  });
}

function playDrawSound() {
  playTone(392.0, 0.16, { type: "sine", gainPeak: 0.1, delay: 0 });
  playTone(349.23, 0.22, { type: "sine", gainPeak: 0.1, delay: 0.14 });
}

function playUiClickSound(active = true) {
  playTone(active ? 580 : 420, 0.06, { type: "sine", gainPeak: 0.06, endFreq: active ? 720 : 340 });
}

function clearPendingAiMove() {
  if (aiTimeoutId !== null) {
    clearTimeout(aiTimeoutId);
    aiTimeoutId = null;
  }
}

function isAiTurn() {
  return aiEnabled && !gameOver && currentPlayer === AI_PLAYER;
}

function canUndoAiMove() {
  return aiEnabled && Array.isArray(moveHistory) && moveHistory.some((m) => m.player === HUMAN_PLAYER);
}

function rebuildTokensFromBoard() {
  tokensLayerEl.innerHTML = "";
  tokenElements = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = board[r][c];
      if (cell === "red" || cell === "yellow") {
        placeTokenImage(r, c, cell, { animateDrop: false });
      }
    }
  }
}

function undoLastHumanCycle() {
  if (!canUndoAiMove()) return;
  clearPendingAiMove();

  // If the game just ended on a round result, revert that point before stepping back.
  if (gameOver) {
    if (winningCells.length >= 4) {
      const [wRow, wCol] = winningCells[0];
      const winner = board[wRow]?.[wCol];
      if (winner === "red" || winner === "yellow") {
        scores[winner] = Math.max(0, scores[winner] - 1);
      }
    } else if (board[0].every((cell) => cell !== null)) {
      scores.draws = Math.max(0, scores.draws - 1);
    }
  }

  // Pop moves until we remove the human's most recent move (and any AI move after it).
  let removedHuman = false;
  while (moveHistory.length > 0) {
    const lastMove = moveHistory.pop();
    board[lastMove.row][lastMove.col] = null;
    if (lastMove.player === HUMAN_PLAYER) {
      removedHuman = true;
      break;
    }
  }

  if (!removedHuman) return;

  gameOver = false;
  winningCells = [];
  currentPlayer = HUMAN_PLAYER;

  rebuildTokensFromBoard();
  updateScores();
  setStatus(`${getPlayerName(currentPlayer)}'s Turn`, currentPlayer);
  syncToggleButtons();
  refreshColumnButtons();
  setHoveredColumn(null);
  playUiClickSound(false);
  saveGameState();
}

function buildBoardHoles() {
  const cellW = 700 / COLS;
  const cellH = 600 / ROWS;
  const r = Math.min(cellW, cellH) * 0.4;
  const holes = [];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      holes.push(`<circle cx="${col * cellW + cellW / 2}" cy="${row * cellH + cellH / 2}" r="${r}" fill="black" />`);
    }
  }
  slotMaskEl.insertAdjacentHTML("beforeend", holes.join(""));
}

function saveGameState() {
  try {
    const payload = {
      board,
      moveHistory,
      currentPlayer,
      startingPlayer,
      gameOver,
      winningCells,
      theme: currentTheme,
      aiEnabled,
      aiLevelIndex,
      soundEnabled,
      scores,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn("Could not save game state to localStorage:", err);
  }
}

function loadGameState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;

    const saved = JSON.parse(raw);
    if (!Array.isArray(saved.board) || saved.board.length !== ROWS || saved.board.some((row) => !Array.isArray(row) || row.length !== COLS)) return false;

    board = saved.board;
    moveHistory = Array.isArray(saved.moveHistory) ? saved.moveHistory : [];
    startingPlayer = saved.startingPlayer === "yellow" ? "yellow" : "red";
    currentPlayer = saved.currentPlayer === "yellow" ? "yellow" : "red";
    gameOver = Boolean(saved.gameOver);
    winningCells = Array.isArray(saved.winningCells) ? saved.winningCells : [];
    applyTheme(saved.theme || "parlor");
    aiEnabled = Boolean(saved.aiEnabled);
    aiLevelIndex =
      Number.isInteger(saved.aiLevelIndex) && saved.aiLevelIndex >= 0 && saved.aiLevelIndex < AI_LEVELS.length
        ? saved.aiLevelIndex
        : 1;
    soundEnabled = saved.soundEnabled !== undefined ? Boolean(saved.soundEnabled) : true;
    scores = {
      red: Number(saved.scores?.red) || 0,
      yellow: Number(saved.scores?.yellow) || 0,
      draws: Number(saved.scores?.draws) || 0,
    };

    rebuildTokensFromBoard();
    syncToggleButtons();
    updateScores();

    if (gameOver && winningCells.length >= 4) {
      const [wRow, wCol] = winningCells[0];
      const winner = board[wRow]?.[wCol] || currentPlayer;
      highlightWinners(winningCells);
      setStatus(`${getPlayerName(winner)} Wins!`, winner);
    } else if (gameOver) {
      setStatus("Draw Game", null);
    } else {
      setStatus(`${getPlayerName(currentPlayer)}'s Turn`, currentPlayer);
    }

    renderColumnButtons();
    setHoveredColumn(null);
    scheduleAiMoveIfNeeded();
    return true;
  } catch (err) {
    console.warn("Could not load saved game state:", err);
    return false;
  }
}

function initGame({ alternateStarter = false } = {}) {
  clearPendingAiMove();
  applyTheme(currentTheme);
  if (!startingPlayer) startingPlayer = "red";
  if (alternateStarter) {
    startingPlayer = startingPlayer === "red" ? "yellow" : "red";
  }

  board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  tokenElements = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  moveHistory = [];
  currentPlayer = startingPlayer;
  gameOver = false;
  winningCells = [];
  tokensLayerEl.innerHTML = "";

  syncToggleButtons();
  updateScores();
  setStatus(`${getPlayerName(currentPlayer)}'s Turn`, currentPlayer);
  renderColumnButtons();
  setHoveredColumn(null);
  saveGameState();
  scheduleAiMoveIfNeeded();
}

function resetScores() {
  scores = { red: 0, yellow: 0, draws: 0 };
  updateScores();
  playUiClickSound(false);
  saveGameState();
}

function syncToggleButtons() {
  undoBtnEl.classList.toggle("is-hidden", !aiEnabled);
  undoBtnEl.hidden = !aiEnabled;
  undoBtnEl.disabled = !canUndoAiMove();

  aiToggleBtnEl.textContent = aiEnabled ? "AI: On" : "AI: Off";
  aiToggleBtnEl.setAttribute("aria-pressed", String(aiEnabled));
  aiToggleBtnEl.classList.toggle("is-active-toggle", aiEnabled);

  const currentLevel = AI_LEVELS[aiLevelIndex];
  aiLevelBtnEl.textContent = `AI: ${currentLevel.label}`;
  aiLevelBtnEl.classList.toggle("is-active-toggle", aiEnabled);

  soundToggleBtnEl.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
  soundToggleBtnEl.setAttribute("aria-pressed", String(soundEnabled));
  soundToggleBtnEl.classList.toggle("is-active-toggle", soundEnabled);

  yellowLabelEl.textContent = aiEnabled ? `Yellow (${currentLevel.label})` : "Yellow";
  boardEl.classList.toggle("is-locked", isAiTurn());
}

function toggleAiMode() {
  aiEnabled = !aiEnabled;
  playUiClickSound(aiEnabled);
  clearPendingAiMove();
  syncToggleButtons();

  if (!gameOver) {
    setStatus(`${getPlayerName(currentPlayer)}'s Turn`, currentPlayer);
  }
  refreshColumnButtons();
  setHoveredColumn(null);
  saveGameState();
  scheduleAiMoveIfNeeded();
}

function cycleAiLevel() {
  aiLevelIndex = (aiLevelIndex + 1) % AI_LEVELS.length;
  playUiClickSound(true);
  syncToggleButtons();
  if (!gameOver) {
    setStatus(`${getPlayerName(currentPlayer)}'s Turn`, currentPlayer);
  }
  saveGameState();
}

function toggleSoundMode() {
  const nextState = !soundEnabled;
  soundEnabled = nextState;
  if (soundEnabled) {
    playUiClickSound(true);
  }
  syncToggleButtons();
  saveGameState();
}

function renderColumnButtons() {
  columnControlsEl.innerHTML = "";
  for (let col = 0; col < COLS; col++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "col-btn";
    btn.textContent = `↓ ${col + 1}`;
    btn.setAttribute("aria-label", `Drop in column ${col + 1}`);
    btn.onmouseenter = () => setHoveredColumn(col);
    btn.onmouseleave = () => setHoveredColumn(null);
    btn.onclick = () => handleColumnClick(col, { fromHuman: true });
    columnControlsEl.appendChild(btn);
  }
  refreshColumnButtons();
}

function refreshColumnButtons() {
  const locked = isAiTurn();
  [...columnControlsEl.children].forEach((btn, col) => {
    btn.disabled = gameOver || locked || board[0][col] !== null;
  });
}

function setHoveredColumn(col) {
  const buttons = [...columnControlsEl.children];
  buttons.forEach((button, index) => button.classList.toggle("is-active", index === col));

  if (col === null || gameOver || isAiTurn() || board[0][col] !== null) {
    highlightEl.classList.remove("is-visible");
    return;
  }

  highlightEl.style.left = `${(col * 100) / COLS}%`;
  highlightEl.classList.add("is-visible");
}

function highlightWinners(cells) {
  cells.forEach(([row, col]) => {
    const el = tokenElements[row]?.[col];
    if (el) {
      el.classList.add("is-winner");
      el.style.transform = `translateY(0) scale(${TOKEN_SCALE * 1.06})`;
    }
  });
}

// All 4-cell windows: horizontal, vertical, down-right diagonal, and up-right diagonal.
function getAllFourWindows() {
  const windows = [];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col <= COLS - 4; col++) {
      windows.push([
        [row, col],
        [row, col + 1],
        [row, col + 2],
        [row, col + 3],
      ]);
    }
  }

  for (let row = 0; row <= ROWS - 4; row++) {
    for (let col = 0; col < COLS; col++) {
      windows.push([
        [row, col],
        [row + 1, col],
        [row + 2, col],
        [row + 3, col],
      ]);
    }
  }

  for (let row = 0; row <= ROWS - 4; row++) {
    for (let col = 0; col <= COLS - 4; col++) {
      windows.push([
        [row, col],
        [row + 1, col + 1],
        [row + 2, col + 2],
        [row + 3, col + 3],
      ]);
    }
  }

  for (let row = 3; row < ROWS; row++) {
    for (let col = 0; col <= COLS - 4; col++) {
      windows.push([
        [row, col],
        [row - 1, col + 1],
        [row - 2, col + 2],
        [row - 3, col + 3],
      ]);
    }
  }

  return windows;
}

const ALL_FOUR_WINDOWS = getAllFourWindows();

function hasFourInRow(player) {
  for (const windowCoords of ALL_FOUR_WINDOWS) {
    if (windowCoords.every(([r, c]) => board[r][c] === player)) {
      return true;
    }
  }
  return false;
}

function isBoardFull() {
  return board[0].every((cell) => cell !== null);
}

function findImmediateWin(player) {
  for (let col = 0; col < COLS; col++) {
    const row = findAvailableRow(col);
    if (row === -1) continue;
    board[row][col] = player;
    const won = hasFourInRow(player);
    board[row][col] = null;
    if (won) return col;
  }
  return -1;
}

function scoreWindow(windowCoords) {
  let aiCount = 0;
  let humanCount = 0;

  for (const [r, c] of windowCoords) {
    const cell = board[r][c];
    if (cell === AI_PLAYER) aiCount++;
    else if (cell === HUMAN_PLAYER) humanCount++;
  }

  if (aiCount > 0 && humanCount > 0) return 0;
  if (aiCount === 4) return 100000;
  if (humanCount === 4) return -100000;
  if (aiCount === 3) return 140;
  if (aiCount === 2) return 18;
  if (humanCount === 3) return -160;
  if (humanCount === 2) return -20;
  return 0;
}

function evaluateBoard(depth) {
  if (hasFourInRow(AI_PLAYER)) return 100000 + depth * 1000;
  if (hasFourInRow(HUMAN_PLAYER)) return -100000 - depth * 1000;
  if (isBoardFull()) return 0;

  let score = 0;

  const centerCol = Math.floor(COLS / 2);
  let centerAi = 0;
  let centerHuman = 0;
  for (let r = 0; r < ROWS; r++) {
    if (board[r][centerCol] === AI_PLAYER) centerAi++;
    else if (board[r][centerCol] === HUMAN_PLAYER) centerHuman++;
  }
  score += (centerAi - centerHuman) * 12;

  for (const windowCoords of ALL_FOUR_WINDOWS) {
    score += scoreWindow(windowCoords);
  }

  return score;
}

function getOrderedAvailableColumns() {
  const order = [3, 2, 4, 1, 5, 0, 6];
  return order.filter((col) => findAvailableRow(col) !== -1);
}

function minimax(depth, alpha, beta, maximizingPlayer) {
  const aiWon = hasFourInRow(AI_PLAYER);
  const humanWon = hasFourInRow(HUMAN_PLAYER);
  const availableCols = getOrderedAvailableColumns();

  if (aiWon || humanWon || availableCols.length === 0 || depth === 0) {
    return { score: evaluateBoard(depth), col: -1 };
  }

  if (maximizingPlayer) {
    let bestScore = -Infinity;
    let bestCol = availableCols[0];

    for (const col of availableCols) {
      const row = findAvailableRow(col);
      board[row][col] = AI_PLAYER;
      const { score } = minimax(depth - 1, alpha, beta, false);
      board[row][col] = null;

      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
      alpha = Math.max(alpha, bestScore);
      if (alpha >= beta) break;
    }

    return { score: bestScore, col: bestCol };
  }

  let bestScore = Infinity;
  let bestCol = availableCols[0];

  for (const col of availableCols) {
    const row = findAvailableRow(col);
    board[row][col] = HUMAN_PLAYER;
    const { score } = minimax(depth - 1, alpha, beta, true);
    board[row][col] = null;

    if (score < bestScore) {
      bestScore = score;
      bestCol = col;
    }
    beta = Math.min(beta, bestScore);
    if (alpha >= beta) break;
  }

  return { score: bestScore, col: bestCol };
}

function pickMinimaxMove() {
  const availableCols = getOrderedAvailableColumns();
  if (availableCols.length === 0) return -1;

  const winCol = findImmediateWin(AI_PLAYER);
  if (winCol !== -1) return winCol;

  const blockCol = findImmediateWin(HUMAN_PLAYER);
  if (blockCol !== -1) return blockCol;

  const searchDepth = AI_LEVELS[aiLevelIndex]?.depth ?? 5;
  const { col } = minimax(searchDepth, -Infinity, Infinity, true);
  return col !== -1 ? col : availableCols[0];
}

function scheduleAiMoveIfNeeded() {
  clearPendingAiMove();
  if (!isAiTurn()) return;

  boardEl.classList.add("is-locked");
  refreshColumnButtons();
  setHoveredColumn(null);

  aiTimeoutId = setTimeout(() => {
    aiTimeoutId = null;
    if (!isAiTurn()) return;
    const aiCol = pickMinimaxMove();
    if (aiCol !== -1) {
      handleColumnClick(aiCol, { fromHuman: false });
    }
  }, 340);
}

function handleColumnClick(col, { fromHuman = true } = {}) {
  if (gameOver) return;
  if (fromHuman && isAiTurn()) return;

  const row = findAvailableRow(col);
  if (row === -1) return;

  const movingPlayer = currentPlayer;
  board[row][col] = movingPlayer;
  moveHistory.push({ row, col, player: movingPlayer });
  placeTokenImage(row, col, movingPlayer, { animateDrop: true });
  playDropSound(movingPlayer);

  const winners = getWinningCells(row, col, movingPlayer);
  if (winners.length >= 4) {
    gameOver = true;
    winningCells = winners;
    scores[movingPlayer]++;
    updateScores();
    highlightWinners(winners);
    setStatus(`${getPlayerName(movingPlayer)} Wins!`, movingPlayer);
    playWinSound();
  } else if (board[0].every((cell) => cell !== null)) {
    gameOver = true;
    winningCells = [];
    scores.draws++;
    updateScores();
    setStatus("Draw Game", null);
    playDrawSound();
  } else {
    currentPlayer = movingPlayer === "red" ? "yellow" : "red";
    setStatus(`${getPlayerName(currentPlayer)}'s Turn`, currentPlayer);
  }

  syncToggleButtons();
  refreshColumnButtons();
  setHoveredColumn(fromHuman ? col : null);
  saveGameState();
  scheduleAiMoveIfNeeded();
}

function updateScores() {
  redWinsEl.textContent = scores.red;
  yellowWinsEl.textContent = scores.yellow;
  drawsEl.textContent = scores.draws;
}

function findAvailableRow(col) {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (!board[row][col]) return row;
  }
  return -1;
}

function placeTokenImage(row, col, player, { animateDrop = true } = {}) {
  const img = document.createElement("img");
  img.src = TOKEN_IMAGES[player];
  img.alt = `${capitalize(player)} token`;
  img.className = "token";
  img.style.left = `${(col * 100) / COLS}%`;
  img.style.top = `${(row * 100) / ROWS}%`;

  img.onerror = () => {
    img.removeAttribute("src");
    img.classList.add(player === "red" ? "is-fallback-red" : "is-fallback-yellow");
  };

  if (animateDrop) {
    img.style.transform = `translateY(-120%) scale(${TOKEN_SCALE})`;
    tokensLayerEl.appendChild(img);
    tokenElements[row][col] = img;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      img.style.transform = `translateY(0) scale(${TOKEN_SCALE})`;
    }));
  } else {
    img.style.transform = `translateY(0) scale(${TOKEN_SCALE})`;
    tokensLayerEl.appendChild(img);
    tokenElements[row][col] = img;
  }
}

function getWinningCells(row, col, player) {
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of directions) {
    const line = [[row, col]];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === player) {
        line.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= 4) return line;
  }
  return [];
}

function setStatus(text, player) {
  statusEl.textContent = text;
  turnDotEl.className = `turn-dot${player ? ` is-${player}` : ""}`;
}

boardEl.onmousemove = (event) => {
  if (isAiTurn()) {
    setHoveredColumn(null);
    return;
  }
  const rect = boardEl.getBoundingClientRect();
  const col = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
  setHoveredColumn(col >= 0 && col < COLS ? col : null);
};
boardEl.onmouseleave = () => setHoveredColumn(null);
boardEl.onclick = (event) => {
  if (isAiTurn()) return;
  const rect = boardEl.getBoundingClientRect();
  const col = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
  if (col >= 0 && col < COLS) handleColumnClick(col, { fromHuman: true });
};

document.onkeydown = (event) => {
  const tag = event.target?.tagName;
  if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA" || event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  if (event.key >= "1" && event.key <= "7") {
    handleColumnClick(Number(event.key) - 1, { fromHuman: true });
    return;
  }

  const key = event.key.toLowerCase();
  if (key === "r") {
    event.preventDefault();
    initGame({ alternateStarter: true });
  } else if (key === "z" && aiEnabled) {
    event.preventDefault();
    undoLastHumanCycle();
  }
};

const capitalize = (value) => value[0].toUpperCase() + value.slice(1);
const getPlayerName = (player) => {
  if (player === AI_PLAYER && aiEnabled) {
    return `Yellow (${AI_LEVELS[aiLevelIndex]?.label || "AI"})`;
  }
  return capitalize(player);
};

themeFormEl.onsubmit = (event) => event.preventDefault();
themeSelectEl.onchange = (event) => {
  applyTheme(event.target.value);
  playUiClickSound(true);
  saveGameState();
};

resetBtnEl.onclick = () => initGame({ alternateStarter: true });
undoBtnEl.onclick = undoLastHumanCycle;
aiToggleBtnEl.onclick = toggleAiMode;
aiLevelBtnEl.onclick = cycleAiLevel;
soundToggleBtnEl.onclick = toggleSoundMode;
resetScoreBtnEl.onclick = resetScores;

buildBoardHoles();
if (!loadGameState()) initGame({ alternateStarter: false });