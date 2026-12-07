const ROWS = 6;
const COLS = 7;
const TOKEN_SCALE = 1.15;
const STORAGE_KEY = "connect4_saved_state_v1";
const TOKEN_IMAGES = {
  red: "images/Connect4Red.jpg",
  yellow: "images/Connect4Blue.jpeg", // update if your yellow file has a different name/extension
};

const statusEl = document.getElementById("status");
const turnDotEl = document.getElementById("turn-dot");
const boardEl = document.getElementById("board-container");
const tokensLayerEl = document.getElementById("tokens-layer");
const columnControlsEl = document.getElementById("column-controls");
const resetBtnEl = document.getElementById("reset-btn");
const resetScoreBtnEl = document.getElementById("reset-score-btn");
const slotMaskEl = document.getElementById("slot-holes");
const redWinsEl = document.getElementById("red-wins");
const yellowWinsEl = document.getElementById("yellow-wins");
const drawsEl = document.getElementById("draws");

const highlightEl = document.createElement("div");
highlightEl.className = "col-highlight";
boardEl.prepend(highlightEl);

let board, tokenElements, currentPlayer, gameOver, winningCells;
let scores = { red: 0, yellow: 0, draws: 0 };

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
      currentPlayer,
      gameOver,
      winningCells,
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
    if (!Array.isArray(saved.board) || saved.board.length !== ROWS) return false;

    board = saved.board;
    tokenElements = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    currentPlayer = saved.currentPlayer === "yellow" ? "yellow" : "red";
    gameOver = Boolean(saved.gameOver);
    winningCells = Array.isArray(saved.winningCells) ? saved.winningCells : [];
    scores = {
      red: Number(saved.scores?.red) || 0,
      yellow: Number(saved.scores?.yellow) || 0,
      draws: Number(saved.scores?.draws) || 0,
    };

    tokensLayerEl.innerHTML = "";
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = board[r][c];
        if (cell === "red" || cell === "yellow") {
          placeTokenImage(r, c, cell, { animateDrop: false });
        }
      }
    }

    if (gameOver && winningCells.length >= 4) {
      highlightWinners(winningCells);
      setStatus(`${capitalize(currentPlayer)} Wins!`, currentPlayer);
    } else if (gameOver) {
      setStatus("Draw Game", null);
    } else {
      setStatus(`${capitalize(currentPlayer)}'s Turn`, currentPlayer);
    }

    updateScores();
    renderColumnButtons();
    setHoveredColumn(null);
    return true;
  } catch (err) {
    console.warn("Could not load saved game state:", err);
    return false;
  }
}

function initGame() {
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  tokenElements = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  currentPlayer = "red";
  gameOver = false;
  winningCells = [];
  tokensLayerEl.innerHTML = "";
  updateScores();
  setStatus(`${capitalize(currentPlayer)}'s Turn`, currentPlayer);
  renderColumnButtons();
  setHoveredColumn(null);
  saveGameState();
}

function resetScores() {
  scores = { red: 0, yellow: 0, draws: 0 };
  updateScores();
  saveGameState();
}

function renderColumnButtons() {
  columnControlsEl.innerHTML = "";
  for (let col = 0; col < COLS; col++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "col-btn";
    btn.textContent = `↓ ${col + 1}`;
    btn.ariaLabel = `Drop in column ${col + 1}`;
    btn.onmouseenter = () => setHoveredColumn(col);
    btn.onmouseleave = () => setHoveredColumn(null);
    btn.onclick = () => handleColumnClick(col);
    columnControlsEl.appendChild(btn);
  }
  refreshColumnButtons();
}

function refreshColumnButtons() {
  [...columnControlsEl.children].forEach((btn, col) => {
    btn.disabled = gameOver || board[0][col] !== null;
  });
}

function setHoveredColumn(col) {
  const buttons = [...columnControlsEl.children];
  buttons.forEach((b, i) => b.classList.toggle("is-active", i === col));

  if (col === null || gameOver || board[0][col] !== null) {
    highlightEl.classList.remove("is-visible");
    return;
  }

  highlightEl.style.left = `${(col * 100) / COLS}%`;
  highlightEl.classList.add("is-visible");
}

function highlightWinners(cells) {
  cells.forEach(([r, c]) => {
    const el = tokenElements[r]?.[c];
    if (el) {
      el.classList.add("is-winner");
      el.style.transform = `translateY(0) scale(${TOKEN_SCALE * 1.06})`;
    }
  });
}

function handleColumnClick(col) {
  if (gameOver) return;
  const row = findAvailableRow(col);
  if (row === -1) return;

  board[row][col] = currentPlayer;
  placeTokenImage(row, col, currentPlayer, { animateDrop: true });

  const winners = getWinningCells(row, col, currentPlayer);
  if (winners.length >= 4) {
    gameOver = true;
    winningCells = winners;
    scores[currentPlayer]++;
    updateScores();
    highlightWinners(winners);
    setStatus(`${capitalize(currentPlayer)} Wins!`, currentPlayer);
  } else if (board[0].every((cell) => cell !== null)) {
    gameOver = true;
    winningCells = [];
    scores.draws++;
    updateScores();
    setStatus("Draw Game", null);
  } else {
    currentPlayer = currentPlayer === "red" ? "yellow" : "red";
    setStatus(`${capitalize(currentPlayer)}'s Turn`, currentPlayer);
  }

  refreshColumnButtons();
  setHoveredColumn(col);
  saveGameState();
}

function updateScores() {
  redWinsEl.textContent = scores.red;
  yellowWinsEl.textContent = scores.yellow;
  drawsEl.textContent = scores.draws;
}

function findAvailableRow(col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (!board[r][col]) return r;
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
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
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

boardEl.onmousemove = (e) => {
  const rect = boardEl.getBoundingClientRect();
  const col = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
  setHoveredColumn(col >= 0 && col < COLS ? col : null);
};
boardEl.onmouseleave = () => setHoveredColumn(null);
boardEl.onclick = (e) => {
  const rect = boardEl.getBoundingClientRect();
  const col = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
  if (col >= 0 && col < COLS) handleColumnClick(col);
};

document.onkeydown = (e) => {
  if (e.key >= "1" && e.key <= "7") handleColumnClick(Number(e.key) - 1);
};

const capitalize = (s) => s[0].toUpperCase() + s.slice(1);

resetBtnEl.onclick = initGame;
resetScoreBtnEl.onclick = resetScores;
buildBoardHoles();
if (!loadGameState()) {
  initGame();
}