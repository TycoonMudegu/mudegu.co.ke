const columns = 20;
const rows = 14;
const cell = 16;
const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const keys = {
  arrowup: 'up', w: 'up',
  arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left',
  arrowright: 'right', d: 'right',
};
const storageKey = 'mudegu-snake-best';
let initialized = false;

function bestScore() {
  try {
    return Math.max(0, Number(localStorage.getItem(storageKey)) || 0);
  } catch {
    return 0;
  }
}

function initializeSnake(dialog) {
  if (initialized) return;
  initialized = true;

  const canvas = dialog.querySelector('canvas');
  const board = canvas.getContext('2d');
  const scoreOutput = dialog.querySelector('#score');
  const bestOutput = dialog.querySelector('#best-score');
  const status = dialog.querySelector('#game-status');
  const toggle = dialog.querySelector('#game-toggle');
  let snake, food, direction, nextDirection, timer, score;
  let best = bestScore();
  let state = 'ready';
  const instructions = 'Use arrow keys, WASD, or the controls to steer.';

  function sameCell(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function placeFood() {
    const empty = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const spot = { x, y };
        if (!snake.some((segment) => sameCell(segment, spot))) empty.push(spot);
      }
    }
    return empty[Math.floor(Math.random() * empty.length)];
  }

  function paintSquare(spot, color, size) {
    const inset = (cell - size) / 2;
    board.fillStyle = color;
    board.fillRect(spot.x * cell + inset, spot.y * cell + inset, size, size);
  }

  function draw() {
    board.fillStyle = '#1a1b17';
    board.fillRect(0, 0, canvas.width, canvas.height);
    board.strokeStyle = '#35382d';
    board.beginPath();
    for (let x = cell; x < canvas.width; x += cell) {
      board.moveTo(x + .5, 0);
      board.lineTo(x + .5, canvas.height);
    }
    for (let y = cell; y < canvas.height; y += cell) {
      board.moveTo(0, y + .5);
      board.lineTo(canvas.width, y + .5);
    }
    board.stroke();
    if (food) paintSquare(food, '#8296ff', 8);
    for (const [index, segment] of snake.entries()) {
      paintSquare(segment, index === 0 ? '#fbfbf4' : '#cdd2bd', 14);
    }
    scoreOutput.textContent = score;
    bestOutput.textContent = best;
  }

  function transition(next, message, buttonLabel) {
    clearTimeout(timer);
    state = next;
    status.textContent = message;
    toggle.textContent = buttonLabel;
  }

  function reset() {
    snake = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }];
    food = { x: 12, y: 7 };
    direction = directions.right;
    nextDirection = null;
    score = 0;
    transition('ready', instructions, 'Start');
    draw();
  }

  function scheduleTick() {
    timer = setTimeout(tick, Math.max(65, 155 - score * 4));
  }

  function tick() {
    direction = nextDirection ?? direction;
    nextDirection = null;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const eats = sameCell(head, food);
    const body = eats ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows ||
        body.some((segment) => sameCell(segment, head))) {
      transition('over', `Game over. You scored ${score}.`, 'Play again');
      return;
    }

    snake.unshift(head);
    if (eats) {
      score++;
      if (score > best) {
        best = score;
        try { localStorage.setItem(storageKey, best); } catch { /* Storage can be disabled. */ }
      }
      food = placeFood();
    } else {
      snake.pop();
    }

    draw();
    if (food) scheduleTick();
    else transition('over', 'You filled the board!', 'Play again');
  }

  function start() {
    if (state === 'over') reset();
    transition('running', instructions, 'Pause');
    scheduleTick();
  }

  function pause() {
    transition('paused', 'Paused. Resume when you’re ready.', 'Resume');
  }

  function steer(name) {
    if (state === 'over' || state === 'paused' || nextDirection) return;
    const next = directions[name];
    if (next.x === -direction.x && next.y === -direction.y) return;
    if (next !== direction) nextDirection = next;
    if (state === 'ready') start();
  }

  toggle.addEventListener('click', () => state === 'running' ? pause() : start());
  dialog.querySelector('#game-reset').addEventListener('click', reset);
  for (const button of dialog.querySelectorAll('[data-direction]')) {
    button.addEventListener('click', () => steer(button.dataset.direction));
  }
  dialog.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey || event.altKey || !Object.hasOwn(keys, key)) return;
    event.preventDefault();
    steer(keys[key]);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'running') pause();
  });
  dialog.addEventListener('close', reset);
  reset();
}
