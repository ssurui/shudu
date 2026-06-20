const mazeBoard = document.querySelector("#mazeBoard");
const mazeLevelSelect = document.querySelector("#mazeLevelSelect");
const hintPathButton = document.querySelector("#hintPathButton");
const newMazeButton = document.querySelector("#newMazeButton");
const mazeStarText = document.querySelector("#mazeStarText");
const moveText = document.querySelector("#moveText");
const targetText = document.querySelector("#targetText");
const mazeMessage = document.querySelector("#mazeMessage");
const mazeDirButtons = document.querySelectorAll(".maze-dir");

const levels = {
  easy: { size: 11, extraOpenings: 7, hints: 4 },
  medium: { size: 15, extraOpenings: 12, hints: 3 },
  hard: { size: 19, extraOpenings: 18, hints: 2 }
};

const directions = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 }
};

let game = {
  level: "easy",
  size: 11,
  grid: [],
  player: { row: 1, col: 1 },
  start: { row: 1, col: 1 },
  goal: { row: 9, col: 9 },
  visited: new Set(),
  path: [],
  hintCells: new Set(),
  moves: 0,
  stars: 0,
  hintsLeft: 4,
  complete: false
};

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function keyOf(cell) {
  return `${cell.row},${cell.col}`;
}

function sameCell(a, b) {
  return a.row === b.row && a.col === b.col;
}

function inBounds(row, col, size) {
  return row > 0 && col > 0 && row < size - 1 && col < size - 1;
}

function setMessage(text, kind = "") {
  mazeMessage.textContent = text;
  mazeMessage.className = `message ${kind}`.trim();
}

function createMaze(size, extraOpenings) {
  const grid = Array.from({ length: size }, () => Array.from({ length: size }, () => 1));
  const stack = [{ row: 1, col: 1 }];
  grid[1][1] = 0;

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbors = shuffle(Object.values(directions))
      .map((dir) => ({
        row: current.row + dir.row * 2,
        col: current.col + dir.col * 2,
        wallRow: current.row + dir.row,
        wallCol: current.col + dir.col
      }))
      .filter((next) => inBounds(next.row, next.col, size) && grid[next.row][next.col] === 1);

    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }

    const next = neighbors[0];
    grid[next.wallRow][next.wallCol] = 0;
    grid[next.row][next.col] = 0;
    stack.push({ row: next.row, col: next.col });
  }

  let opened = 0;
  const candidates = shuffle(Array.from({ length: size * size }, (_, index) => ({
    row: Math.floor(index / size),
    col: index % size
  })));

  for (const cell of candidates) {
    if (opened >= extraOpenings) break;
    if (!inBounds(cell.row, cell.col, size) || grid[cell.row][cell.col] === 0) continue;

    const openNeighbors = Object.values(directions).filter((dir) => {
      const row = cell.row + dir.row;
      const col = cell.col + dir.col;
      return inBounds(row, col, size) && grid[row][col] === 0;
    }).length;

    if (openNeighbors >= 2) {
      grid[cell.row][cell.col] = 0;
      opened += 1;
    }
  }

  return grid;
}

function findPath(grid, start, goal) {
  const queue = [start];
  const previous = new Map([[keyOf(start), null]]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (sameCell(current, goal)) break;

    for (const dir of Object.values(directions)) {
      const next = { row: current.row + dir.row, col: current.col + dir.col };
      const key = keyOf(next);
      if (
        next.row < 0 ||
        next.col < 0 ||
        next.row >= grid.length ||
        next.col >= grid.length ||
        grid[next.row][next.col] === 1 ||
        previous.has(key)
      ) {
        continue;
      }
      previous.set(key, current);
      queue.push(next);
    }
  }

  const path = [];
  let cursor = goal;
  while (cursor) {
    path.push(cursor);
    cursor = previous.get(keyOf(cursor));
  }
  return path.reverse();
}

function renderMaze() {
  mazeBoard.style.gridTemplateColumns = `repeat(${game.size}, 1fr)`;
  mazeBoard.innerHTML = "";

  for (let row = 0; row < game.size; row += 1) {
    for (let col = 0; col < game.size; col += 1) {
      const cell = document.createElement("div");
      const point = { row, col };
      cell.className = game.grid[row][col] === 1 ? "maze-cell wall" : "maze-cell path";
      if (game.visited.has(keyOf(point))) cell.classList.add("visited");
      if (game.hintCells.has(keyOf(point))) cell.classList.add("hint");
      if (sameCell(point, game.start)) cell.classList.add("start");
      if (sameCell(point, game.goal)) cell.classList.add("goal");
      if (sameCell(point, game.player)) cell.classList.add("player");
      mazeBoard.appendChild(cell);
    }
  }
}

function updateStats() {
  mazeStarText.textContent = game.stars;
  moveText.textContent = game.moves;
  targetText.textContent = game.path.length ? game.path.length - 1 : "--";
}

function startMaze() {
  const settings = levels[mazeLevelSelect.value];
  const start = { row: 1, col: 1 };
  const goal = { row: settings.size - 2, col: settings.size - 2 };
  const grid = createMaze(settings.size, settings.extraOpenings);
  grid[start.row][start.col] = 0;
  grid[goal.row][goal.col] = 0;

  game = {
    level: mazeLevelSelect.value,
    size: settings.size,
    grid,
    player: { ...start },
    start,
    goal,
    visited: new Set([keyOf(start)]),
    path: findPath(grid, start, goal),
    hintCells: new Set(),
    moves: 0,
    stars: 0,
    hintsLeft: settings.hints,
    complete: false
  };

  setMessage("从小蓝点出发，走到小旗子。");
  updateStats();
  renderMaze();
}

function movePlayer(name) {
  if (game.complete) return;

  const dir = directions[name];
  if (!dir) return;

  const next = {
    row: game.player.row + dir.row,
    col: game.player.col + dir.col
  };

  if (
    next.row < 0 ||
    next.col < 0 ||
    next.row >= game.size ||
    next.col >= game.size ||
    game.grid[next.row][next.col] === 1
  ) {
    setMessage("这里是墙，换个方向试试。", "warn");
    return;
  }

  game.player = next;
  game.moves += 1;
  game.visited.add(keyOf(next));
  game.hintCells.delete(keyOf(next));

  if (sameCell(next, game.goal)) {
    game.complete = true;
    const extra = game.moves <= game.path.length + 4 ? 2 : 1;
    game.stars += extra;
    setMessage(`到达终点了。用了 ${game.moves} 步。`, "success");
  } else {
    setMessage("走得不错，继续找小旗子。");
  }

  updateStats();
  renderMaze();
}

function showHint() {
  if (game.complete) return;
  if (game.hintsLeft <= 0) {
    setMessage("提示用完了，沿着走过的浅蓝路慢慢找。", "warn");
    return;
  }

  const pathFromHere = findPath(game.grid, game.player, game.goal);
  game.hintCells = new Set(pathFromHere.slice(0, 5).map(keyOf));
  game.hintsLeft -= 1;
  setMessage(`黄色格子是提示，还剩 ${game.hintsLeft} 次提示。`, "success");
  renderMaze();
}

mazeLevelSelect.addEventListener("change", startMaze);
newMazeButton.addEventListener("click", startMaze);
hintPathButton.addEventListener("click", showHint);

mazeDirButtons.forEach((button) => {
  button.addEventListener("click", () => movePlayer(button.dataset.dir));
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
    movePlayer(keyMap[event.key]);
  }
});

startMaze();
