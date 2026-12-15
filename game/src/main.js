// The Twin Night Markets — a spot-the-difference game in three scenes.
// Click either twin panel to mark a difference; markers appear on both.
// Keyboard: arrows move the crosshair, Enter/Space marks, H hint,
// P pause, R restart scene, N next scene, M mute.
import { SCENES, PANEL_W, PANEL_H } from './scenes.js';
import { drawScene } from './render.js';
import { playFound, playWrong, playHint, playClick, playFanfare, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VIEW_W = 1280;
const VIEW_H = 800;
const PANEL_Y = 104;
const PANEL_AX = 24;
const PANEL_BX = PANEL_AX + PANEL_W + 24;
const TIME_LIMIT = 240; // seconds per scene in Timed mode
const MAX_MISTAKES = 5; // in Timed mode

const params = new URLSearchParams(location.search);
const shot = params.get('shot'); // deterministic screenshot states

const game = {
  state: 'title', // title | playing | paused | sceneDone | gameDone | gameOver
  mode: 'cozy', // cozy | timed
  sceneIndex: 0,
  found: new Set(),
  foundAt: new Map(),
  score: 0,
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  elapsed: 0,
  totalElapsed: 0,
  lastFoundLabel: '',
  message: '',
  messageUntil: 0,
  wrongMarks: [], // {x,y,until}
  hintMark: null, // {x,y,until}
  shakeUntil: 0,
  crosshair: { x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  stars: 0,
  frozen: false,
};

let buttons = [];
let lastTimestamp = performance.now();

function scene() { return SCENES[game.sceneIndex]; }
function remain() { return scene().diffs.length - game.found.size; }
function now() { return performance.now(); }

function startScene(index, keepScore = true) {
  game.sceneIndex = index;
  game.found = new Set();
  game.foundAt = new Map();
  game.mistakes = 0;
  game.hintsLeft = 3;
  game.hintsUsed = 0;
  game.elapsed = 0;
  game.lastFoundLabel = '';
  game.message = '';
  game.wrongMarks = [];
  game.hintMark = null;
  if (!keepScore) { game.score = 0; game.totalElapsed = 0; }
  game.state = 'playing';
}

function startGame() {
  startScene(0, false);
  playClick();
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function showMessage(msg, ms = 2200) {
  game.message = msg;
  game.messageUntil = now() + ms;
}

// --- core marking -----------------------------------------------------------
function markAt(sx, sy) {
  if (game.state !== 'playing') return;
  const diffs = scene().diffs;
  let best = -1;
  let bestDist = Infinity;
  diffs.forEach((d, i) => {
    const dist = Math.hypot(sx - d.x, sy - d.y);
    if (dist < bestDist) { bestDist = dist; best = i; }
  });
  if (best >= 0 && bestDist <= diffs[best].r + 12) {
    if (game.found.has(best)) {
      showMessage('Already found — keep looking!');
      return;
    }
    game.found.add(best);
    game.foundAt.set(best, now());
    game.lastFoundLabel = diffs[best].label;
    const speedBonus = Math.max(0, 60 - Math.floor(game.elapsed / 4));
    game.score += 150 + speedBonus;
    if (game.hintMark && Math.hypot(game.hintMark.x - diffs[best].x, game.hintMark.y - diffs[best].y) < 4) {
      game.hintMark = null;
    }
    playFound();
    if (remain() === 0) finishScene();
    else showMessage(`Found: ${diffs[best].label}`);
  } else {
    game.mistakes += 1;
    game.score = Math.max(0, game.score - 40);
    game.wrongMarks.push({ x: sx, y: sy, until: now() + 850 });
    game.shakeUntil = now() + 320;
    playWrong();
    if (game.mode === 'timed' && game.mistakes >= MAX_MISTAKES) {
      game.state = 'gameOver';
      showMessage('Too many wrong taps!');
    } else {
      showMessage(game.mode === 'timed'
        ? `Not a difference. ${MAX_MISTAKES - game.mistakes} mistakes left.`
        : 'Not a difference — try again.');
    }
  }
}

function finishScene() {
  game.totalElapsed += game.elapsed;
  const timeBonus = game.mode === 'timed' ? Math.max(0, TIME_LIMIT - Math.floor(game.elapsed)) * 2 : 0;
  game.score += 300 + timeBonus;
  game.stars = 3;
  if (game.mistakes >= 2 || game.hintsUsed >= 2) game.stars = 2;
  if (game.mistakes >= 4 || game.hintsUsed >= 3) game.stars = 1;
  game.state = game.sceneIndex === SCENES.length - 1 ? 'gameDone' : 'sceneDone';
  playFanfare();
}

function useHint() {
  if (game.state !== 'playing') return;
  const missing = scene().diffs.map((d, i) => i).filter((i) => !game.found.has(i));
  if (missing.length === 0) return;
  if (game.hintsLeft <= 0) { showMessage('No hints left in this scene.'); return; }
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - 60);
  const d = scene().diffs[missing[0]];
  game.hintMark = { x: d.x, y: d.y, until: now() + 3000 };
  showMessage('Hint: look inside the pulsing ring.');
  playHint();
}

function nextScene() {
  if (game.state === 'sceneDone') { startScene(game.sceneIndex + 1); playClick(); }
}

// --- drawing helpers --------------------------------------------------------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function label(str, x, y, font, fill, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

function drawButton(id, x, y, w, h, textStr, opts = {}) {
  const active = opts.active;
  ctx.fillStyle = active ? '#ffd166' : 'rgba(38,32,84,0.92)';
  rr(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = active ? '#fff3c4' : 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 2;
  rr(x, y, w, h, 14); ctx.stroke();
  label(textStr, x + w / 2, y + h / 2 + 1, `700 ${opts.size || 19}px "Trebuchet MS", Verdana, sans-serif`,
    active ? '#33235e' : '#ffeec2');
  buttons.push({ id, x, y, w, h });
}

function drawHeader() {
  label('THE TWIN NIGHT MARKETS', 28, 30, '800 25px Georgia, serif', '#ffd166', 'left');
  label(`Scene ${game.sceneIndex + 1} of ${SCENES.length} · ${scene().name}`,
    28, 62, '600 18px "Trebuchet MS", Verdana, sans-serif', '#cdbcf5', 'left');

  // The big remain counter: the heart of the game, impossible to miss.
  const pillW = 380;
  const pillX = (VIEW_W - pillW) / 2;
  ctx.fillStyle = remain() === 0 ? '#06d6a0' : '#ef476f';
  rr(pillX, 14, pillW, 62, 31); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.5;
  rr(pillX, 14, pillW, 62, 31); ctx.stroke();
  label(remain() === 0 ? 'ALL FOUND!' : `${remain()} difference${remain() === 1 ? '' : 's'} remain`,
    VIEW_W / 2, 46, '800 31px "Trebuchet MS", Verdana, sans-serif', '#ffffff');

  const timeStr = game.mode === 'timed'
    ? formatTime(TIME_LIMIT - game.elapsed)
    : formatTime(game.elapsed);
  label(`Score ${game.score}`, VIEW_W - 28, 30, '800 25px "Trebuchet MS", Verdana, sans-serif', '#ffffff', 'right');
  label(`${game.mode === 'timed' ? 'Time left' : 'Time'} ${timeStr} · Mistakes ${game.mistakes}`,
    VIEW_W - 28, 62, '600 18px "Trebuchet MS", Verdana, sans-serif', '#cdbcf5', 'right');
  label('ORIGINAL', PANEL_AX + PANEL_W / 2, 90, '800 17px "Trebuchet MS", Verdana, sans-serif', '#9be7c4');
  label('THE TWIN', PANEL_BX + PANEL_W / 2, 90, '800 17px "Trebuchet MS", Verdana, sans-serif', '#ffb3c1');
}

function drawMarkers(ox, t) {
  for (const i of game.found) {
    const d = scene().diffs[i];
    const age = Math.min(1, (t - (game.foundAt.get(i) || t)) / 380);
    const pop = 1 + Math.sin(age * Math.PI) * 0.35;
    const r = Math.max(24, d.r * 0.72) * pop;
    const pulse = 1 + Math.sin(t / 420 + i) * 0.045;
    ctx.beginPath();
    ctx.arc(ox + d.x, PANEL_Y + d.y, r * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox + d.x, PANEL_Y + d.y, r * pulse + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // check badge
    const bx = ox + d.x + r * 0.72;
    const by = PANEL_Y + d.y - r * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#06d6a0'; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 6, by);
    ctx.lineTo(bx - 1.5, by + 5);
    ctx.lineTo(bx + 7, by - 5);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.stroke();
  }
  if (game.hintMark && t < game.hintMark.until) {
    const phase = (t % 900) / 900;
    for (const panelX of [ox]) {
      ctx.beginPath();
      ctx.arc(panelX + game.hintMark.x, PANEL_Y + game.hintMark.y, 22 + phase * 44, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(76,201,240,${(1 - phase).toFixed(2)})`;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }
  for (const m of game.wrongMarks) {
    if (t > m.until) continue;
    const a = Math.max(0, (m.until - t) / 850);
    ctx.strokeStyle = `rgba(255,60,80,${a.toFixed(2)})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ox + m.x - 15, PANEL_Y + m.y - 15);
    ctx.lineTo(ox + m.x + 15, PANEL_Y + m.y + 15);
    ctx.moveTo(ox + m.x + 15, PANEL_Y + m.y - 15);
    ctx.lineTo(ox + m.x - 15, PANEL_Y + m.y + 15);
    ctx.stroke();
  }
  if (game.crosshair.visible && game.state === 'playing') {
    const cx = ox + game.crosshair.x;
    const cy = PANEL_Y + game.crosshair.y;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy); ctx.lineTo(cx - 10, cy);
    ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 28, cy);
    ctx.moveTo(cx, cy - 28); ctx.lineTo(cx, cy - 10);
    ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + 28);
    ctx.stroke();
  }
}

function drawFooter(t) {
  // progress dots
  const total = scene().diffs.length;
  const dotR = 13;
  const startX = 44;
  for (let i = 0; i < total; i++) {
    const x = startX + i * (dotR * 2 + 10);
    ctx.beginPath(); ctx.arc(x, 688, dotR, 0, Math.PI * 2);
    ctx.fillStyle = game.found.has(i) ? '#06d6a0' : 'rgba(120,110,190,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    if (game.found.has(i)) label('✓', x, 689, '800 16px Verdana, sans-serif', '#ffffff');
    else label('?', x, 689, '800 15px Verdana, sans-serif', '#cdbcf5');
  }
  label(`Found ${game.found.size} of ${total}`, startX + total * (dotR * 2 + 10) + 6, 688,
    '700 19px "Trebuchet MS", Verdana, sans-serif', '#ffffff', 'left');

  const msg = t < game.messageUntil ? game.message
    : (game.lastFoundLabel ? `Last found: ${game.lastFoundLabel}` : 'Click either picture where the twins differ.');
  label(msg, 472, 688, '600 17px "Trebuchet MS", Verdana, sans-serif', '#ffeec2', 'left');

  drawButton('hint', 880, 664, 150, 48, `Hint (H) · ${game.hintsLeft}`);
  drawButton('pause', 1042, 664, 100, 48, game.state === 'paused' ? 'Resume' : 'Pause');
  drawButton('sound', 1154, 664, 102, 48, isMuted() ? 'Sound off' : 'Sound on');

  drawButton('restart', 28, 726, 170, 50, 'Restart scene (R)');
  drawButton('menu', 210, 726, 130, 50, 'Menu');
  label('Arrows + Enter mark · H hint · P pause · R restart · N next · M mute',
    VIEW_W / 2 + 60, 751, '600 17px "Trebuchet MS", Verdana, sans-serif', '#a99ad6');
  if (game.state === 'sceneDone') drawButton('next', 1042, 726, 214, 50, 'Next scene (N) →', { active: true });
}

function drawOverlayCard(w, h) {
  ctx.fillStyle = 'rgba(10,8,36,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(30,24,74,0.97)';
  rr(x, y, w, h, 26); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  rr(x, y, w, h, 26); ctx.stroke();
  return { x, y };
}

function drawTitle() {
  const { x, y } = drawOverlayCard(760, 560);
  label('THE TWIN', VIEW_W / 2, y + 66, '800 58px Georgia, serif', '#ffd166');
  label('NIGHT MARKETS', VIEW_W / 2, y + 124, '800 58px Georgia, serif', '#ffffff');
  label('Two pictures. Eight sneaky differences. One sharp eye.', VIEW_W / 2, y + 168,
    '600 21px "Trebuchet MS", Verdana, sans-serif', '#cdbcf5');
  label('Click either twin where they differ — markers ring both pictures.', VIEW_W / 2, y + 202,
    '600 19px "Trebuchet MS", Verdana, sans-serif', '#ffeec2');
  label('Harbor Festival  ·  Night Market Lane  ·  Moon Garden', VIEW_W / 2, y + 240,
    '700 19px "Trebuchet MS", Verdana, sans-serif', '#9be7c4');
  drawButton('mode-cozy', x + 130, y + 272, 230, 56, 'Cozy — no clock', { active: game.mode === 'cozy', size: 20 });
  drawButton('mode-timed', x + 400, y + 272, 230, 56, 'Timed — 4:00', { active: game.mode === 'timed', size: 20 });
  label(game.mode === 'cozy'
    ? 'Relax, take your time, 3 hints per scene.'
    : 'Beat the clock; 5 wrong taps end the scene.', VIEW_W / 2, y + 356,
    '600 18px "Trebuchet MS", Verdana, sans-serif', '#cdbcf5');
  drawButton('start', x + 230, y + 386, 300, 68, '▶  Start hunting', { active: true, size: 26 });
  label('Mouse or arrows + Enter · H hint · P pause · R restart', VIEW_W / 2, y + 496,
    '600 17px "Trebuchet MS", Verdana, sans-serif', '#a99ad6');
}

function drawStars(cx, cy) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 74;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const ang = -Math.PI / 2 + (p * Math.PI) / 5;
      const rad = p % 2 === 0 ? 30 : 13;
      const px = x + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < game.stars ? '#ffd166' : 'rgba(140,130,200,0.4)';
    ctx.fill();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawEndCards() {
  if (game.state === 'paused') {
    const { y } = drawOverlayCard(520, 330);
    label('Paused', VIEW_W / 2, y + 70, '800 48px Georgia, serif', '#ffd166');
    label(`${remain()} differences still hiding in ${scene().name}.`, VIEW_W / 2, y + 122,
      '600 20px "Trebuchet MS", Verdana, sans-serif', '#ffeec2');
    drawButton('resume', VIEW_W / 2 - 130, y + 158, 260, 58, 'Resume (P)', { active: true, size: 23 });
    drawButton('menu', VIEW_W / 2 - 130, y + 232, 260, 52, 'Back to menu', { size: 20 });
  } else if (game.state === 'sceneDone' || game.state === 'gameDone') {
    const done = game.state === 'gameDone';
    const { y } = drawOverlayCard(640, 430);
    label(done ? 'All three markets solved!' : `${scene().name} solved!`, VIEW_W / 2, y + 62,
      '800 42px Georgia, serif', '#ffd166');
    drawStars(VIEW_W / 2, y + 128);
    label(`Score ${game.score} · Time ${formatTime(done ? game.totalElapsed : game.elapsed)} · Mistakes ${game.mistakes} · Hints ${game.hintsUsed}`,
      VIEW_W / 2, y + 188, '700 20px "Trebuchet MS", Verdana, sans-serif', '#ffffff');
    label(done ? 'Every twin matched. The lanterns approve.' : 'The next twin is already hiding its changes…',
      VIEW_W / 2, y + 226, '600 19px "Trebuchet MS", Verdana, sans-serif', '#cdbcf5');
    if (done) drawButton('again', VIEW_W / 2 - 150, y + 262, 300, 62, 'Play again', { active: true, size: 24 });
    else drawButton('next', VIEW_W / 2 - 150, y + 262, 300, 62, 'Next scene (N) →', { active: true, size: 24 });
    drawButton('menu', VIEW_W / 2 - 110, y + 342, 220, 50, 'Menu', { size: 20 });
  } else if (game.state === 'gameOver') {
    const { y } = drawOverlayCard(600, 380);
    label('The twins win this round', VIEW_W / 2, y + 66, '800 40px Georgia, serif', '#ff8fab');
    label(`${remain()} differences stayed hidden in ${scene().name}.`, VIEW_W / 2, y + 118,
      '600 20px "Trebuchet MS", Verdana, sans-serif', '#ffeec2');
    label(`Score ${game.score}`, VIEW_W / 2, y + 158, '700 22px "Trebuchet MS", Verdana, sans-serif', '#ffffff');
    drawButton('retry', VIEW_W / 2 - 140, y + 196, 280, 60, 'Try this scene again', { active: true, size: 22 });
    drawButton('menu', VIEW_W / 2 - 110, y + 276, 220, 50, 'Menu', { size: 20 });
  }
}

function render(t) {
  buttons = [];
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#191238');
  bg.addColorStop(0.6, '#241a52');
  bg.addColorStop(1, '#120d30');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // faint background lanterns
  for (let i = 0; i < 14; i++) {
    const x = 40 + i * 92;
    const y = 18 + ((i * 37) % 60);
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,209,102,0.35)'; ctx.fill();
  }

  const shake = t < game.shakeUntil ? Math.sin(t / 18) * 5 : 0;
  drawHeader();
  ctx.save();
  ctx.translate(shake, 0);
  drawScene(ctx, scene().id, 'A', PANEL_AX, PANEL_Y);
  drawScene(ctx, scene().id, 'B', PANEL_BX, PANEL_Y);
  drawMarkers(PANEL_AX, t);
  drawMarkers(PANEL_BX, t);
  ctx.restore();
  drawFooter(t);
  if (game.state === 'title') drawTitle();
  else drawEndCards();
}

function frame(ts) {
  const dt = Math.min(0.1, (ts - lastTimestamp) / 1000);
  lastTimestamp = ts;
  if (game.state === 'playing' && !game.frozen) {
    game.elapsed += dt;
    if (game.mode === 'timed' && game.elapsed >= TIME_LIMIT) {
      game.elapsed = TIME_LIMIT;
      game.state = 'gameOver';
      showMessage('Time is up!');
    }
  }
  render(game.frozen ? 100000 : ts);
  requestAnimationFrame(frame);
}

// --- input ------------------------------------------------------------------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function handleButton(id) {
  if (id === 'start' || id === 'again') startGame();
  else if (id === 'mode-cozy') { game.mode = 'cozy'; playClick(); }
  else if (id === 'mode-timed') { game.mode = 'timed'; playClick(); }
  else if (id === 'hint') useHint();
  else if (id === 'pause') {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
    playClick();
  } else if (id === 'resume') { game.state = 'playing'; playClick(); }
  else if (id === 'restart' || id === 'retry') { startScene(game.sceneIndex); playClick(); }
  else if (id === 'menu') { game.state = 'title'; playClick(); }
  else if (id === 'next') nextScene();
  else if (id === 'sound') { setMuted(!isMuted()); if (!isMuted()) playClick(); }
}

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (game.state !== 'playing') return;
  for (const ox of [PANEL_AX, PANEL_BX]) {
    if (p.x >= ox && p.x <= ox + PANEL_W && p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
      game.crosshair.x = p.x - ox;
      game.crosshair.y = p.y - PANEL_Y;
      markAt(p.x - ox, p.y - PANEL_Y);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  const step = event.shiftKey ? 28 : 14;
  if (key.startsWith('arrow')) {
    game.crosshair.visible = true;
    if (key === 'arrowleft') game.crosshair.x -= step;
    if (key === 'arrowright') game.crosshair.x += step;
    if (key === 'arrowup') game.crosshair.y -= step;
    if (key === 'arrowdown') game.crosshair.y += step;
    game.crosshair.x = Math.max(8, Math.min(PANEL_W - 8, game.crosshair.x));
    game.crosshair.y = Math.max(8, Math.min(PANEL_H - 8, game.crosshair.y));
  } else if (key === 'enter' || key === ' ') {
    if (game.state === 'title') startGame();
    else if (game.state === 'sceneDone') nextScene();
    else { game.crosshair.visible = true; markAt(game.crosshair.x, game.crosshair.y); }
  } else if (key === 'h') useHint();
  else if (key === 'p') handleButton('pause');
  else if (key === 'r' && game.state !== 'title') startScene(game.sceneIndex);
  else if (key === 'n') nextScene();
  else if (key === 'm') handleButton('sound');
});

// --- deterministic screenshot states (real gameplay, pre-marked) ------------
function applyShotState(name) {
  game.frozen = true;
  const setup = (index, foundIdx, score, elapsed, mistakes, hintsLeft, labelText) => {
    game.sceneIndex = index;
    game.state = 'playing';
    game.found = new Set(foundIdx);
    game.foundAt = new Map(foundIdx.map((i) => [i, 99000]));
    game.score = score;
    game.elapsed = elapsed;
    game.mistakes = mistakes;
    game.hintsLeft = hintsLeft;
    game.lastFoundLabel = labelText;
  };
  if (name === 'cover') setup(0, [0, 1, 3], 1250, 84, 1, 3, 'TEA became PIE');
  else if (name === 'market') {
    setup(1, [1, 3, 5], 1980, 132, 1, 2, 'NOODLES became DUMPLINGS');
    const d = scene().diffs[6];
    game.hintMark = { x: d.x, y: d.y, until: 200000 };
    game.message = 'Hint: look inside the pulsing ring.';
    game.messageUntil = 200000;
  } else if (name === 'garden') setup(2, [0, 2], 940, 67, 0, 3, 'The gate sign changed');
  else if (name === 'win') {
    setup(2, [0, 1, 2, 3, 4, 5, 6, 7], 4210, 186, 1, 2, 'The bench cushion changed colour');
    game.totalElapsed = 186;
    game.hintsUsed = 1;
    game.stars = 3;
    game.state = 'gameDone';
  } else if (name === 'title') {
    setup(0, [0, 1, 3], 0, 0, 0, 3, '');
    game.state = 'title';
  }
}

if (shot) applyShotState(shot);
requestAnimationFrame(frame);
