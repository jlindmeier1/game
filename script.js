const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menuEl = document.getElementById("menu");
const playBrickBtn = document.getElementById("playBrick");
const playRunnerBtn = document.getElementById("playRunner");
const backBtn = document.getElementById("backToMenu");
const controlsTextEl = document.getElementById("controlsText");

const hud1LabelEl = document.getElementById("hud1Label");
const hud2LabelEl = document.getElementById("hud2Label");
const hud3LabelEl = document.getElementById("hud3Label");
const hud1ValueEl = document.getElementById("hud1Value");
const hud2ValueEl = document.getElementById("hud2Value");
const hud3ValueEl = document.getElementById("hud3Value");

const input = {
  left: false,
  right: false,
  up: false,
  down: false,
};

const app = {
  mode: "menu",
};

const brick = {
  running: false,
  gameOver: false,
  score: 0,
  lives: 3,
  level: 1,
  message: "Press Space to launch the pearl!",
  paddle: {
    width: 124,
    height: 34,
    x: canvas.width / 2 - 62,
    y: canvas.height - 62,
    speed: 8.5,
  },
  pearl: {
    radius: 10,
    x: canvas.width / 2,
    y: canvas.height - 76,
    vx: 4.4,
    vy: -4.4,
    launched: false,
  },
  layout: {
    rows: 6,
    cols: 11,
    width: 70,
    height: 24,
    gap: 8,
    offsetTop: 72,
  },
  bricks: [],
};

const runner = {
  running: false,
  gameOver: false,
  score: 0,
  best: 0,
  speed: 5.2,
  message: "Press Space or any arrow key to start swimming!",
  swimAccel: 0.58,
  drag: 0.9,
  maxSwimSpeed: 6.8,
  nextSpawnIn: 260,
  player: {
    x: 140,
    y: 0,
    width: 106,
    height: 60,
    vx: 0,
    vy: 0,
  },
  obstacles: [],
};

function roundRect(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + w - r, y);
  context.quadraticCurveTo(x + w, y, x + w, y + r);
  context.lineTo(x + w, y + h - r);
  context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  context.lineTo(x + r, y + h);
  context.quadraticCurveTo(x, y + h, x, y + h - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function setHud(label1, value1, label2, value2, label3, value3) {
  hud1LabelEl.textContent = label1;
  hud2LabelEl.textContent = label2;
  hud3LabelEl.textContent = label3;
  hud1ValueEl.textContent = value1;
  hud2ValueEl.textContent = value2;
  hud3ValueEl.textContent = value3;
}

function showMenu() {
  app.mode = "menu";
  document.body.classList.remove("playing");
  menuEl.style.display = "flex";
  controlsTextEl.textContent = "";
}

function setMode(mode) {
  app.mode = mode;
  document.body.classList.add("playing");
  menuEl.style.display = "none";

  if (mode === "brick") {
    controlsTextEl.innerHTML = "Move: <kbd>A</kbd>/<kbd>D</kbd> or <kbd>Left</kbd>/<kbd>Right</kbd>, mouse/touch. Press <kbd>Space</kbd> to launch/restart.";
    initBrickGame();
  }

  if (mode === "runner") {
    controlsTextEl.innerHTML = "Swim: <kbd>Left</kbd>/<kbd>Right</kbd>/<kbd>Up</kbd>/<kbd>Down</kbd> (or <kbd>WASD</kbd>). Dodge floating obstacles. Press <kbd>Space</kbd> to start/restart.";
    initRunnerGame();
  }
}

function buildBricks() {
  const layout = brick.layout;
  const totalWidth = layout.cols * (layout.width + layout.gap) - layout.gap;
  const offsetLeft = (canvas.width - totalWidth) / 2;

  brick.bricks = [];
  for (let r = 0; r < layout.rows; r += 1) {
    for (let c = 0; c < layout.cols; c += 1) {
      brick.bricks.push({
        x: offsetLeft + c * (layout.width + layout.gap),
        y: layout.offsetTop + r * (layout.height + layout.gap),
        w: layout.width,
        h: layout.height,
        alive: true,
        hp: 1 + (r >= 3 ? 1 : 0),
      });
    }
  }
}

function resetBrickPearl() {
  const { pearl, paddle } = brick;
  pearl.x = paddle.x + paddle.width / 2;
  pearl.y = paddle.y - 14;
  pearl.vx = (Math.random() > 0.5 ? 1 : -1) * (3.8 + Math.random() * 1.4);
  pearl.vy = -(4.2 + Math.random() * 1.3);
  pearl.launched = false;
}

function resetBrickLevel() {
  const { paddle } = brick;
  paddle.x = canvas.width / 2 - paddle.width / 2;
  buildBricks();
  resetBrickPearl();
}

function initBrickGame() {
  brick.running = false;
  brick.gameOver = false;
  brick.score = 0;
  brick.lives = 3;
  brick.level = 1;
  brick.layout.rows = 6;
  brick.message = "Press Space to launch the pearl!";
  resetBrickLevel();
  syncBrickHud();
}

function syncBrickHud() {
  setHud("Score", String(brick.score), "Lives", String(brick.lives), "Level", String(brick.level));
}

function startBrickRound() {
  if (brick.running) return;
  if (brick.gameOver) {
    initBrickGame();
  }
  brick.running = true;
  brick.pearl.launched = true;
  brick.message = "";
}

function updateBrick() {
  const { paddle, pearl } = brick;

  if (input.left) paddle.x -= paddle.speed;
  if (input.right) paddle.x += paddle.speed;
  paddle.x = Math.max(0, Math.min(canvas.width - paddle.width, paddle.x));

  if (!brick.running) {
    if (!pearl.launched) {
      pearl.x = paddle.x + paddle.width / 2;
      pearl.y = paddle.y - 14;
    }
    return;
  }

  pearl.x += pearl.vx;
  pearl.y += pearl.vy;

  if (pearl.x - pearl.radius <= 0) {
    pearl.x = pearl.radius;
    pearl.vx *= -1;
  }
  if (pearl.x + pearl.radius >= canvas.width) {
    pearl.x = canvas.width - pearl.radius;
    pearl.vx *= -1;
  }
  if (pearl.y - pearl.radius <= 0) {
    pearl.y = pearl.radius;
    pearl.vy *= -1;
  }

  if (pearl.y - pearl.radius > canvas.height) {
    brick.lives -= 1;
    if (brick.lives <= 0) {
      brick.lives = 0;
      brick.running = false;
      brick.gameOver = true;
      brick.message = "Axi got sleepy. Press Space to restart!";
      resetBrickPearl();
      syncBrickHud();
      return;
    }

    brick.running = false;
    brick.message = "Lost a life. Press Space to launch!";
    resetBrickPearl();
    syncBrickHud();
    return;
  }

  const paddleTop = paddle.y;
  const paddleBottom = paddle.y + paddle.height;
  const paddleLeft = paddle.x;
  const paddleRight = paddle.x + paddle.width;

  if (
    pearl.y + pearl.radius >= paddleTop &&
    pearl.y - pearl.radius <= paddleBottom &&
    pearl.x + pearl.radius >= paddleLeft &&
    pearl.x - pearl.radius <= paddleRight &&
    pearl.vy > 0
  ) {
    pearl.y = paddleTop - pearl.radius;
    const hit = (pearl.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
    pearl.vx = hit * 6.2;
    pearl.vy = -Math.max(4.2, Math.abs(pearl.vy));
  }

  let aliveCount = 0;
  for (const b of brick.bricks) {
    if (!b.alive) continue;
    aliveCount += 1;

    if (
      pearl.x + pearl.radius > b.x &&
      pearl.x - pearl.radius < b.x + b.w &&
      pearl.y + pearl.radius > b.y &&
      pearl.y - pearl.radius < b.y + b.h
    ) {
      b.hp -= 1;
      if (b.hp <= 0) {
        b.alive = false;
        brick.score += 10;
      } else {
        brick.score += 4;
      }
      pearl.vy *= -1;
      syncBrickHud();
      break;
    }
  }

  if (aliveCount === 0) {
    brick.level += 1;
    brick.layout.rows = Math.min(9, brick.layout.rows + 1);
    brick.running = false;
    brick.message = "Shell field cleared! Press Space for next level.";
    resetBrickLevel();
    syncBrickHud();
  }
}

function initRunnerGame() {
  runner.running = false;
  runner.gameOver = false;
  runner.score = 0;
  runner.speed = 5.2;
  runner.nextSpawnIn = 220 + Math.random() * 120;
  runner.obstacles = [];
  runner.message = "Press Space or any arrow key to start swimming!";

  runner.player.x = 140;
  runner.player.y = canvas.height * 0.5 - runner.player.height / 2;
  runner.player.vx = 0;
  runner.player.vy = 0;

  syncRunnerHud();
}

function syncRunnerHud() {
  setHud(
    "Score",
    String(Math.floor(runner.score)),
    "Best",
    String(Math.floor(runner.best)),
    "Speed",
    `${runner.speed.toFixed(1)}x`
  );
}

function startRunnerRound() {
  if (runner.gameOver) {
    initRunnerGame();
  }

  if (!runner.running) {
    runner.running = true;
    runner.message = "";
  }
}

function spawnObstacle() {
  const clusterCount = Math.random() < 0.24 ? 2 : 1;
  let clusterX = canvas.width + 24;

  for (let i = 0; i < clusterCount; i += 1) {
    const w = 28 + Math.random() * 72;
    const h = 34 + Math.random() * 140;
    const margin = 22;
    const maxY = canvas.height - margin - h;
    let y = margin + Math.random() * Math.max(1, maxY - margin);

    if (Math.random() < 0.22) y = margin + Math.random() * 85;
    if (Math.random() < 0.22) y = canvas.height - margin - h - Math.random() * 90;

    runner.obstacles.push({
      x: clusterX,
      y,
      w,
      h,
      passed: false,
      vy: (Math.random() - 0.5) * 0.5,
      tint: Math.random() > 0.5 ? "#ea6d8d" : "#8b5ad1",
    });

    clusterX += w + 34 + Math.random() * 52;
  }

  const speedPressure = Math.max(0, (runner.speed - 5.2) * 18);
  let nextGap = 190 + Math.random() * 340 - speedPressure;
  if (Math.random() < 0.2) nextGap *= 0.58;
  if (Math.random() < 0.18) nextGap *= 1.4;
  runner.nextSpawnIn = Math.max(85, nextGap);
}

function updateRunner() {
  const p = runner.player;

  if (!runner.running) return;

  if (input.left) p.vx -= runner.swimAccel;
  if (input.right) p.vx += runner.swimAccel;
  if (input.up) p.vy -= runner.swimAccel;
  if (input.down) p.vy += runner.swimAccel;

  p.vx *= runner.drag;
  p.vy *= runner.drag;

  p.vx = Math.max(-runner.maxSwimSpeed, Math.min(runner.maxSwimSpeed, p.vx));
  p.vy = Math.max(-runner.maxSwimSpeed, Math.min(runner.maxSwimSpeed, p.vy));

  p.x += p.vx;
  p.y += p.vy;

  if (p.x < 0) {
    p.x = 0;
    p.vx = 0;
  }
  if (p.x > canvas.width - p.width) {
    p.x = canvas.width - p.width;
    p.vx = 0;
  }
  if (p.y < 0) {
    p.y = 0;
    p.vy = 0;
  }
  if (p.y > canvas.height - p.height) {
    p.y = canvas.height - p.height;
    p.vy = 0;
  }

  runner.nextSpawnIn -= runner.speed;
  while (runner.nextSpawnIn <= 0) {
    spawnObstacle();
  }

  runner.speed = Math.min(11.8, runner.speed + 0.0018);
  runner.score += 0.11;

  const playerHitbox = {
    x: p.x + p.width * 0.18,
    y: p.y + p.height * 0.16,
    w: p.width * 0.68,
    h: p.height * 0.72,
  };

  for (const obs of runner.obstacles) {
    obs.x -= runner.speed;
    obs.y += obs.vy;
    if (obs.y < 12 || obs.y + obs.h > canvas.height - 12) {
      obs.vy *= -1;
      obs.y = Math.max(12, Math.min(canvas.height - obs.h - 12, obs.y));
    }

    if (!obs.passed && obs.x + obs.w < p.x) {
      obs.passed = true;
      runner.score += 7;
    }

    const hit =
      playerHitbox.x < obs.x + obs.w &&
      playerHitbox.x + playerHitbox.w > obs.x &&
      playerHitbox.y < obs.y + obs.h &&
      playerHitbox.y + playerHitbox.h > obs.y;

    if (hit) {
      runner.running = false;
      runner.gameOver = true;
      runner.best = Math.max(runner.best, runner.score);
      runner.message = "Splash crash! Press Space to try again.";
      syncRunnerHud();
      return;
    }
  }

  runner.obstacles = runner.obstacles.filter((obs) => obs.x + obs.w > -40);

  runner.best = Math.max(runner.best, runner.score);
  syncRunnerHud();
}

function drawBubbles() {
  ctx.save();
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 73 + 50) % canvas.width) + (Date.now() / 80) % canvas.width;
    const y = 580 - (i * 33) % 460;
    const r = 5 + (i % 4) * 2;
    ctx.beginPath();
    ctx.arc(x % canvas.width, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBrick(brickObj) {
  const gradient = ctx.createLinearGradient(brickObj.x, brickObj.y, brickObj.x, brickObj.y + brickObj.h);
  if (brickObj.hp === 2) {
    gradient.addColorStop(0, "#ff91bc");
    gradient.addColorStop(1, "#f05d9f");
  } else {
    gradient.addColorStop(0, "#ffe5a3");
    gradient.addColorStop(1, "#ffd670");
  }

  ctx.fillStyle = gradient;
  ctx.strokeStyle = "#083f5e";
  ctx.lineWidth = 2;
  roundRect(ctx, brickObj.x, brickObj.y, brickObj.w, brickObj.h, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#083f5e";
  ctx.beginPath();
  ctx.arc(brickObj.x + brickObj.w * 0.28, brickObj.y + brickObj.h * 0.55, 3.2, 0, Math.PI * 2);
  ctx.arc(brickObj.x + brickObj.w * 0.72, brickObj.y + brickObj.h * 0.55, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawPearl() {
  const { pearl } = brick;
  const grad = ctx.createRadialGradient(pearl.x - 3, pearl.y - 4, 1, pearl.x, pearl.y, pearl.radius + 2);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(1, "#d7f6ff");
  ctx.fillStyle = grad;
  ctx.strokeStyle = "#245f86";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pearl.x, pearl.y, pearl.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawAxolotlPaddle() {
  const x = brick.paddle.x;
  const y = brick.paddle.y;
  const w = brick.paddle.width;
  const h = brick.paddle.height;

  ctx.save();

  const shadow = ctx.createRadialGradient(x + w * 0.55, y + h * 0.95, 2, x + w * 0.55, y + h * 0.95, w * 0.55);
  shadow.addColorStop(0, "#1f4d6a66");
  shadow.addColorStop(1, "#1f4d6a00");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.55, y + h * 0.95, w * 0.53, h * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();

  const tailGrad = ctx.createLinearGradient(x - 10, y + h * 0.2, x + 28, y + h * 0.9);
  tailGrad.addColorStop(0, "#f7bfd3bb");
  tailGrad.addColorStop(1, "#d786a6dd");
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + h * 0.57);
  ctx.quadraticCurveTo(x - 10, y + h * 0.2, x + 8, y + h * 0.04);
  ctx.quadraticCurveTo(x + 26, y + h * 0.2, x + 30, y + h * 0.56);
  ctx.quadraticCurveTo(x + 26, y + h * 0.92, x + 8, y + h * 0.92);
  ctx.quadraticCurveTo(x - 8, y + h * 0.78, x + 18, y + h * 0.57);
  ctx.closePath();
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(x + w * 0.15, y, x + w * 0.85, y + h);
  bodyGrad.addColorStop(0, "#e8a8bf");
  bodyGrad.addColorStop(0.45, "#f6c0d2");
  bodyGrad.addColorStop(1, "#e59eb8");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.58, w * 0.43, h * 0.37, 0, 0, Math.PI * 2);
  ctx.fill();

  const headGrad = ctx.createLinearGradient(x + w * 0.67, y + h * 0.2, x + w * 0.96, y + h * 0.9);
  headGrad.addColorStop(0, "#ffd2e1");
  headGrad.addColorStop(1, "#eeb4ca");
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.82, y + h * 0.58, w * 0.18, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f4bad099";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.2, y + h * 0.44);
  ctx.quadraticCurveTo(x + w * 0.52, y - h * 0.02, x + w * 0.83, y + h * 0.45);
  ctx.quadraticCurveTo(x + w * 0.52, y + h * 0.31, x + w * 0.2, y + h * 0.44);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e39ab7";
  const legY = y + h * 0.78;
  for (const lx of [x + w * 0.38, x + w * 0.53, x + w * 0.68, x + w * 0.79]) {
    ctx.beginPath();
    ctx.ellipse(lx, legY, w * 0.04, h * 0.12, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "#d95286";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    const spread = i * 0.11;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.72, y + h * (0.48 + spread), w * 0.08, h * 0.08, -0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + w * 0.92, y + h * (0.46 + spread), w * 0.08, h * 0.08, 0.85, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "#c77f9d99";
  for (const spot of [
    [0.31, 0.55, 2.3],
    [0.42, 0.67, 1.9],
    [0.55, 0.5, 2.1],
    [0.64, 0.64, 1.7],
    [0.75, 0.58, 1.6],
  ]) {
    ctx.beginPath();
    ctx.arc(x + w * spot[0], y + h * spot[1], spot[2], 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#1f2738";
  ctx.beginPath();
  ctx.arc(x + w * 0.79, y + h * 0.52, 2.7, 0, Math.PI * 2);
  ctx.arc(x + w * 0.86, y + h * 0.54, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffffbb";
  ctx.beginPath();
  ctx.arc(x + w * 0.785, y + h * 0.505, 0.9, 0, Math.PI * 2);
  ctx.arc(x + w * 0.855, y + h * 0.525, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#7f3955";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.83, y + h * 0.67);
  ctx.quadraticCurveTo(x + w * 0.88, y + h * 0.71, x + w * 0.93, y + h * 0.66);
  ctx.stroke();

  ctx.restore();
}

function drawRunnerAxolotl() {
  const p = runner.player;
  const x = p.x;
  const y = p.y;
  const w = p.width;
  const h = p.height;

  ctx.save();

  ctx.fillStyle = "#183b58bb";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.52, y + h * 0.98, w * 0.56, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  bodyGrad.addColorStop(0, "#f8d1de");
  bodyGrad.addColorStop(0.4, "#f2b8cc");
  bodyGrad.addColorStop(1, "#e18faf");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.56, w * 0.42, h * 0.33, 0.03, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f3b5cbcc";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.2, y + h * 0.58);
  ctx.quadraticCurveTo(x + w * 0.06, y + h * 0.47, x + w * 0.02, y + h * 0.36);
  ctx.quadraticCurveTo(x + w * 0.06, y + h * 0.24, x + w * 0.22, y + h * 0.36);
  ctx.closePath();
  ctx.fill();

  const headGrad = ctx.createLinearGradient(x + w * 0.65, y + h * 0.14, x + w * 0.94, y + h * 0.84);
  headGrad.addColorStop(0, "#ffe0e9");
  headGrad.addColorStop(1, "#efb7cb");
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.82, y + h * 0.53, w * 0.2, h * 0.29, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#d25588";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    const yy = y + h * (0.45 + i * 0.08);
    ctx.beginPath();
    ctx.ellipse(x + w * 0.72, yy, w * 0.08, h * 0.08, -0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + w * 0.92, yy - 1, w * 0.08, h * 0.08, 0.9, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "#e09bb8";
  const legLift = Math.abs(p.vx) + Math.abs(p.vy) > 0.8 ? 5 : 1.5;
  for (const leg of [
    [0.45, 0.82, legLift],
    [0.58, 0.85, -legLift],
    [0.7, 0.82, -legLift],
    [0.8, 0.84, legLift],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x + w * leg[0], y + h * leg[1] + leg[2], w * 0.045, h * 0.11, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#1f2738";
  ctx.beginPath();
  ctx.arc(x + w * 0.79, y + h * 0.5, 2.7, 0, Math.PI * 2);
  ctx.arc(x + w * 0.86, y + h * 0.53, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffffcc";
  ctx.beginPath();
  ctx.arc(x + w * 0.785, y + h * 0.49, 0.9, 0, Math.PI * 2);
  ctx.arc(x + w * 0.855, y + h * 0.52, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#8b3f61";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.84, y + h * 0.63);
  ctx.quadraticCurveTo(x + w * 0.88, y + h * 0.67, x + w * 0.93, y + h * 0.64);
  ctx.stroke();

  ctx.restore();
}

function drawBrickOverlay() {
  if (brick.running) return;
  ctx.fillStyle = "#00263f88";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 36px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.fillText("Brick Breaker", canvas.width / 2, canvas.height / 2 - 20);
  ctx.font = "600 23px Trebuchet MS";
  ctx.fillText(brick.message, canvas.width / 2, canvas.height / 2 + 26);
}

function drawRunnerOverlay() {
  if (runner.running) return;
  ctx.fillStyle = "#001c306e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f4fdff";
  ctx.font = "700 36px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.fillText("Axolotl Swim", canvas.width / 2, canvas.height / 2 - 22);
  ctx.font = "600 23px Trebuchet MS";
  ctx.fillText(runner.message, canvas.width / 2, canvas.height / 2 + 24);
}

function drawBrickMode() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBubbles();

  for (const b of brick.bricks) {
    if (b.alive) drawBrick(b);
  }

  drawAxolotlPaddle();
  drawPearl();
  drawBrickOverlay();
}

function drawRunnerMode() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#bff3ff");
  bg.addColorStop(0.55, "#62c2e2");
  bg.addColorStop(1, "#276f9a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#8fd5d466";
  for (let i = 0; i < 10; i += 1) {
    const x = ((Date.now() * 0.035 + i * 130) % (canvas.width + 130)) - 120;
    ctx.beginPath();
    ctx.ellipse(x, 130 + (i % 4) * 120, 58, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 16; i += 1) {
    const x = ((Date.now() * 0.02 + i * 72) % (canvas.width + 50)) - 30;
    const y = 40 + (i * 31) % (canvas.height - 80);
    const r = 3 + (i % 3) * 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff99";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  for (const obs of runner.obstacles) {
    const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
    grad.addColorStop(0, "#ff9fb5");
    grad.addColorStop(1, obs.tint);
    ctx.fillStyle = grad;
    roundRect(ctx, obs.x, obs.y, obs.w, obs.h, 6);
    ctx.fill();

    ctx.fillStyle = "#ffe2eb";
    ctx.beginPath();
    ctx.arc(obs.x + obs.w * 0.34, obs.y + obs.h * 0.42, 2.2, 0, Math.PI * 2);
    ctx.arc(obs.x + obs.w * 0.67, obs.y + obs.h * 0.66, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRunnerAxolotl();
  drawRunnerOverlay();
}

function update() {
  if (app.mode === "brick") {
    updateBrick();
  } else if (app.mode === "runner") {
    updateRunner();
  }
}

function draw() {
  if (app.mode === "brick") {
    drawBrickMode();
    return;
  }

  if (app.mode === "runner") {
    drawRunnerMode();
  }
}

function frame() {
  update();
  draw();
  requestAnimationFrame(frame);
}

function setBrickPaddleFromClientX(clientX) {
  const rect = canvas.getBoundingClientRect();
  const scale = canvas.width / rect.width;
  const localX = (clientX - rect.left) * scale;
  brick.paddle.x = Math.max(0, Math.min(canvas.width - brick.paddle.width, localX - brick.paddle.width / 2));

  if (!brick.running) {
    brick.pearl.x = brick.paddle.x + brick.paddle.width / 2;
  }
}

function handleAction() {
  if (app.mode === "brick") {
    startBrickRound();
    return;
  }

  if (app.mode === "runner") {
    startRunnerRound();
  }
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) {
    event.preventDefault();
  }

  if (key === "arrowleft" || key === "a") input.left = true;
  if (key === "arrowright" || key === "d") input.right = true;
  if (key === "arrowup" || key === "w") input.up = true;
  if (key === "arrowdown" || key === "s") input.down = true;

  if (app.mode === "brick" && event.code === "Space") {
    event.preventDefault();
    handleAction();
  }

  if (app.mode === "runner") {
    const isStartKey =
      event.code === "Space" ||
      key === "arrowup" ||
      key === "arrowdown" ||
      key === "arrowleft" ||
      key === "arrowright" ||
      key === "w" ||
      key === "a" ||
      key === "s" ||
      key === "d";
    if (isStartKey && !event.repeat) {
      startRunnerRound();
    }
  }
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") input.left = false;
  if (key === "arrowright" || key === "d") input.right = false;
  if (key === "arrowup" || key === "w") input.up = false;
  if (key === "arrowdown" || key === "s") input.down = false;
});

canvas.addEventListener("mousemove", (event) => {
  if (app.mode === "brick") {
    setBrickPaddleFromClientX(event.clientX);
  }
});

canvas.addEventListener(
  "touchmove",
  (event) => {
    if (event.touches.length > 0 && app.mode === "brick") {
      setBrickPaddleFromClientX(event.touches[0].clientX);
      event.preventDefault();
    }
  },
  { passive: false }
);

canvas.addEventListener("touchstart", () => {
  if (app.mode === "runner") {
    startRunnerRound();
    return;
  }
  handleAction();
});

canvas.addEventListener("touchmove", (event) => {
  if (app.mode !== "runner" || event.touches.length === 0) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const touch = event.touches[0];
  runner.player.x = (touch.clientX - rect.left) * scaleX - runner.player.width / 2;
  runner.player.y = (touch.clientY - rect.top) * scaleY - runner.player.height / 2;
  runner.player.x = Math.max(0, Math.min(canvas.width - runner.player.width, runner.player.x));
  runner.player.y = Math.max(0, Math.min(canvas.height - runner.player.height, runner.player.y));
  event.preventDefault();
});

playBrickBtn.addEventListener("click", () => setMode("brick"));
playRunnerBtn.addEventListener("click", () => setMode("runner"));
backBtn.addEventListener("click", showMenu);

showMenu();
frame();
