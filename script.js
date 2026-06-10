// ─── Constants ───────────────────────────────────────────────────────────────

const WIN_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6],             // diagonals
];


// ─── State ───────────────────────────────────────────────────────────────────

let board      = Array(9).fill(null);  // null | 'X' | 'O'
let current    = 'X';                  // whose turn
let gameOver   = false;
let mode       = 'two';                // 'two' | 'ai'
let scores     = { X: 0, O: 0, D: 0 };


// ─── DOM refs ────────────────────────────────────────────────────────────────

const cells       = document.querySelectorAll('.cell');
const boardEl     = document.getElementById('board');
const statusText  = document.getElementById('statusText');
const statusInd   = document.getElementById('statusIndicator');
const scoreXEl    = document.getElementById('scoreXVal');
const scoreOEl    = document.getElementById('scoreOVal');
const scoreDrawEl = document.getElementById('scoreDrawVal');
const nameXEl     = document.getElementById('nameX');
const nameOEl     = document.getElementById('nameO');
const scoreXCard  = document.getElementById('scoreX');
const scoreOCard  = document.getElementById('scoreO');
const winLineSvg  = document.getElementById('winLineSvg');
const winLineEl   = document.getElementById('winLine');
const modeTwoBtn  = document.getElementById('modeTwo');
const modeAIBtn   = document.getElementById('modeAI');


// ─── Mode switching ───────────────────────────────────────────────────────────

function setMode(m) {
  mode = m;
  modeTwoBtn.classList.toggle('active', m === 'two');
  modeAIBtn.classList.toggle('active', m === 'ai');
  nameOEl.textContent = m === 'ai' ? 'Computer' : 'Player O';
  resetScores();
}


// ─── Game logic ───────────────────────────────────────────────────────────────

function checkWinner(b) {
  for (const combo of WIN_COMBOS) {
    const [a, c, d] = combo;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return { winner: b[a], combo };
    }
  }
  return null;
}

function isDraw(b) {
  return b.every(cell => cell !== null) && !checkWinner(b);
}


// ─── Minimax AI ───────────────────────────────────────────────────────────────

function minimax(b, isMaximising) {
  const result = checkWinner(b);
  if (result) return result.winner === 'O' ? 10 : -10;
  if (isDraw(b)) return 0;

  const scores = [];
  for (let i = 0; i < 9; i++) {
    if (b[i] !== null) continue;
    b[i] = isMaximising ? 'O' : 'X';
    scores.push(minimax(b, !isMaximising));
    b[i] = null;
  }

  return isMaximising ? Math.max(...scores) : Math.min(...scores);
}

function getBestMove(b) {
  let best = -Infinity;
  let move = -1;

  for (let i = 0; i < 9; i++) {
    if (b[i] !== null) continue;
    b[i] = 'O';
    const score = minimax(b, false);
    b[i] = null;
    if (score > best) { best = score; move = i; }
  }

  return move;
}


// ─── UI helpers ──────────────────────────────────────────────────────────────

function setStatus(msg, type = 'x') {
  statusText.textContent = msg;
  statusInd.className = 'status-indicator';
  if (type === 'o')    statusInd.classList.add('o-turn');
  if (type === 'win')  statusInd.classList.add('win');
  if (type === 'draw') statusInd.classList.add('draw');
}

function highlightTurnCard() {
  scoreXCard.classList.toggle('active-turn', current === 'X' && !gameOver);
  scoreOCard.classList.toggle('active-turn', current === 'O' && !gameOver);
}

function drawWinLine(combo) {
  const firstCell = cells[combo[0]];
  const lastCell  = cells[combo[2]];
  const boardRect = boardEl.getBoundingClientRect();

  const r1 = firstCell.getBoundingClientRect();
  const r2 = lastCell.getBoundingClientRect();

  // Center of first and last winning cell, relative to board
  const x1 = (r1.left + r1.width  / 2) - boardRect.left;
  const y1 = (r1.top  + r1.height / 2) - boardRect.top;
  const x2 = (r2.left + r2.width  / 2) - boardRect.left;
  const y2 = (r2.top  + r2.height / 2) - boardRect.top;

  const w = boardRect.width;
  const h = boardRect.height;

  // viewBox matches actual board pixels so coordinates are 1:1
  winLineSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  winLineEl.setAttribute('x1', x1);
  winLineEl.setAttribute('y1', y1);
  winLineEl.setAttribute('x2', x2);
  winLineEl.setAttribute('y2', y2);
  winLineEl.setAttribute('stroke-width', r1.width * 0.08);

  const winnerColor = current === 'X' ? 'var(--x-color)' : 'var(--o-color)';
  winLineEl.setAttribute('stroke', winnerColor);

  winLineSvg.classList.add('visible');
}

function clearWinLine() {
  winLineSvg.classList.remove('visible');
}

function renderBoard() {
  cells.forEach((cell, i) => {
    const val = board[i];
    cell.textContent = val || '';
    cell.className = 'cell';
    if (val) {
      cell.classList.add('taken', val.toLowerCase());
    }
  });
}

function updateScoreDisplay() {
  scoreXEl.textContent  = scores.X;
  scoreOEl.textContent  = scores.O;
  scoreDrawEl.textContent = scores.D;
}


// ─── Move handling ────────────────────────────────────────────────────────────

function placeMove(index) {
  if (board[index] || gameOver) return;

  board[index] = current;
  cells[index].textContent = current;
  cells[index].classList.add('taken', current.toLowerCase(), 'pop');

  const result = checkWinner(board);

  if (result) {
    gameOver = true;
    boardEl.classList.add('disabled');

    result.combo.forEach(i => cells[i].classList.add('winning'));
    drawWinLine(result.combo);

    scores[result.winner]++;
    updateScoreDisplay();

    const winnerName = result.winner === 'X'
      ? nameXEl.textContent
      : nameOEl.textContent;

    setStatus(`${winnerName} wins! 🎉`, 'win');
    scoreXCard.classList.remove('active-turn');
    scoreOCard.classList.remove('active-turn');
    return;
  }

  if (isDraw(board)) {
    gameOver = true;
    boardEl.classList.add('disabled');
    scores.D++;
    updateScoreDisplay();
    setStatus("It's a draw!", 'draw');
    scoreXCard.classList.remove('active-turn');
    scoreOCard.classList.remove('active-turn');
    return;
  }

  // switch turn
  current = current === 'X' ? 'O' : 'X';
  highlightTurnCard();

  const turnName = current === 'X' ? nameXEl.textContent : nameOEl.textContent;
  setStatus(`${turnName}'s turn`, current === 'O' ? 'o' : 'x');

  // AI move
  if (mode === 'ai' && current === 'O' && !gameOver) {
    boardEl.classList.add('disabled');
    setStatus('Computer thinking…', 'o');

    setTimeout(() => {
      const aiMove = getBestMove(board);
      boardEl.classList.remove('disabled');
      placeMove(aiMove);
    }, 420);
  }
}


// ─── Cell click listener ──────────────────────────────────────────────────────

cells.forEach(cell => {
  cell.addEventListener('click', () => {
    const index = parseInt(cell.dataset.index, 10);
    if (mode === 'ai' && current === 'O') return; // block clicks during AI turn
    placeMove(index);
  });
});


// ─── New game / reset ─────────────────────────────────────────────────────────

function newGame() {
  board    = Array(9).fill(null);
  current  = 'X';
  gameOver = false;

  renderBoard();
  clearWinLine();
  boardEl.classList.remove('disabled');

  setStatus(`${nameXEl.textContent}'s turn`, 'x');
  highlightTurnCard();
}

function resetScores() {
  scores = { X: 0, O: 0, D: 0 };
  updateScoreDisplay();
  newGame();
}


// ─── Init ─────────────────────────────────────────────────────────────────────

updateScoreDisplay();
highlightTurnCard();
setStatus("Player X's turn", 'x');