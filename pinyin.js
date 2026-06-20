const levelSelect = document.querySelector("#pinyinLevelSelect");
const speakButton = document.querySelector("#speakButton");
const nextButton = document.querySelector("#nextButton");
const restartButton = document.querySelector("#restartButton");
const starText = document.querySelector("#starText");
const roundText = document.querySelector("#roundText");
const hanziText = document.querySelector("#hanziText");
const meaningText = document.querySelector("#meaningText");
const basePinyinText = document.querySelector("#basePinyinText");
const answerGrid = document.querySelector("#answerGrid");
const pinyinMessage = document.querySelector("#pinyinMessage");
const correctText = document.querySelector("#correctText");
const streakText = document.querySelector("#streakText");

const toneSets = {
  ma: ["mā", "má", "mǎ", "mà"],
  ba: ["bā", "bá", "bǎ", "bà"],
  bo: ["bō", "bó", "bǒ", "bò"],
  po: ["pō", "pó", "pǒ", "pò"],
  mi: ["mī", "mí", "mǐ", "mì"],
  mu: ["mū", "mú", "mǔ", "mù"],
  tu: ["tū", "tú", "tǔ", "tù"],
  shu: ["shū", "shú", "shǔ", "shù"],
  yu: ["yū", "yú", "yǔ", "yù"],
  hua: ["huā", "huá", "huǎ", "huà"],
  xue: ["xuē", "xué", "xuě", "xuè"],
  cao: ["cāo", "cáo", "cǎo", "cào"],
  hao: ["hāo", "háo", "hǎo", "hào"],
  ai: ["āi", "ái", "ǎi", "ài"],
  you: ["yōu", "yóu", "yǒu", "yòu"],
  lao: ["lāo", "láo", "lǎo", "lào"]
};

const questions = {
  easy: [
    { hanzi: "妈", meaning: "妈妈的妈", base: "ma", tone: 1, speak: "妈" },
    { hanzi: "麻", meaning: "麻花的麻", base: "ma", tone: 2, speak: "麻" },
    { hanzi: "马", meaning: "小马的马", base: "ma", tone: 3, speak: "马" },
    { hanzi: "爸", meaning: "爸爸的爸", base: "ba", tone: 4, speak: "爸" },
    { hanzi: "伯", meaning: "伯伯的伯", base: "bo", tone: 2, speak: "伯" },
    { hanzi: "米", meaning: "大米的米", base: "mi", tone: 3, speak: "米" },
    { hanzi: "木", meaning: "木头的木", base: "mu", tone: 4, speak: "木" },
    { hanzi: "土", meaning: "土地的土", base: "tu", tone: 3, speak: "土" },
    { hanzi: "兔", meaning: "兔子的兔", base: "tu", tone: 4, speak: "兔" },
    { hanzi: "书", meaning: "书本的书", base: "shu", tone: 1, speak: "书" },
    { hanzi: "鱼", meaning: "小鱼的鱼", base: "yu", tone: 2, speak: "鱼" },
    { hanzi: "雨", meaning: "下雨的雨", base: "yu", tone: 3, speak: "雨" }
  ],
  medium: [
    { hanzi: "花朵", meaning: "一朵花", base: "hua", tone: 1, speak: "花朵" },
    { hanzi: "画画", meaning: "拿笔画画", base: "hua", tone: 4, speak: "画画" },
    { hanzi: "学习", meaning: "一起学习", base: "xue", tone: 2, speak: "学习" },
    { hanzi: "雪人", meaning: "冬天的雪", base: "xue", tone: 3, speak: "雪人" },
    { hanzi: "小草", meaning: "绿色小草", base: "cao", tone: 3, speak: "小草" },
    { hanzi: "你好", meaning: "见面问好", base: "hao", tone: 3, speak: "你好" },
    { hanzi: "爱心", meaning: "有爱心", base: "ai", tone: 4, speak: "爱心" },
    { hanzi: "朋友", meaning: "好朋友", base: "you", tone: 3, speak: "朋友" },
    { hanzi: "老师", meaning: "老师教我们", base: "lao", tone: 3, speak: "老师" },
    { hanzi: "数字", meaning: "数一数", base: "shu", tone: 4, speak: "数字" }
  ],
  hard: [
    { hanzi: "妈", meaning: "听一听，再选 mā", base: "ma", tone: 1, speak: "妈" },
    { hanzi: "马", meaning: "听一听，再选 mǎ", base: "ma", tone: 3, speak: "马" },
    { hanzi: "爸", meaning: "听一听，再选 bà", base: "ba", tone: 4, speak: "爸" },
    { hanzi: "雨", meaning: "听一听，再选 yǔ", base: "yu", tone: 3, speak: "雨" },
    { hanzi: "鱼", meaning: "听一听，再选 yú", base: "yu", tone: 2, speak: "鱼" },
    { hanzi: "书", meaning: "听一听，再选 shū", base: "shu", tone: 1, speak: "书" },
    { hanzi: "画", meaning: "听一听，再选 huà", base: "hua", tone: 4, speak: "画" },
    { hanzi: "学", meaning: "听一听，再选 xué", base: "xue", tone: 2, speak: "学" },
    { hanzi: "草", meaning: "听一听，再选 cǎo", base: "cao", tone: 3, speak: "草" },
    { hanzi: "爱", meaning: "听一听，再选 ài", base: "ai", tone: 4, speak: "爱" }
  ]
};

let game = {
  level: "easy",
  deck: [],
  index: 0,
  correct: 0,
  streak: 0,
  stars: 0,
  answered: false
};

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function setMessage(text, kind = "") {
  pinyinMessage.textContent = text;
  pinyinMessage.className = `message ${kind}`.trim();
}

function currentQuestion() {
  return game.deck[game.index];
}

function updateStats() {
  starText.textContent = game.stars;
  correctText.textContent = game.correct;
  streakText.textContent = game.streak;
  roundText.textContent = `${game.index + 1} / ${game.deck.length}`;
}

function speakCurrent() {
  const question = currentQuestion();
  if (!question || !("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;

  window.speechSynthesis.cancel();
  const utterance = new window.SpeechSynthesisUtterance(question.speak);
  utterance.lang = "zh-CN";
  utterance.rate = 0.78;
  window.speechSynthesis.speak(utterance);
}

function renderQuestion() {
  const question = currentQuestion();
  const options = toneSets[question.base].map((label, index) => ({
    label,
    tone: index + 1
  }));

  game.answered = false;
  hanziText.textContent = question.hanzi;
  meaningText.textContent = question.meaning;
  basePinyinText.textContent = question.base;
  answerGrid.innerHTML = "";

  shuffle(options).forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    button.textContent = option.label;
    button.addEventListener("click", () => chooseAnswer(button, option.tone));
    answerGrid.appendChild(button);
  });

  updateStats();
  setMessage("看汉字，选带正确声调的拼音。");

  if (game.level === "hard") {
    window.setTimeout(speakCurrent, 250);
  }
}

function chooseAnswer(button, tone) {
  if (game.answered) return;

  const question = currentQuestion();
  const buttons = [...answerGrid.querySelectorAll(".answer-button")];
  game.answered = true;

  buttons.forEach((item) => {
    item.disabled = true;
    const correctLabel = toneSets[question.base][question.tone - 1];
    if (item.textContent === correctLabel) item.classList.add("correct");
  });

  if (tone === question.tone) {
    game.correct += 1;
    game.streak += 1;
    game.stars += game.streak >= 3 ? 2 : 1;
    button.classList.add("correct");
    setMessage("答对了。声调标得很准。", "success");
  } else {
    game.streak = 0;
    button.classList.add("wrong");
    setMessage("再观察声调方向，下一题继续。", "warn");
  }

  updateStats();
}

function nextQuestion() {
  if (game.index >= game.deck.length - 1) {
    setMessage(`这一组完成了，答对 ${game.correct} 题。`, "success");
    return;
  }

  game.index += 1;
  renderQuestion();
}

function restartGame() {
  const level = levelSelect.value;
  game = {
    level,
    deck: shuffle(questions[level]).slice(0, 10),
    index: 0,
    correct: 0,
    streak: 0,
    stars: 0,
    answered: false
  };
  renderQuestion();
}

levelSelect.addEventListener("change", restartGame);
speakButton.addEventListener("click", speakCurrent);
nextButton.addEventListener("click", nextQuestion);
restartButton.addEventListener("click", restartGame);

restartGame();
