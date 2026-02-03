const COLS = 7;
const ROWS = 6;
const CELL_SIZE = 80;
const AI_DEPTH = 7;

let board;
let currentPlayer = 1; // 1 = red (human), 2 = yellow (AI or human)
let gameOver = false;
let winner = 0;
let gameMode = 0; // 0 = 2 player, 1 = minimax, 2 = alpha-beta, 3 = compare
let aiThinking = false;
let minimaxRunning = false;
let pendingTimeout = null;

// AI stats
let minimaxStats = {
  nodesExplored: 0,
  columnScores: [],
  bestCol: -1,
  timeMs: 0
};

let alphaBetaStats = {
  nodesExplored: 0,
  columnScores: [],
  bestCol: -1,
  prunedBranches: 0,
  timeMs: 0
};

function setup() {
  createCanvas(COLS * CELL_SIZE, ROWS * CELL_SIZE + 220);
  board = Array(ROWS).fill().map(() => Array(COLS).fill(0));

  // Create mode selector
  let select = createSelect();
  select.position(width / 2 - 80, ROWS * CELL_SIZE + 65);
  select.option('2 Player', 0);
  select.option('vs AI (Minimax)', 1);
  select.option('vs AI (Alpha-Beta)', 2);
  select.option('vs AI (Compare Both)', 3);
  select.changed(() => {
    gameMode = parseInt(select.value());
    resetGame();
  });
}

function draw() {
  background(0, 100, 200);

  // Draw board
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let x = c * CELL_SIZE + CELL_SIZE / 2;
      let y = r * CELL_SIZE + CELL_SIZE / 2;

      if (board[r][c] === 0) {
        fill(255);
      } else if (board[r][c] === 1) {
        fill(255, 0, 0);
      } else {
        fill(255, 255, 0);
      }

      circle(x, y, CELL_SIZE - 10);
    }
  }

  // Draw column scores if AI mode
  let activeStats = gameMode === 1 ? minimaxStats : alphaBetaStats;
  if (gameMode > 0 && activeStats.columnScores.length > 0) {
    textSize(12);
    textAlign(CENTER);
    for (let c = 0; c < COLS; c++) {
      let score = activeStats.columnScores[c];
      let x = c * CELL_SIZE + CELL_SIZE / 2;

      if (c === activeStats.bestCol) {
        fill(0, 255, 0);
      } else if (score === null) {
        fill(150);
      } else {
        fill(255);
      }

      let scoreText = score === null ? "X" : score.toString();
      text(scoreText, x, ROWS * CELL_SIZE - 5);
    }
  }

  // Status text
  fill(255);
  textSize(20);
  textAlign(CENTER);
  let statusY = ROWS * CELL_SIZE + 30;

  if (gameOver) {
    if (winner === 0) {
      text("Draw! Click to restart", width / 2, statusY);
    } else {
      text((winner === 1 ? "Red" : "Yellow") + " wins! Click to restart", width / 2, statusY);
    }
  } else if (aiThinking) {
    if (minimaxRunning) {
      text("Waiting for Minimax...", width / 2, statusY);
    } else {
      text("AI thinking...", width / 2, statusY);
    }
  } else {
    text((currentPlayer === 1 ? "Red" : "Yellow") + "'s turn", width / 2, statusY);
  }

  // Draw AI stats
  if (gameMode > 0 && (minimaxStats.nodesExplored > 0 || alphaBetaStats.nodesExplored > 0)) {
    drawAIStats();
  }
}

function drawAIStats() {
  fill(255);
  textSize(12);
  let y = ROWS * CELL_SIZE + 100;

  if (gameMode === 3) {
    // Compare mode - show both side by side
    drawCompareStats(y);
  } else if (gameMode === 1) {
    drawSingleStats(minimaxStats, "Minimax", 10, y);
  } else if (gameMode === 2) {
    drawSingleStats(alphaBetaStats, "Alpha-Beta", 10, y, true);
  }
}

function drawSingleStats(stats, name, x, y, showPruned = false) {
  textAlign(LEFT);
  text(`Algorithm: ${name} (depth ${AI_DEPTH})`, x, y);
  text(`Nodes explored: ${stats.nodesExplored.toLocaleString()}`, x, y + 15);
  text(`Time: ${stats.timeMs}ms`, x, y + 30);

  if (showPruned) {
    text(`Branches pruned: ${stats.prunedBranches.toLocaleString()}`, x, y + 45);
  }

  textAlign(RIGHT);
  text("Column scores shown on board", width - 10, y);
  text("(green = chosen, X = full)", width - 10, y + 15);
}

function drawCompareStats(y) {
  let midX = width / 2;

  // Headers
  textAlign(CENTER);
  fill(255, 150, 150);
  text("MINIMAX", midX / 2, y);
  fill(150, 255, 150);
  text("ALPHA-BETA", midX + midX / 2, y);

  // Divider line
  stroke(255);
  line(midX, y + 5, midX, y + 95);
  noStroke();

  // Stats
  fill(255);
  textAlign(LEFT);
  let leftX = 10;
  let rightX = midX + 10;

  // Minimax stats
  if (minimaxRunning) {
    fill(255, 255, 0);
    text("Computing...", leftX, y + 20);
    fill(255);
  } else {
    text(`Nodes: ${minimaxStats.nodesExplored.toLocaleString()}`, leftX, y + 20);
    text(`Time: ${minimaxStats.timeMs}ms`, leftX, y + 35);
    text(`Best col: ${minimaxStats.bestCol}`, leftX, y + 50);
  }

  // Alpha-beta stats
  text(`Nodes: ${alphaBetaStats.nodesExplored.toLocaleString()}`, rightX, y + 20);
  text(`Time: ${alphaBetaStats.timeMs}ms`, rightX, y + 35);
  text(`Pruned: ${alphaBetaStats.prunedBranches.toLocaleString()}`, rightX, y + 50);
  text(`Best col: ${alphaBetaStats.bestCol}`, rightX, y + 65);

  // Comparison summary
  if (!minimaxRunning && minimaxStats.nodesExplored > 0 && alphaBetaStats.nodesExplored > 0) {
    let nodeReduction = ((1 - alphaBetaStats.nodesExplored / minimaxStats.nodesExplored) * 100).toFixed(1);
    let timeReduction = minimaxStats.timeMs > 0
      ? ((1 - alphaBetaStats.timeMs / minimaxStats.timeMs) * 100).toFixed(1)
      : 0;
    let sameChoice = minimaxStats.bestCol === alphaBetaStats.bestCol ? "Yes" : "No";

    fill(0, 255, 255);
    textAlign(CENTER);
    text(`Alpha-Beta saves ${nodeReduction}% nodes, ${timeReduction}% time | Same move: ${sameChoice}`, width / 2, y + 90);
  }
}

function mousePressed() {
  if (mouseY > ROWS * CELL_SIZE) return;

  if (gameOver) {
    resetGame();
    return;
  }

  if (aiThinking) return;
  if (gameMode > 0 && currentPlayer === 2) return;

  let col = floor(mouseX / CELL_SIZE);
  if (col < 0 || col >= COLS) return;

  if (makeMove(col)) {
    if (!gameOver && gameMode > 0 && currentPlayer === 2) {
      aiThinking = true;
      pendingTimeout = setTimeout(aiMove, 100);
    }
  }
}

function resetGame() {
  // Cancel any pending AI operations
  if (pendingTimeout) {
    clearTimeout(pendingTimeout);
    pendingTimeout = null;
  }

  board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
  currentPlayer = 1;
  gameOver = false;
  winner = 0;
  aiThinking = false;
  minimaxRunning = false;
  minimaxStats = { nodesExplored: 0, columnScores: [], bestCol: -1, timeMs: 0 };
  alphaBetaStats = { nodesExplored: 0, columnScores: [], bestCol: -1, prunedBranches: 0, timeMs: 0 };
}

function makeMove(col) {
  let row = getLowestRow(board, col);
  if (row === -1) return false;

  board[row][col] = currentPlayer;

  if (checkWin(board, row, col)) {
    gameOver = true;
    winner = currentPlayer;
  } else if (isBoardFull(board)) {
    gameOver = true;
    winner = 0;
  } else {
    currentPlayer = currentPlayer === 1 ? 2 : 1;
  }
  return true;
}

function getLowestRow(b, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (b[r][col] === 0) return r;
  }
  return -1;
}

function aiMove() {
  let bestCol;

  if (gameMode === 1) {
    // Minimax only
    minimaxStats = { nodesExplored: 0, columnScores: [], bestCol: -1, timeMs: 0 };
    let startTime = performance.now();
    bestCol = minimaxMove(board, AI_DEPTH, 2, minimaxStats);
    minimaxStats.timeMs = Math.round(performance.now() - startTime);
    minimaxStats.bestCol = bestCol;
    makeMove(bestCol);
    aiThinking = false;
  } else if (gameMode === 2) {
    // Alpha-beta only
    alphaBetaStats = { nodesExplored: 0, columnScores: [], bestCol: -1, prunedBranches: 0, timeMs: 0 };
    let startTime = performance.now();
    bestCol = alphaBetaMove(board, AI_DEPTH, 2, alphaBetaStats);
    alphaBetaStats.timeMs = Math.round(performance.now() - startTime);
    alphaBetaStats.bestCol = bestCol;
    makeMove(bestCol);
    aiThinking = false;
  } else if (gameMode === 3) {
    // Compare mode - run alpha-beta first (faster), show results, then run minimax
    minimaxStats = { nodesExplored: 0, columnScores: [], bestCol: -1, timeMs: 0 };
    alphaBetaStats = { nodesExplored: 0, columnScores: [], bestCol: -1, prunedBranches: 0, timeMs: 0 };

    // Store board state before any move
    let boardForComparison = copyBoard(board);

    // Run alpha-beta first (faster)
    let startTime = performance.now();
    let abCol = alphaBetaMove(board, AI_DEPTH, 2, alphaBetaStats);
    alphaBetaStats.timeMs = Math.round(performance.now() - startTime);
    alphaBetaStats.bestCol = abCol;

    // Start minimax in background, keep blocking until done
    minimaxRunning = true;

    pendingTimeout = setTimeout(() => {
      // Check if game was reset while waiting
      if (!minimaxRunning) return;

      startTime = performance.now();
      let minimaxCol = minimaxMove(boardForComparison, AI_DEPTH, 2, minimaxStats);
      minimaxStats.timeMs = Math.round(performance.now() - startTime);
      minimaxStats.bestCol = minimaxCol;
      minimaxRunning = false;

      // Now make the move and allow next turn
      makeMove(abCol);
      aiThinking = false;
      pendingTimeout = null;
    }, 10);
  }
}

// ============ MINIMAX ============
function minimaxMove(b, depth, player, stats) {
  let bestScore = -Infinity;
  let bestCol = 3;
  let scores = [];

  for (let c = 0; c < COLS; c++) {
    let r = getLowestRow(b, c);
    if (r === -1) {
      scores.push(null);
      continue;
    }

    let newBoard = copyBoard(b);
    newBoard[r][c] = player;
    stats.nodesExplored++;

    let score = minimax(newBoard, depth - 1, false, r, c, stats);
    scores.push(score);

    if (score > bestScore) {
      bestScore = score;
      bestCol = c;
    }
  }

  stats.columnScores = scores;
  return bestCol;
}

function minimax(b, depth, isMaximizing, lastRow, lastCol, stats) {
  stats.nodesExplored++;
  let lastPlayer = b[lastRow][lastCol];

  if (checkWin(b, lastRow, lastCol)) {
    return lastPlayer === 2 ? 1000 + depth : -1000 - depth;
  }
  if (isBoardFull(b) || depth === 0) {
    return evaluateBoard(b);
  }

  if (isMaximizing) {
    let maxScore = -Infinity;
    for (let c = 0; c < COLS; c++) {
      let r = getLowestRow(b, c);
      if (r === -1) continue;

      let newBoard = copyBoard(b);
      newBoard[r][c] = 2;
      maxScore = max(maxScore, minimax(newBoard, depth - 1, false, r, c, stats));
    }
    return maxScore;
  } else {
    let minScore = Infinity;
    for (let c = 0; c < COLS; c++) {
      let r = getLowestRow(b, c);
      if (r === -1) continue;

      let newBoard = copyBoard(b);
      newBoard[r][c] = 1;
      minScore = min(minScore, minimax(newBoard, depth - 1, true, r, c, stats));
    }
    return minScore;
  }
}

// ============ MINIMAX WITH ALPHA-BETA PRUNING ============
function alphaBetaMove(b, depth, player, stats) {
  let bestScore = -Infinity;
  let bestCol = 3;
  let scores = [];

  for (let c = 0; c < COLS; c++) {
    let r = getLowestRow(b, c);
    if (r === -1) {
      scores.push(null);
      continue;
    }

    let newBoard = copyBoard(b);
    newBoard[r][c] = player;
    stats.nodesExplored++;

    let score = alphaBeta(newBoard, depth - 1, -Infinity, Infinity, false, r, c, stats);
    scores.push(score);

    if (score > bestScore) {
      bestScore = score;
      bestCol = c;
    }
  }

  stats.columnScores = scores;
  return bestCol;
}

function alphaBeta(b, depth, alpha, beta, isMaximizing, lastRow, lastCol, stats) {
  stats.nodesExplored++;
  let lastPlayer = b[lastRow][lastCol];

  if (checkWin(b, lastRow, lastCol)) {
    return lastPlayer === 2 ? 1000 + depth : -1000 - depth;
  }
  if (isBoardFull(b) || depth === 0) {
    return evaluateBoard(b);
  }

  if (isMaximizing) {
    let maxScore = -Infinity;
    for (let c = 0; c < COLS; c++) {
      let r = getLowestRow(b, c);
      if (r === -1) continue;

      let newBoard = copyBoard(b);
      newBoard[r][c] = 2;
      maxScore = max(maxScore, alphaBeta(newBoard, depth - 1, alpha, beta, false, r, c, stats));
      alpha = max(alpha, maxScore);
      if (beta <= alpha) {
        stats.prunedBranches++;
        break;
      }
    }
    return maxScore;
  } else {
    let minScore = Infinity;
    for (let c = 0; c < COLS; c++) {
      let r = getLowestRow(b, c);
      if (r === -1) continue;

      let newBoard = copyBoard(b);
      newBoard[r][c] = 1;
      minScore = min(minScore, alphaBeta(newBoard, depth - 1, alpha, beta, true, r, c, stats));
      beta = min(beta, minScore);
      if (beta <= alpha) {
        stats.prunedBranches++;
        break;
      }
    }
    return minScore;
  }
}

// ============ EVALUATION & HELPERS ============
function evaluateBoard(b) {
  let score = 0;

  // Prefer center column
  for (let r = 0; r < ROWS; r++) {
    if (b[r][3] === 2) score += 3;
    if (b[r][3] === 1) score -= 3;
  }

  // Evaluate all windows of 4
  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      score += evaluateWindow([b[r][c], b[r][c+1], b[r][c+2], b[r][c+3]]);
    }
  }
  // Vertical
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS; c++) {
      score += evaluateWindow([b[r][c], b[r+1][c], b[r+2][c], b[r+3][c]]);
    }
  }
  // Diagonal down-right
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      score += evaluateWindow([b[r][c], b[r+1][c+1], b[r+2][c+2], b[r+3][c+3]]);
    }
  }
  // Diagonal down-left
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 3; c < COLS; c++) {
      score += evaluateWindow([b[r][c], b[r+1][c-1], b[r+2][c-2], b[r+3][c-3]]);
    }
  }

  return score;
}

function evaluateWindow(window) {
  let ai = window.filter(x => x === 2).length;
  let human = window.filter(x => x === 1).length;
  let empty = window.filter(x => x === 0).length;

  if (ai === 4) return 100;
  if (ai === 3 && empty === 1) return 5;
  if (ai === 2 && empty === 2) return 2;
  if (human === 3 && empty === 1) return -4;
  if (human === 4) return -100;
  return 0;
}

function copyBoard(b) {
  return b.map(row => [...row]);
}

function checkWin(b, row, col) {
  let player = b[row][col];
  if (player === 0) return false;

  let directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (let [dr, dc] of directions) {
    let count = 1;
    for (let i = 1; i < 4; i++) {
      let r = row + dr * i, c = col + dc * i;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || b[r][c] !== player) break;
      count++;
    }
    for (let i = 1; i < 4; i++) {
      let r = row - dr * i, c = col - dc * i;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || b[r][c] !== player) break;
      count++;
    }
    if (count >= 4) return true;
  }
  return false;
}

function isBoardFull(b) {
  for (let c = 0; c < COLS; c++) {
    if (b[0][c] === 0) return false;
  }
  return true;
}
