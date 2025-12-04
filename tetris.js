// Canvas setup
const canvas = document.getElementById("tetris");
const context = canvas.getContext("2d");
context.scale(20, 20);

// UI elements
const menu = document.getElementById("menu");
const gameUI = document.getElementById("gameUI");
const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const pauseBtn = document.getElementById("pauseBtn");

// Sounds
const sMove = new Audio("sounds/move.wav");
const sRotate = new Audio("sounds/rotate.wav");
const sDrop = new Audio("sounds/drop.wav");
const sClear = new Audio("sounds/clear.wav");
const music = new Audio("sounds/theme.mp3");
music.loop = true;
music.volume = 0.4;

// Game variables
let dropCounter = 0;
let dropInterval = 800;
let lastTime = 0;
let paused = false;

// Arena + player
const arena = createMatrix(12, 20);
const player = {
  pos: { x: 0, y: 0 },
  matrix: null,
  score: 0,
};

// Tetromino Colors (keep them colored, not red/black)
const colors = [
  null, "#ff0", "#f80", "#08f", "#0ff", "#0f0", "#f00"
];

// Load high score
let highScore = localStorage.getItem("tetrisHighScore") || 0;
updateHighScore();

// Start button
document.getElementById("startBtn").onclick = () => {
  menu.classList.add("hidden");
  gameUI.classList.remove("hidden");
  music.play();
  playerReset();
  update();
};

// Pause button
pauseBtn.onclick = () => togglePause();

// Matrix factory
function createMatrix(w, h) {
  const m = [];
  while (h--) m.push(new Array(w).fill(0));
  return m;
}

// Tetromino pieces
function createPiece(type) {
  if (type === "T") return [[0,1,0],[1,1,1],[0,0,0]];
  if (type === "O") return [[1,1],[1,1]];
  if (type === "L") return [[0,2,0],[0,2,0],[0,2,2]];
  if (type === "J") return [[0,3,0],[0,3,0],[3,3,0]];
  if (type === "I") return [[0,4,0,0],[0,4,0,0],[0,4,0,0],[0,4,0,0]];
  if (type === "S") return [[0,5,5],[5,5,0],[0,0,0]];
  if (type === "Z") return [[6,6,0],[0,6,6],[0,0,0]];
}

// Draw matrix to canvas
function drawMatrix(matrix, offset, ghost = false) {
  matrix.forEach((row, y) => {
    row.forEach((v, x) => {
      if (v !== 0) {
        context.globalAlpha = ghost ? 0.15 : 1;
        context.fillStyle = colors[v];
        context.fillRect(x + offset.x, y + offset.y, 1, 1);
        context.globalAlpha = 1;
      }
    });
  });
}

// Draw everything
function draw() {
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  drawMatrix(arena, { x: 0, y: 0 });
  drawGhostPiece();
  drawMatrix(player.matrix, player.pos);
}

// Ghost piece logic
function drawGhostPiece() {
  let ghostY = player.pos.y;
  while (!collide(arena, { matrix: player.matrix, pos: {x:player.pos.x, y:ghostY+1}})) {
    ghostY++;
  }
  drawMatrix(player.matrix, { x: player.pos.x, y: ghostY }, true);
}

// Collision check
function collide(arena, p) {
  const m = p.matrix;
  const o = p.pos;
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (m[y][x] !== 0 &&
          (arena[y + o.y] &&
           arena[y + o.y][x + o.x]) !== 0) {
        return true;
      }
    }
  }
  return false;
}

// Merge piece to arena
function merge(arena, p) {
  p.matrix.forEach((row, y) => {
    row.forEach((v, x) => {
      if (v !== 0) arena[y + p.pos.y][x + p.pos.x] = v;
    });
  });
}

// Rotate piece
function rotate(matrix, dir) {
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < y; x++) {
      [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
    }
  }
  if (dir > 0) matrix.forEach(row => row.reverse());
  else matrix.reverse();
}

// Drop piece
function playerDrop(hard = false) {
  if (hard) sDrop.play();
  if (hard) {
    while (!collide(arena, player)) player.pos.y++;
    player.pos.y--;
  } else {
    player.pos.y++;
  }

  if (collide(arena, player)) {
    player.pos.y--;
    merge(arena, player);
    sweepArena();
    playerReset();
  }
  dropCounter = 0;
}

// Left/right move
function movePlayer(offset) {
  player.pos.x += offset;
  if (collide(arena, player)) player.pos.x -= offset;
  sMove.play();
}

// Clear lines
function sweepArena() {
  let rowCount = 1;
  outer: for (let y = arena.length - 1; y > 0; y--) {
    for (let x = 0; x < arena[y].length; x++) {
      if (arena[y][x] === 0) continue outer;
    }
    const row = arena.splice(y, 1)[0].fill(0);
    arena.unshift(row);
    player.score += rowCount * 100;
    rowCount *= 2;
    sClear.play();
  }
  updateScore();
}

// New piece
function playerReset() {
  const pieces = "TJLOSZI";
  player.matrix = createPiece(pieces[(Math.random()*pieces.length)|0]);
  player.pos.y = 0;
  player.pos.x = (arena[0].length / 2 | 0) -
                 (player.matrix[0].length / 2 | 0);

  if (collide(arena, player)) {
    arena.forEach(r => r.fill(0));
    music.pause(); 
    alert("Game Over!");
    if (player.score > highScore) {
      localStorage.setItem("tetrisHighScore", player.score);
      updateHighScore();
    }
    player.score = 0;
    music.currentTime = 0;
    music.play();
    updateScore();
  }
}

// Update loop
function update(time = 0) {
  if (paused) return;
  const dt = time - lastTime;
  lastTime = time;
  dropCounter += dt;
  if (dropCounter > dropInterval) playerDrop();
  draw();
  requestAnimationFrame(update);
}

// Score UI update
function updateScore() {
  scoreEl.textContent = "Score: " + player.score;
}

function updateHighScore() {
  highScoreEl.textContent = "High Score: " + highScore;
}

// Pause
function togglePause() {
  paused = !paused;
  if (!paused) update();
  else music.pause();
}

// Controls (Keyboard)
document.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") movePlayer(-1);
  else if (e.key === "ArrowRight") movePlayer(1);
  else if (e.key === "ArrowUp") { rotate(player.matrix, 1); sRotate.play(); }
  else if (e.key === " ") playerDrop(true);
  else if (e.key === "ArrowDown") playerDrop();
  else if (e.key === "p" || e.key === "Escape") togglePause();
});

// Mobile Controls
document.getElementById("leftBtn").onclick = () => movePlayer(-1);
document.getElementById("rightBtn").onclick = () => movePlayer(1);
document.getElementById("rotateBtn").onclick = () => { rotate(player.matrix, 1); sRotate.play(); }
document.getElementById("dropBtn").onclick = () => playerDrop(true);
