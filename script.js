const boardEl = document.querySelector("#board");
const numberPadEl = document.querySelector("#numberPad");
const sizeSelect = document.querySelector("#sizeSelect");
const difficultySelect = document.querySelector("#difficultySelect");
const newGameButton = document.querySelector("#newGameButton");
const eraseButton = document.querySelector("#eraseButton");
const hintButton = document.querySelector("#hintButton");
const checkButton = document.querySelector("#checkButton");
const hintCountEl = document.querySelector("#hintCount");
const messageBox = document.querySelector("#messageBox");
const progressText = document.querySelector("#progressText");
const timeText = document.querySelector("#timeText");
const mistakeText = document.querySelector("#mistakeText");

const profiles = {
  4: {
    boxRows: 2,
    boxCols: 2,
    removals: { easy: 5, medium: 7, hard: 9 },
    hints: { easy: 4, medium: 3, hard: 2 }
  },
  6: {
    boxRows: 2,
    boxCols: 3,
    removals: { easy: 12, medium: 18, hard: 24 },
    hints: { easy: 5, medium: 4, hard: 3 }
  },
  9: {
    boxRows: 3,
    boxCols: 3,
    removals: { easy: 36, medium: 44, hard: 52 },
    hints: { easy: 6, medium: 4, hard: 3 }
  }
};

let state = {
  size: 6,
  difficulty: "easy",
  solution: [],
  puzzle: [],
  values: [],
  given: [],
  selected: null,
  mistakes: 0,
  hintsLeft: 0,
  startedAt: Date.now(),
  timerId: null,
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

function pattern(row, col, size, boxRows, boxCols) {
  return (boxCols * (row % boxRows) + Math.floor(row / boxRows) + col) % size;
}

function bandedOrder(size, groupSize) {
  const groups = shuffle(Array.from({ length: size / groupSize }, (_, index) => index));
  return groups.flatMap((group) =>
    shuffle(Array.from({ length: groupSize }, (_, index) => group * groupSize + index))
  );
}

function createSolution(size) {
  const { boxRows, boxCols } = profiles[size];
  const rows = bandedOrder(size, boxRows);
  const cols = bandedOrder(size, boxCols);
  const nums = shuffle(Array.from({ length: size }, (_, index) => index + 1));

  return rows.map((row) =>
    cols.map((col) => nums[pattern(row, col, size, boxRows, boxCols)])
  );
}

function canPlace(grid, size, row, col, value) {
  const { boxRows, boxCols } = profiles[size];
  const startRow = Math.floor(row / boxRows) * boxRows;
  const startCol = Math.floor(col / boxCols) * boxCols;

  for (let index = 0; index < size; index += 1) {
    if (grid[row][index] === value || grid[index][col] === value) return false;
  }

  for (let rowOffset = 0; rowOffset < boxRows; rowOffset += 1) {
    for (let colOffset = 0; colOffset < boxCols; colOffset += 1) {
      if (grid[startRow + rowOffset][startCol + colOffset] === value) return false;
    }
  }

  return true;
}

function findBestEmptyCell(grid, size) {
  let best = null;

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (grid[row][col] !== 0) continue;

      const candidates = [];
      for (let value = 1; value <= size; value += 1) {
        if (canPlace(grid, size, row, col, value)) candidates.push(value);
      }

      if (candidates.length === 0) return { row, col, candidates };
      if (!best || candidates.length < best.candidates.length) {
        best = { row, col, candidates };
      }
    }
  }

  return best;
}

function countSolutions(grid, size, limit = 2) {
  const cell = findBestEmptyCell(grid, size);
  if (!cell) return 1;
  if (cell.candidates.length === 0) return 0;

  let count = 0;
  for (const value of cell.candidates) {
    grid[cell.row][cell.col] = value;
    count += countSolutions(grid, size, limit);
    grid[cell.row][cell.col] = 0;
    if (count >= limit) return count;
  }

  return count;
}

function createPuzzle(solution, size, difficulty) {
  const removals = profiles[size].removals[difficulty];
  const puzzle = solution.map((row) => [...row]);
  const cells = shuffle(Array.from({ length: size * size }, (_, index) => index));
  let removed = 0;

  for (const cellIndex of cells) {
    if (removed >= removals) break;
    const row = Math.floor(cellIndex / size);
    const col = cellIndex % size;
    const saved = puzzle[row][col];
    puzzle[row][col] = 0;

    if (countSolutions(puzzle.map((line) => [...line]), size) === 1) {
      removed += 1;
    } else {
      puzzle[row][col] = saved;
    }
  }

  return puzzle;
}

function sameBox(a, b) {
  const { boxRows, boxCols } = profiles[state.size];
  return (
    Math.floor(a.row / boxRows) === Math.floor(b.row / boxRows) &&
    Math.floor(a.col / boxCols) === Math.floor(b.col / boxCols)
  );
}

function isPeer(row, col) {
  if (!state.selected) return false;
  return row === state.selected.row || col === state.selected.col || sameBox({ row, col }, state.selected);
}

function setMessage(text, kind = "") {
  messageBox.textContent = text;
  messageBox.className = `message ${kind}`.trim();
}

function renderBoard() {
  const { boxRows, boxCols } = profiles[state.size];
  boardEl.style.gridTemplateColumns = `repeat(${state.size}, 1fr)`;
  boardEl.innerHTML = "";

  for (let row = 0; row < state.size; row += 1) {
    for (let col = 0; col < state.size; col += 1) {
      const button = document.createElement("button");
      const value = state.values[row][col];
      const selected = state.selected && state.selected.row === row && state.selected.col === col;
      const selectedValue = state.selected ? state.values[state.selected.row][state.selected.col] : 0;
      const wrong = value !== 0 && value !== state.solution[row][col];

      button.type = "button";
      button.className = "cell";
      button.textContent = value || "";
      button.setAttribute("aria-label", `第 ${row + 1} 行，第 ${col + 1} 列${value ? `，数字 ${value}` : "，空格"}`);
      button.dataset.row = row;
      button.dataset.col = col;

      if (state.given[row][col]) button.classList.add("given");
      if (selected) button.classList.add("selected");
      if (!selected && isPeer(row, col)) button.classList.add("peer");
      if (value && selectedValue && value === selectedValue) button.classList.add("same-number");
      if (wrong) button.classList.add("wrong");
      if ((col + 1) % boxCols === 0 && col !== state.size - 1) button.classList.add("block-right");
      if ((row + 1) % boxRows === 0 && row !== state.size - 1) button.classList.add("block-bottom");

      button.addEventListener("click", () => selectCell(row, col));
      boardEl.appendChild(button);
    }
  }
}

function renderPad() {
  numberPadEl.className = `number-pad size-${state.size}`;
  numberPadEl.innerHTML = "";

  for (let value = 1; value <= state.size; value += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "num-button";
    button.textContent = value;
    button.disabled = state.complete;
    button.addEventListener("click", () => placeValue(value));
    numberPadEl.appendChild(button);
  }
}

function updateStats() {
  const total = state.size * state.size;
  const filled = state.values.flat().filter(Boolean).length;
  const percent = Math.round((filled / total) * 100);
  progressText.textContent = `${percent}%`;
  mistakeText.textContent = state.mistakes;
  hintCountEl.textContent = state.hintsLeft;
}

function updateTimer() {
  const seconds = Math.floor((Date.now() - state.startedAt) / 1000);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const rest = String(seconds % 60).padStart(2, "0");
  timeText.textContent = `${minutes}:${rest}`;
}

function selectCell(row, col) {
  state.selected = { row, col };
  if (state.given[row][col]) {
    setMessage("这是题目给出的数字，可以看它来找规律。");
  } else {
    setMessage("选好了，现在点一个数字填进去。");
  }
  renderBoard();
}

function placeValue(value) {
  if (state.complete) return;
  if (!state.selected) {
    setMessage("先选一个空格，再填数字。", "warn");
    return;
  }

  const { row, col } = state.selected;
  if (state.given[row][col]) {
    setMessage("题目给出的数字不能改。", "warn");
    return;
  }

  state.values[row][col] = value;
  if (value !== state.solution[row][col]) {
    state.mistakes += 1;
    setMessage("这个数字不合适，再观察同一行、同一列和小宫格。", "warn");
  } else {
    setMessage("填对了，继续。", "success");
  }

  renderBoard();
  updateStats();
  checkSolved(false);
}

function eraseSelected() {
  if (!state.selected || state.complete) return;
  const { row, col } = state.selected;
  if (state.given[row][col]) {
    setMessage("题目给出的数字不能清除。", "warn");
    return;
  }
  state.values[row][col] = 0;
  setMessage("已清除这个格子。");
  renderBoard();
  updateStats();
}

function useHint() {
  if (state.complete) return;
  if (state.hintsLeft <= 0) {
    setMessage("这局提示用完了，可以先检查已有答案。", "warn");
    return;
  }

  const emptyCells = [];
  for (let row = 0; row < state.size; row += 1) {
    for (let col = 0; col < state.size; col += 1) {
      if (!state.given[row][col] && state.values[row][col] !== state.solution[row][col]) {
        emptyCells.push({ row, col });
      }
    }
  }

  if (emptyCells.length === 0) {
    checkSolved(true);
    return;
  }

  const cell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  state.values[cell.row][cell.col] = state.solution[cell.row][cell.col];
  state.selected = cell;
  state.hintsLeft -= 1;
  setMessage("提示帮你填了一个格子。", "success");
  renderBoard();
  updateStats();
  checkSolved(false);
}

function checkSolved(showMessage) {
  let empty = 0;
  let wrong = 0;

  for (let row = 0; row < state.size; row += 1) {
    for (let col = 0; col < state.size; col += 1) {
      if (!state.values[row][col]) empty += 1;
      if (state.values[row][col] && state.values[row][col] !== state.solution[row][col]) wrong += 1;
    }
  }

  if (empty === 0 && wrong === 0) {
    state.complete = true;
    clearInterval(state.timerId);
    setMessage("完成了。你解开了这道数独。", "success");
    renderPad();
    return true;
  }

  if (showMessage) {
    if (wrong > 0) setMessage(`还有 ${wrong} 个数字需要再想想。`, "warn");
    else setMessage(`还剩 ${empty} 个空格。`);
  }
  return false;
}

function startGame() {
  const size = Number(sizeSelect.value);
  const difficulty = difficultySelect.value;
  const solution = createSolution(size);
  const puzzle = createPuzzle(solution, size, difficulty);

  clearInterval(state.timerId);
  state = {
    size,
    difficulty,
    solution,
    puzzle,
    values: puzzle.map((row) => [...row]),
    given: puzzle.map((row) => row.map(Boolean)),
    selected: null,
    mistakes: 0,
    hintsLeft: profiles[size].hints[difficulty],
    startedAt: Date.now(),
    timerId: setInterval(updateTimer, 1000),
    complete: false
  };

  updateTimer();
  renderBoard();
  renderPad();
  updateStats();
  setMessage("选一个空格，再点下面的数字。");
}

newGameButton.addEventListener("click", startGame);
sizeSelect.addEventListener("change", startGame);
difficultySelect.addEventListener("change", startGame);
eraseButton.addEventListener("click", eraseSelected);
hintButton.addEventListener("click", useHint);
checkButton.addEventListener("click", () => checkSolved(true));

document.addEventListener("keydown", (event) => {
  if (!state.selected || state.complete) return;
  const value = Number(event.key);
  if (value >= 1 && value <= state.size) placeValue(value);
  if (event.key === "Backspace" || event.key === "Delete") eraseSelected();
});

startGame();
