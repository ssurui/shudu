const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const levelSelect = document.querySelector("#levelSelect");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");
const resetButton = document.querySelector("#resetButton");
const scoreText = document.querySelector("#scoreText");
const bestText = document.querySelector("#bestText");
const speedText = document.querySelector("#speedText");
const snakeMessage = document.querySelector("#snakeMessage");
const dirButtons = document.querySelectorAll(".dir-button");

const levels = {
  easy: {
    label: "慢",
    cells: 12,
    tickMs: 230,
    wrap: true,
    walls: 0
  },
  medium: {
    label: "中",
    cells: 15,
    tickMs: 165,
    wrap: true,
    walls: 6
  },
  hard: {
    label: "快",
    cells: 18,
    tickMs: 115,
    wrap: false,
    walls: 12
  }
};

const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

let game = {
  level: "easy",
  cells: 12,
  cellSize: 50,
  snake: [],
  food: { x: 0, y: 0 },
  walls: [],
  direction: directions.right,
  nextDirection: directions.right,
  score: 0,
  best: Number(localStorage.getItem("kidSnakeBest") || 0),
  running: false,
  over: false,
  timerId: null
};

function setMessage(text, kind = "") {
  snakeMessage.textContent = text;
  snakeMessage.className = `message ${kind}`.trim();
}

function cellKey(cell) {
  return `${cell.x},${cell.y}`;
}

function sameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

function randomCell() {
  return {
    x: Math.floor(Math.random() * game.cells),
    y: Math.floor(Math.random() * game.cells)
  };
}

function isOccupied(cell, includeFood = false) {
  return (
    game.snake.some((part) => sameCell(part, cell)) ||
    game.walls.some((wall) => sameCell(wall, cell)) ||
    (includeFood && sameCell(game.food, cell))
  );
}

function placeFood() {
  let food = randomCell();
  while (isOccupied(food)) food = randomCell();
  game.food = food;
}

function buildWalls(count) {
  const walls = [];
  while (walls.length < count) {
    const wall = randomCell();
    const nearStart = wall.x < 5 && wall.y < 5;
    const used = walls.some((item) => sameCell(item, wall));
    if (!nearStart && !used && !isOccupied(wall, true)) walls.push(wall);
  }
  game.walls = walls;
}

function resetGame() {
  const settings = levels[levelSelect.value];
  const middle = Math.floor(settings.cells / 2);

  clearInterval(game.timerId);
  game = {
    ...game,
    level: levelSelect.value,
    cells: settings.cells,
    cellSize: canvas.width / settings.cells,
    snake: [
      { x: 3, y: middle },
      { x: 2, y: middle },
      { x: 1, y: middle }
    ],
    food: { x: 0, y: 0 },
    walls: [],
    direction: directions.right,
    nextDirection: directions.right,
    score: 0,
    running: false,
    over: false,
    timerId: null
  };

  buildWalls(settings.walls);
  placeFood();
  updateStats();
  setMessage("点开始，或者按方向键。");
  draw();
}

function updateStats() {
  scoreText.textContent = game.score;
  bestText.textContent = game.best;
  speedText.textContent = levels[game.level].label;
}

function startGame() {
  if (game.over) resetGame();
  if (game.running) return;

  game.running = true;
  setMessage("正在玩。用方向按钮或键盘方向键。", "success");
  game.timerId = setInterval(tick, levels[game.level].tickMs);
}

function pauseGame() {
  if (!game.running) return;
  game.running = false;
  clearInterval(game.timerId);
  setMessage("已暂停。");
}

function setDirection(name) {
  const next = directions[name];
  if (!next) return;

  const reversing = next.x + game.direction.x === 0 && next.y + game.direction.y === 0;
  if (!reversing) game.nextDirection = next;
  if (!game.running && !game.over) startGame();
}

function wrapPosition(head) {
  return {
    x: (head.x + game.cells) % game.cells,
    y: (head.y + game.cells) % game.cells
  };
}

function endGame(message) {
  game.running = false;
  game.over = true;
  clearInterval(game.timerId);
  setMessage(message, "warn");
  draw();
}

function tick() {
  const settings = levels[game.level];
  game.direction = game.nextDirection;

  let head = {
    x: game.snake[0].x + game.direction.x,
    y: game.snake[0].y + game.direction.y
  };

  if (settings.wrap) {
    head = wrapPosition(head);
  } else if (head.x < 0 || head.y < 0 || head.x >= game.cells || head.y >= game.cells) {
    endGame("碰到边界了。点新一局再试。");
    return;
  }

  if (game.walls.some((wall) => sameCell(wall, head))) {
    endGame("碰到积木墙了。点新一局再试。");
    return;
  }

  const willEat = sameCell(head, game.food);
  const body = willEat ? game.snake : game.snake.slice(0, -1);
  if (body.some((part) => sameCell(part, head))) {
    endGame("碰到自己了。点新一局再试。");
    return;
  }

  game.snake.unshift(head);

  if (willEat) {
    game.score += 1;
    if (game.score > game.best) {
      game.best = game.score;
      localStorage.setItem("kidSnakeBest", String(game.best));
    }
    placeFood();
  } else {
    game.snake.pop();
  }

  updateStats();
  draw();
}

function drawRoundedCell(cell, color, inset = 4) {
  const size = game.cellSize;
  const x = cell.x * size + inset;
  const y = cell.y * size + inset;
  const width = size - inset * 2;
  const radius = Math.max(6, size * 0.18);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, width, radius);
  ctx.fill();
}

function drawGrid() {
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#e8edf3";
  ctx.lineWidth = 1;
  for (let index = 1; index < game.cells; index += 1) {
    const point = index * game.cellSize;
    ctx.beginPath();
    ctx.moveTo(point, 0);
    ctx.lineTo(point, canvas.height);
    ctx.moveTo(0, point);
    ctx.lineTo(canvas.width, point);
    ctx.stroke();
  }
}

function drawFood() {
  const size = game.cellSize;
  const centerX = game.food.x * size + size / 2;
  const centerY = game.food.y * size + size / 2;

  ctx.fillStyle = "#e84f5f";
  ctx.beginPath();
  ctx.arc(centerX, centerY, size * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#23815c";
  ctx.beginPath();
  ctx.ellipse(centerX + size * 0.16, centerY - size * 0.24, size * 0.13, size * 0.07, -0.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnake() {
  game.snake.forEach((part, index) => {
    drawRoundedCell(part, index === 0 ? "#2f6fed" : "#4fbf8f", 4);
  });

  const head = game.snake[0];
  const size = game.cellSize;
  const eyeOffsetX = game.direction.x * size * 0.12;
  const eyeOffsetY = game.direction.y * size * 0.12;
  const eyeY = head.y * size + size * 0.38 + eyeOffsetY;
  const leftEyeX = head.x * size + size * 0.38 + eyeOffsetX;
  const rightEyeX = head.x * size + size * 0.62 + eyeOffsetX;

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(leftEyeX, eyeY, size * 0.055, 0, Math.PI * 2);
  ctx.arc(rightEyeX, eyeY, size * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  drawGrid();
  game.walls.forEach((wall) => drawRoundedCell(wall, "#64758c", 6));
  drawFood();
  drawSnake();

  if (!game.running && !game.over) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", pauseGame);
resetButton.addEventListener("click", resetGame);
levelSelect.addEventListener("change", resetGame);

dirButtons.forEach((button) => {
  button.addEventListener("click", () => setDirection(button.dataset.dir));
});

document.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right"
  };

  if (keyMap[event.key]) {
    event.preventDefault();
    setDirection(keyMap[event.key]);
  }

  if (event.key === " ") {
    event.preventDefault();
    if (game.running) pauseGame();
    else startGame();
  }
});

resetGame();
