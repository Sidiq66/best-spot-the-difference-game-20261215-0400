// Deterministic canvas painting for the three twin scenes.
// drawScene(ctx, sceneId, variant, ox, oy) paints one 604x540 panel at
// (ox, oy). variant is 'A' (original) or 'B' (the twin with the changes
// listed in scenes.js applied). Same inputs always paint the same picture,
// which is what makes the screenshots honest renders of real gameplay.

const W = 604;
const H = 540;

// Small seeded PRNG so stars, sparkles and petals never move between panels.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function line(ctx, x1, y1, x2, y2, stroke, width = 2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function text(ctx, str, x, y, font, fill, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

function sky(ctx, top, mid, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function stars(ctx, seed, count, maxY = 260) {
  const rnd = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * W;
    const y = rnd() * maxY;
    const r = 0.8 + rnd() * 1.9;
    const a = 0.35 + rnd() * 0.65;
    circle(ctx, x, y, r, `rgba(255,244,200,${a.toFixed(2)})`);
    if (r > 2.2) {
      line(ctx, x - 6, y, x + 6, y, 'rgba(255,244,200,0.35)', 1);
      line(ctx, x, y - 6, x, y + 6, 'rgba(255,244,200,0.35)', 1);
    }
  }
}

function moon(ctx, x, y, r, ring = false) {
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,230,160,0.55)');
  glow.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  circle(ctx, x, y, r, '#ffe9a8');
  circle(ctx, x - r * 0.35, y - r * 0.2, r * 0.16, '#f2d488');
  circle(ctx, x + r * 0.3, y + r * 0.35, r * 0.12, '#f2d488');
  circle(ctx, x + r * 0.45, y - r * 0.4, r * 0.09, '#f2d488');
  if (ring) {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.55, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
}

function lantern(ctx, x, y, r, body, cap = '#7a2e2e') {
  const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.4);
  glow.addColorStop(0, 'rgba(255,190,90,0.5)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  ellipse(ctx, x, y, r * 0.82, r, body);
  ctx.strokeStyle = 'rgba(90,30,20,0.45)';
  ctx.lineWidth = 1.6;
  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, r * 0.82 * Math.cos(k * 1.2)), r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = cap;
  ctx.fillRect(x - r * 0.42, y - r - 5, r * 0.84, 7);
  ctx.fillRect(x - r * 0.42, y + r - 2, r * 0.84, 7);
  line(ctx, x, y + r + 5, x, y + r + 20, '#ffd166', 3);
  circle(ctx, x, y + r + 24, 4, '#ffd166');
}

function starLantern(ctx, x, y, r, body) {
  const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.4);
  glow.addColorStop(0, 'rgba(255,190,90,0.5)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.48;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = '#7a2e2e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  circle(ctx, x, y, 5, '#fff3c4');
}

function lanternString(ctx, x1, y1, x2, y2, sag, items) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  ctx.strokeStyle = 'rgba(20,16,40,0.8)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (const it of items) {
    const t = it.t;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    line(ctx, x, y, x, y + 12, 'rgba(20,16,40,0.8)', 2);
    lantern(ctx, x, y + 12 + it.r, it.r, it.color);
  }
}

function cat(ctx, x, y, s, fur = '#2b2b3d', collar = '#ff5d73') {
  // Sitting cat, side profile facing left, tail curled round its paws.
  ellipse(ctx, x, y, 26 * s, 20 * s, fur); // haunch
  ellipse(ctx, x - 14 * s, y - 16 * s, 16 * s, 22 * s, fur); // chest
  circle(ctx, x - 20 * s, y - 42 * s, 15 * s, fur); // head
  poly(ctx, [[x - 32 * s, y - 50 * s], [x - 30 * s, y - 68 * s], [x - 20 * s, y - 56 * s]], fur);
  poly(ctx, [[x - 16 * s, y - 56 * s], [x - 8 * s, y - 70 * s], [x - 6 * s, y - 52 * s]], fur);
  poly(ctx, [[x - 29 * s, y - 54 * s], [x - 28 * s, y - 63 * s], [x - 23 * s, y - 56 * s]], '#ff9fb0');
  circle(ctx, x - 26 * s, y - 44 * s, 2.6 * s, '#ffd166'); // eye
  ctx.beginPath(); // tail
  ctx.arc(x + 8 * s, y + 6 * s, 26 * s, 0.15, Math.PI * 1.05);
  ctx.strokeStyle = fur;
  ctx.lineWidth = 8 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath(); // collar
  ctx.arc(x - 18 * s, y - 30 * s, 13 * s, 0.3, Math.PI - 0.2);
  ctx.strokeStyle = collar;
  ctx.lineWidth = 4.5 * s;
  ctx.stroke();
  circle(ctx, x - 28 * s, y - 20 * s, 4 * s, '#ffd166'); // bell
  ellipse(ctx, x - 24 * s, y + 16 * s, 12 * s, 5 * s, fur); // paw
}

function signBoard(ctx, x, y, w, h, label, bg = '#5b3a29', fg = '#ffe9a8') {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, x - w / 2 + 4, y - h / 2 + 5, w, h, 8);
  ctx.fill();
  ctx.fillStyle = bg;
  rr(ctx, x - w / 2, y - h / 2, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  rr(ctx, x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10, 6);
  ctx.stroke();
  const fit = Math.min(30, h * 0.52, (w - 18) / (label.length * 0.6));
  text(ctx, label, x, y + 1, `700 ${fit}px Georgia, serif`, fg);
}

function building(ctx, x, yBase, w, h, wall, roof, litWindows, seed) {
  ctx.fillStyle = wall;
  ctx.fillRect(x, yBase - h, w, h);
  poly(ctx, [[x - 10, yBase - h], [x + w / 2, yBase - h - 42], [x + w + 10, yBase - h]], roof);
  const rnd = seeded(seed);
  const cols = Math.max(2, Math.floor(w / 42));
  const rows = Math.max(2, Math.floor(h / 52));
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const wx = x + 14 + c * ((w - 28) / Math.max(1, cols - 1 || 1)) - 9;
      const wy = yBase - h + 22 + r * 48;
      if (wy > yBase - 34) continue;
      const roll = rnd();
      const lit = litWindows.includes(`${c},${r}`) || roll > 0.55;
      ctx.fillStyle = lit ? '#ffd98a' : '#232946';
      rr(ctx, wx, wy, 18, 24, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1.5;
      rr(ctx, wx, wy, 18, 24, 3);
      ctx.stroke();
      line(ctx, wx + 9, wy, wx + 9, wy + 24, 'rgba(0,0,0,0.35)', 1.5);
    }
  }
}

// ---------------- Scene 1: Harbor Festival ----------------
function drawHarbor(ctx, B) {
  sky(ctx, '#141b4d', '#2b2a6e', '#6a3d7a');
  stars(ctx, 11, 90, 240);
  moon(ctx, 512, 74, B ? 26 : 38); // diff 1: moon shrank
  if (B) { // diff 7: a gull arrived
    ctx.strokeStyle = '#e8ecff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(58, 74, 17, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(92, 74, 17, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ellipse(ctx, 75, 70, 9, 6, '#e8ecff');
    poly(ctx, [[84, 70], [96, 73], [84, 76]], '#ffb703');
  }
  // distant hills + lighthouse
  poly(ctx, [[0, 330], [120, 258], [260, 330]], '#1d2350');
  poly(ctx, [[330, 330], [480, 248], [604, 330]], '#1d2350');
  ctx.fillStyle = '#e8ecff';
  ctx.fillRect(560, 196, 22, 92);
  ctx.fillStyle = '#e63946';
  ctx.fillRect(560, 218, 22, 16);
  ctx.fillRect(560, 252, 22, 16);
  poly(ctx, [[556, 196], [571, 176], [586, 196]], '#2b2b3d');
  circle(ctx, 571, 190, 6, '#ffe9a8');
  poly(ctx, [[571, 190], [470, 160], [470, 196]], 'rgba(255,233,168,0.16)');

  // harbour buildings
  building(ctx, 24, 356, 128, 150, '#3d348b', '#241f5e', ['1,0', '0,1'], 21);
  building(ctx, 300, 356, 150, 176, '#463a8f', '#241f5e', B ? [] : ['1,0'], 22); // diff 6 window
  building(ctx, 462, 356, 118, 132, '#3d348b', '#241f5e', ['0,0'], 23);
  // the named window, drawn big and unambiguous
  ctx.fillStyle = B ? '#232946' : '#ffd98a';
  rr(ctx, 360, 202, 24, 30, 4); ctx.fill();
  ctx.strokeStyle = '#171233'; ctx.lineWidth = 2.5;
  rr(ctx, 360, 202, 24, 30, 4); ctx.stroke();
  line(ctx, 372, 202, 372, 232, '#171233', 2);

  // tea house stall centre
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(196, 300, 140, 66);
  poly(ctx, [[184, 302], [266, 258], [348, 302]], '#b23a48');
  for (let i = 0; i < 6; i++) {
    poly(ctx, [[196 + i * 24, 292 - Math.abs(i - 2.5) * 4], [208 + i * 24, 292 - Math.abs(i - 2.5) * 4],
      [202 + i * 24, 306 - Math.abs(i - 2.5) * 4]], i % 2 ? '#f4f1de' : '#e63946');
  }
  signBoard(ctx, 262, 292, 104, 44, B ? 'PIE' : 'TEA'); // diff 4
  for (let i = 0; i < 4; i++) { // cups on the counter
    ctx.fillStyle = ['#ffd166', '#06d6a0', '#ef476f', '#4cc9f0'][i];
    rr(ctx, 212 + i * 30, 338, 18, 14, 3); ctx.fill();
  }

  lanternString(ctx, -6, 96, 300, 70, 66, [
    { t: 0.18, r: 17, color: '#ff5964' },
    { t: 0.42, r: 20, color: B ? '#06d6a0' : '#ffb703' }, // diff 2 (near 118,158)
    { t: 0.68, r: 17, color: '#ef476f' },
    { t: 0.9, r: 15, color: '#ffd166' },
  ]);
  lanternString(ctx, 300, 66, 612, 104, 58, [
    { t: 0.2, r: 16, color: '#4cc9f0' },
    { t: 0.48, r: 19, color: '#ff5964' },
    { t: 0.76, r: 16, color: '#ffd166' },
  ]);

  // water
  const wg = ctx.createLinearGradient(0, 356, 0, H);
  wg.addColorStop(0, '#1b3a6b');
  wg.addColorStop(1, '#0d1b3e');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 356, W, H - 356);
  const rnd = seeded(31);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W;
    const y = 366 + rnd() * 160;
    const len = 12 + rnd() * 42;
    line(ctx, x, y, x + len, y, `rgba(140,200,255,${(0.12 + rnd() * 0.3).toFixed(2)})`, 2.5);
  }
  // moon + lantern reflections
  for (let i = 0; i < 9; i++) {
    line(ctx, 492 + (i % 3) * 14, 372 + i * 17, 530 + (i % 3) * 10, 372 + i * 17, 'rgba(255,233,168,0.4)', 4);
  }

  // sail boat left (diff 5: sail stripe)
  line(ctx, 148, 300, 148, 424, '#3a2a1a', 6);
  poly(ctx, [[154, 308], [154, 408], [226, 408]], '#f4f1de');
  if (!B) poly(ctx, [[154, 356], [154, 386], [196, 386], [178, 356]], '#e63946');
  poly(ctx, [[142, 322], [142, 408], [92, 408]], '#ffd166');
  poly(ctx, [[74, 424], [238, 424], [212, 458], [100, 458]], '#8a4b2a');
  ctx.fillStyle = '#6d3a1f';
  ctx.fillRect(74, 424, 164, 10);
  lantern(ctx, 148, 292, 13, '#ff5964');
  circle(ctx, 120, 440, 7, '#ffd98a');
  circle(ctx, 160, 440, 7, '#ffd98a');
  circle(ctx, 196, 440, 7, '#ffd98a');

  // small boat right
  poly(ctx, [[392, 452], [512, 452], [488, 480], [414, 480]], '#5b3a29');
  line(ctx, 452, 452, 452, 398, '#3a2a1a', 5);
  lantern(ctx, 452, 386, 14, '#06d6a0');

  // dock foreground
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(0, 486, W, 54);
  for (let x = 8; x < W; x += 52) {
    ctx.fillStyle = '#5b3f27';
    ctx.fillRect(x, 490, 44, 46);
  }
  line(ctx, 0, 486, W, 486, '#2e1f12', 4);
  if (!B) cat(ctx, 452, 468, 1.05); // diff 3: dock cat (sits on dock edge)
  // fish crate (diff 8)
  ctx.fillStyle = B ? '#4361ee' : '#b5651d';
  rr(ctx, 516, 462, 64, 48, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3;
  rr(ctx, 516, 462, 64, 48, 5); ctx.stroke();
  line(ctx, 516, 486, 580, 486, 'rgba(0,0,0,0.4)', 3);
  for (const [fx, fy] of [[534, 456], [556, 452], [546, 464]]) {
    ellipse(ctx, fx, fy, 15, 7, '#a8dadc');
    poly(ctx, [[fx + 13, fy], [fx + 24, fy - 7], [fx + 24, fy + 7]], '#7fb8c9');
    circle(ctx, fx - 8, fy - 2, 2.2, '#17304a');
  }
  // barrels left
  for (const bx of [36, 84]) {
    ctx.fillStyle = '#7a4a26';
    rr(ctx, bx, 446, 40, 56, 9); ctx.fill();
    line(ctx, bx, 462, bx + 40, 462, '#4a2c14', 4);
    line(ctx, bx, 486, bx + 40, 486, '#4a2c14', 4);
  }
}

// ---------------- Scene 2: Night Market Lane ----------------
function drawMarket(ctx, B) {
  sky(ctx, '#1a1033', '#3a1c5e', '#7a2e5e');
  stars(ctx, 41, 60, 200);
  moon(ctx, 548, 62, 30);
  // back buildings
  building(ctx, 8, 330, 120, 190, '#33255e', '#1d1440', ['0,1'], 51);
  building(ctx, 470, 330, 126, 206, '#3a2a66', '#1d1440', B ? ['1,1'] : [], 52);
  // named window right (diff 6)
  ctx.fillStyle = B ? '#ffd98a' : '#232946';
  rr(ctx, 528, 224, 24, 30, 4); ctx.fill();
  ctx.strokeStyle = '#120b2e'; ctx.lineWidth = 2.5;
  rr(ctx, 528, 224, 24, 30, 4); ctx.stroke();
  line(ctx, 540, 224, 540, 254, '#120b2e', 2);

  // pennant string (diff 7: one flag missing in B)
  ctx.beginPath();
  ctx.moveTo(60, 66);
  ctx.quadraticCurveTo(300, 132, 540, 60);
  ctx.strokeStyle = 'rgba(15,10,35,0.85)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const flagCols = ['#ff5964', '#ffd166', '#06d6a0', '#4cc9f0', '#ef476f', '#ffb703', '#06d6a0', '#ff5964'];
  for (let i = 0; i < 8; i++) {
    if (B && i === 3) continue; // the missing pennant near (250,92)
    const t = 0.08 + i * 0.12;
    const x = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * 300 + t * t * 540;
    const y = (1 - t) * (1 - t) * 66 + 2 * (1 - t) * t * 132 + t * t * 60;
    poly(ctx, [[x - 15, y], [x + 15, y], [x, y + 34]], flagCols[i]);
  }

  // left stall with striped awning (diff 1)
  ctx.fillStyle = '#5b3a29';
  ctx.fillRect(24, 250, 176, 150);
  for (let i = 0; i < 6; i++) {
    const c1 = B ? '#f4f1de' : '#e63946';
    const c2 = B ? '#e63946' : '#f4f1de';
    poly(ctx, [[16 + i * 32, 196], [48 + i * 32, 196], [56 + i * 32, 252], [8 + i * 32, 252]],
      i % 2 === 0 ? c1 : c2);
  }
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(24, 356, 176, 16);
  for (let i = 0; i < 5; i++) { // jars of sweets
    const jx = 44 + i * 34;
    ctx.fillStyle = 'rgba(200,235,255,0.35)';
    rr(ctx, jx, 316, 26, 40, 6); ctx.fill();
    circle(ctx, jx + 8, 342, 6, ['#ff5964', '#ffd166', '#06d6a0', '#ef476f', '#4cc9f0'][i]);
    circle(ctx, jx + 17, 334, 6, ['#ffd166', '#ef476f', '#4cc9f0', '#ff5964', '#06d6a0'][i]);
    circle(ctx, jx + 12, 326, 5, '#fff3c4');
    ctx.fillStyle = '#b23a48';
    ctx.fillRect(jx + 2, 310, 22, 8);
  }
  signBoard(ctx, 196, 318, 168, 46, B ? 'DUMPLINGS' : 'NOODLES'); // diff 4
  // steam bowls under sign
  for (let i = 0; i < 3; i++) {
    const bx = 150 + i * 46;
    poly(ctx, [[bx - 18, 392], [bx + 18, 392], [bx + 10, 410], [bx - 10, 410]], '#f4f1de');
    ellipse(ctx, bx, 392, 18, 5, '#ffb703');
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - 5, 384);
    ctx.bezierCurveTo(bx - 12, 372, bx + 4, 366, bx - 3, 354);
    ctx.stroke();
  }

  // centre arch + big lantern (diff 2)
  line(ctx, 268, 400, 268, 170, '#4a2c14', 10);
  line(ctx, 420, 400, 420, 170, '#4a2c14', 10);
  poly(ctx, [[248, 176], [344, 128], [440, 176], [424, 192], [344, 152], [264, 192]], '#8a3324');
  if (B) starLantern(ctx, 486, 132, 34, '#ffd166');
  else lantern(ctx, 486, 132, 30, '#ff5964');
  lantern(ctx, 344, 216, 26, '#ffb703');
  lanternString(ctx, 268, 190, 420, 190, 34, [
    { t: 0.25, r: 14, color: '#06d6a0' },
    { t: 0.75, r: 14, color: '#ef476f' },
  ]);
  // hanging silk bolts
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#7209b7', '#4361ee', '#f72585', '#06d6a0'][i];
    rr(ctx, 286 + i * 34, 268, 24, 96, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(286 + i * 34, 268, 7, 96);
  }

  // right spice stall (diff 5 jar)
  ctx.fillStyle = '#5b3a29';
  ctx.fillRect(448, 300, 140, 104);
  poly(ctx, [[438, 302], [518, 262], [598, 302]], '#2a9d8f');
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(448, 372, 140, 14);
  const jarCols = ['#e63946', '#ffb703', B ? '#4361ee' : '#ef476f', '#06d6a0'];
  for (let i = 0; i < 4; i++) {
    const jx = 462 + i * 32;
    poly(ctx, [[jx, 372], [jx + 5, 338], [jx + 21, 338], [jx + 26, 372]], jarCols[i]);
    ellipse(ctx, jx + 13, 338, 8, 4, '#fff3c4');
  }
  // spice mounds
  for (let i = 0; i < 3; i++) {
    poly(ctx, [[466 + i * 42, 404], [484 + i * 42, 380], [502 + i * 42, 404]],
      ['#ff7b00', '#d90429', '#ffb703'][i]);
  }

  // street
  ctx.fillStyle = '#2e2148';
  ctx.fillRect(0, 404, W, H - 404);
  const rnd = seeded(61);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W;
    const y = 414 + rnd() * 112;
    ellipse(ctx, x, y, 16 + rnd() * 22, 5 + rnd() * 4, 'rgba(150,130,220,0.16)');
  }
  ellipse(ctx, 302, 478, 260, 30, 'rgba(255,183,3,0.10)');

  // paper umbrella left foreground (diff 8: a panel recoloured/gone)
  line(ctx, 84, 540, 84, 452, '#3a2a1a', 6);
  for (let i = 0; i < 6; i++) {
    const a1 = Math.PI + (i * Math.PI) / 6;
    const a2 = Math.PI + ((i + 1) * Math.PI) / 6;
    const col = B && i === 2 ? '#2e2148' : (i % 2 ? '#ffd166' : '#ef476f');
    ctx.beginPath();
    ctx.moveTo(84, 470);
    ctx.arc(84, 470, 72, a1, a2);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,20,40,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  circle(ctx, 84, 398, 6, '#ffd166');

  // crates + oranges centre-right
  ctx.fillStyle = '#7a4a26';
  rr(ctx, 452, 452, 96, 56, 5); ctx.fill();
  line(ctx, 452, 480, 548, 480, 'rgba(0,0,0,0.4)', 3);
  for (let i = 0; i < 6; i++) circle(ctx, 468 + (i % 3) * 30, 448 - Math.floor(i / 3) * 18, 13, '#ff8c42');
  for (let i = 0; i < 6; i++) circle(ctx, 468 + (i % 3) * 30, 444 - Math.floor(i / 3) * 18, 3, '#2a9d8f');

  if (B) cat(ctx, 318, 462, 1.05, '#3d348b', '#ffd166'); // diff 3: cat appears
  else { // a cushion where the cat will be, so the spot is not empty
    ellipse(ctx, 310, 486, 42, 13, '#7209b7');
    ellipse(ctx, 310, 480, 34, 10, '#9d4edd');
  }
}

// ---------------- Scene 3: Moon Garden ----------------
function drawGarden(ctx, B) {
  sky(ctx, '#0d2b3e', '#144552', '#1d6a5e');
  stars(ctx, 71, 80, 220);
  moon(ctx, 96, 80, 36, B); // diff 1: ring appears
  // fireflies
  const rnd = seeded(73);
  for (let i = 0; i < 26; i++) {
    const x = 30 + rnd() * 544;
    const y = 120 + rnd() * 300;
    circle(ctx, x, y, 2.4, 'rgba(255,240,150,0.9)');
    circle(ctx, x, y, 6, 'rgba(255,240,150,0.18)');
  }
  // hills + bamboo fence
  poly(ctx, [[0, 300], [180, 210], [380, 300]], '#123c33');
  poly(ctx, [[300, 300], [470, 196], [604, 300]], '#0f352d');
  ctx.fillStyle = '#7a5c33';
  ctx.fillRect(0, 286, W, 8);
  ctx.fillRect(0, 322, W, 8);
  for (let x = 10; x < W; x += 34) {
    ctx.fillStyle = x % 68 === 10 ? '#97753f' : '#86662f';
    rr(ctx, x, 272, 14, 76, 6); ctx.fill();
  }

  // apple tree left (diff 7: an apple falls)
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(196, 330); ctx.quadraticCurveTo(204, 250, 210, 196); ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(208, 220); ctx.quadraticCurveTo(160, 190, 132, 168); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(210, 204); ctx.quadraticCurveTo(258, 180, 286, 158); ctx.stroke();
  for (const [cx, cy, cr] of [[150, 150, 58], [216, 118, 66], [282, 150, 54], [212, 172, 60]]) {
    circle(ctx, cx, cy, cr, '#1e6a4a');
    circle(ctx, cx - cr * 0.3, cy - cr * 0.3, cr * 0.55, '#27855c');
  }
  const apples = [[140, 138], [210, 150], [262, 128], [186, 104], [240, 186], [164, 196]];
  apples.forEach(([ax, ay], i) => {
    if (B && i === 1) return; // the fallen apple near (210,150)
    circle(ctx, ax, ay, 11, '#e63946');
    circle(ctx, ax - 4, ay - 4, 3.5, 'rgba(255,255,255,0.55)');
    line(ctx, ax, ay - 11, ax + 3, ay - 18, '#4a3220', 2.5);
    ellipse(ctx, ax + 9, ay - 16, 7, 3.5, '#38b000', -0.5);
  });
  if (B) { circle(ctx, 226, 344, 11, '#e63946'); circle(ctx, 222, 340, 3.5, 'rgba(255,255,255,0.55)'); }

  // owl branch right (diff 2)
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(604, 150); ctx.quadraticCurveTo(520, 176, 448, 188); ctx.stroke();
  for (const [cx, cy, cr] of [[566, 108, 52], [512, 92, 44], [590, 160, 42]]) {
    circle(ctx, cx, cy, cr, '#1a5c40');
    circle(ctx, cx - 14, cy - 14, cr * 0.5, '#23754f');
  }
  if (!B) {
    ellipse(ctx, 470, 158, 24, 30, '#8a5a33'); // body
    ellipse(ctx, 470, 168, 15, 20, '#e8cfa8'); // belly
    circle(ctx, 470, 130, 20, '#8a5a33'); // head
    poly(ctx, [[454, 118], [458, 102], [466, 116]], '#8a5a33');
    poly(ctx, [[486, 118], [482, 102], [474, 116]], '#8a5a33');
    circle(ctx, 462, 130, 8, '#fff3c4');
    circle(ctx, 478, 130, 8, '#fff3c4');
    circle(ctx, 462, 130, 3.6, '#1a1a2e');
    circle(ctx, 478, 130, 3.6, '#1a1a2e');
    poly(ctx, [[466, 138], [474, 138], [470, 146]], '#ffb703');
    ellipse(ctx, 448, 160, 8, 20, '#6d4525', 0.3);
    ellipse(ctx, 492, 160, 8, 20, '#6d4525', -0.3);
  }

  // garden gate centre (diff 3 sign)
  ctx.fillStyle = '#8a3324';
  ctx.fillRect(262, 216, 16, 150);
  ctx.fillRect(326, 216, 16, 150);
  poly(ctx, [[238, 222], [302, 182], [366, 222], [350, 238], [302, 208], [254, 238]], '#5e2418');
  ctx.fillStyle = '#8a3324';
  ctx.fillRect(252, 240, 100, 12);
  signBoard(ctx, 302, 250, 112, 40, B ? 'POND' : 'GARDEN', '#3d2b1f');
  lantern(ctx, 238, 286, 16, '#ffd166');
  lantern(ctx, 366, 286, 16, '#ff5964');

  // ground + path
  ctx.fillStyle = '#175c43';
  ctx.fillRect(0, 348, W, H - 348);
  poly(ctx, [[272, 366], [332, 366], [372, 540], [232, 540]], '#c9b18c');
  for (let i = 0; i < 6; i++) {
    ellipse(ctx, 302 + (i % 2 ? 14 : -14), 388 + i * 26, 30 - i * 1.5, 9, '#b39a72');
  }
  const rnd2 = seeded(79);
  for (let i = 0; i < 60; i++) {
    const x = rnd2() * W;
    const y = 356 + rnd2() * 170;
    line(ctx, x, y, x + 3, y - 9, 'rgba(80,220,150,0.5)', 2);
  }

  // flower bed left (diff 4: red flower gone)
  const flowers = [
    [96, 402, '#ef476f'], [150, 420, '#e63946'], [196, 400, '#ffd166'],
    [120, 452, '#f72585'], [180, 458, '#ff8fab'], [70, 452, '#ffb703'],
    [222, 440, '#ef476f'], [140, 486, '#ffd166'],
  ];
  flowers.forEach(([fx, fy, col], i) => {
    line(ctx, fx, fy + 26, fx, fy, '#2a9d5c', 3.5);
    ellipse(ctx, fx - 8, fy + 16, 9, 4, '#2a9d5c', -0.6);
    if (B && i === 1) return;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circle(ctx, fx + Math.cos(a) * 9, fy + Math.sin(a) * 9, 8, col);
    }
    circle(ctx, fx, fy, 6, '#fff3c4');
  });

  // bench (diff 8 cushion)
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(306, 396, 100, 12);
  ctx.fillRect(306, 368, 100, 10);
  ctx.fillRect(312, 408, 10, 34);
  ctx.fillRect(390, 408, 10, 34);
  ctx.fillRect(312, 368, 8, 30);
  ctx.fillRect(392, 368, 8, 30);
  ctx.fillStyle = B ? '#4361ee' : '#ef476f';
  rr(ctx, 322, 382, 68, 16, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 322, 382, 68, 6, 3); ctx.fill();

  // koi pond right (diff 5: koi direction)
  ellipse(ctx, 478, 462, 118, 62, '#14506e');
  ellipse(ctx, 478, 458, 106, 54, '#1b6a8f');
  const rnd3 = seeded(83);
  for (let i = 0; i < 16; i++) {
    const x = 396 + rnd3() * 164;
    const y = 424 + rnd3() * 66;
    line(ctx, x, y, x + 16 + rnd3() * 22, y, 'rgba(160,225,255,0.35)', 2.5);
  }
  const koi = (x, y, dir, col) => {
    ellipse(ctx, x, y, 26, 11, col);
    poly(ctx, [[x - dir * 24, y], [x - dir * 40, y - 11], [x - dir * 40, y + 11]], col);
    circle(ctx, x + dir * 15, y - 3, 3, '#10243a');
    circle(ctx, x - dir * 4, y + 2, 6, 'rgba(255,255,255,0.75)');
  };
  koi(420, 452, B ? -1 : 1, '#ff7b00'); // the turning koi
  koi(512, 488, -1, '#f4f1de');
  koi(496, 432, 1, '#ef476f');
  for (const [lx, ly] of [[448, 496], [540, 448], [470, 420]]) {
    circle(ctx, lx, ly, 15, '#2a9d5c');
    poly(ctx, [[lx, ly], [lx + 15, ly - 6], [lx + 12, ly + 9]], '#1b6a8f');
  }
  circle(ctx, 448, 490, 7, '#ff8fab');

  // stone lantern (diff 6: lit -> dark)
  ctx.fillStyle = '#8d99ae';
  ctx.fillRect(528, 392, 24, 44);
  ctx.fillRect(516, 436, 48, 10);
  poly(ctx, [[508, 356], [540, 330], [572, 356]], '#6c7a8f');
  ctx.fillStyle = '#8d99ae';
  rr(ctx, 520, 356, 40, 36, 4); ctx.fill();
  ctx.fillStyle = B ? '#2b2d42' : '#ffd98a';
  rr(ctx, 529, 364, 22, 20, 3); ctx.fill();
  if (!B) {
    const glow = ctx.createRadialGradient(540, 374, 4, 540, 374, 62);
    glow.addColorStop(0, 'rgba(255,205,110,0.55)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(478, 312, 124, 124);
  }
  circle(ctx, 540, 326, 7, '#8d99ae');
}

const PAINTERS = { harbor: drawHarbor, market: drawMarket, garden: drawGarden };

export function drawScene(ctx, sceneId, variant, ox, oy) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(ox, oy, W, H, 18);
  ctx.clip();
  ctx.translate(ox, oy);
  PAINTERS[sceneId](ctx, variant === 'B');
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(ox, oy, W, H, 18);
  ctx.strokeStyle = 'rgba(255,209,102,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
}
