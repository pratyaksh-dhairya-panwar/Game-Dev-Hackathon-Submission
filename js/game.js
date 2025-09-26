import { Input } from './input.js';

export function bootstrap() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // ---- dual canvas: two 600×600 worlds side-by-side ----
  const SIZE = 600;
  const VIEW_W = SIZE, VIEW_H = SIZE;
  const W = VIEW_W * 2, H = VIEW_H;

  // ---- physics ----
  const GRAVITY = 1800;
  const MAX_FALL = 1200;
  const ACCEL = 1600;
  const FRICTION = 1700;
  const MAX_SPEED_X = 120;
  const JUMP_VEL = 500;   // your latest

  // -------- WORLD DEFINITIONS --------
  function makeWorld(offsetX, palette = '#44546a') {
    // ground layout per world (copy of your single map, locally positioned)
    const g = [
      { x: offsetX + 0,   y: H - 70,  w: 195, h: 70 },
      { x: offsetX + 195, y: H - 120, w: 120, h: 120 },
      { x: offsetX + 315, y: H - 90,  w: 90,  h: 90 },
      { x: offsetX + 405, y: H - 150, w: 135, h: 150 },
      { x: offsetX + 540, y: H - 70,  w: 60,  h: 70 },
    ];
    // spikes (widths ≤ 25 enforced by draw)
    const s = [
      { x: offsetX + 120, y: H - 70 - 16,  w: 24, h: 16 },
      { x: offsetX + 215, y: H - 120 - 16, w: 24, h: 16 },
      { x: offsetX + 335, y: H - 90 - 16,  w: 24, h: 16 },
      { x: offsetX + 458, y: H - 150 - 16, w: 24, h: 16 },
    ];
    // gate opening ≈ player
    const gate = {
      x: offsetX + VIEW_W - 110,
      y: (H - 70) - (30 + 8), // ground-aligned (player.h=30, opening h ~38)
      w: 14 + 6, h: 30 + 8,
      frame: 10, border: 3,
      doorProg: 0, closing: false, closed: false
    };
    // lever (for interactions): walk onto and press S/ArrowDown
    const lever = {
      x: offsetX + 260, y: H - 120 - 20, w: 16, h: 20, active: false, cooldown: 0
    };
    return {
      offsetX,
      ground: g,
      spikes: s,
      gate,
      lever,
      color: palette,
      // player starts near left edge of its viewport
      p: { x: offsetX + 30, y: 200, w: 14, h: 30, vx: 0, vy: 0, onGround: false },
      // local bounds for edge-death
      minX: offsetX, maxX: offsetX + VIEW_W
    };
  }

  const worldA = makeWorld(0,   '#44546a'); // left world
  const worldB = makeWorld(600, '#44546a'); // right world (same palette to stay cohesive)

  const input = new Input();

  // shared game state
  let state = 'play'; // 'play' | 'closing' | 'win' | 'dead'
  let winT = 0, deadT = 0, flash = 0;
  const parts = [];

  addEventListener('keydown', (e) => { if (e.code === 'KeyR') reset(); });

  function reset() {
    state = 'play'; winT = 0; deadT = 0; flash = 0; parts.length = 0;
    for (const w of [worldA, worldB]) {
      w.p.x = w.offsetX + 30; w.p.y = 200; w.p.vx = 0; w.p.vy = 0; w.p.onGround = false;
      w.gate.doorProg = 0; w.gate.closing = false; w.gate.closed = false;
      w.lever.active = false; w.lever.cooldown = 0;
    }
  }

  let last = performance.now()/1000;
  requestAnimationFrame(loop);

  function loop(tms) {
    const now = tms/1000;
    const dt = Math.min(now - last, 1/30);
    last = now;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function update(dt) {
    if (state === 'play' || state === 'closing') {
      // Update both worlds; any death → dead; both gates closed → win
      const a = updateWorld(worldA, dt);
      const b = updateWorld(worldB, dt);

      // cross-world interactions (the twist):
      // 1) Crossing x = offset+300 in A lifts all spikes in B by 20px (one-time)
      if (!worldA._crossed && worldA.p.x >= worldA.offsetX + 300) {
        worldA._crossed = true;
        for (const sp of worldB.spikes) sp.y -= 20;
      }
      // 2) Pulling the lever in B (S / ArrowDown) lowers the mid ledge in A by 40px
      if (worldB.lever.active && !worldB._appliedLever) {
        worldB._appliedLever = true;
        const mid = worldA.ground.find(g => g.x === worldA.offsetX + 315);
        if (mid) {
          const bottom = mid.y + mid.h;
          const delta = 40;
          mid.y = Math.min(bottom - 20, mid.y + delta);
          mid.h = bottom - mid.y;
        }
      }

      if (a.dead || b.dead) { triggerDeath(); return; }

      // progress the closing state if either gate is closing
      if (a.closing || b.closing) state = 'closing';
      // win when both closed
      if (worldA.gate.closed && worldB.gate.closed) { triggerWin(); return; }
    } else if (state === 'win') {
      winT += dt; flash = Math.max(0, flash - dt*2);
      updateParticles(dt, 1200);
    } else if (state === 'dead') {
      deadT += dt; flash = Math.max(0, flash - dt*2);
      updateParticles(dt, 1800);
    }
  }

  function updateWorld(WLD, dt) {
    const p = WLD.p;
    const prevX = p.x;

    const controlsActive = (state === 'play');

    // horizontal
    const left = controlsActive && input.left();
    const right = controlsActive && input.right();
    if (!controlsActive) {
      const s = Math.min(Math.abs(p.vx), (FRICTION*1.2)*dt);
      p.vx += p.vx>0?-s:p.vx<0?s:0;
    } else if (left === right) {
      const s = Math.min(Math.abs(p.vx), FRICTION*dt);
      p.vx += p.vx>0?-s:p.vx<0?s:0;
    } else {
      p.vx += (right?1:-1) * ACCEL * dt;
      p.vx = clamp(p.vx, -MAX_SPEED_X, MAX_SPEED_X);
    }

    // gravity & jump
    p.vy += GRAVITY * dt;
    p.vy = Math.min(p.vy, MAX_FALL);
    if (controlsActive && p.onGround && (input.keys.has('Space') || input.keys.has('ArrowUp') || input.keys.has('KeyW'))) {
      p.vy = -JUMP_VEL; p.onGround = false;
    }

    // integrate & collide: horizontal
    let nx = p.x + p.vx*dt;
    const xrect = { x: nx, y: p.y, w: p.w, h: p.h };
    for (const g of WLD.ground) if (overlap(xrect, g)) {
      nx = p.vx > 0 ? g.x - p.w : g.x + g.w;
      p.vx = 0; xrect.x = nx;
    }
    p.x = nx;

    // integrate & collide: vertical
    let ny = p.y + p.vy*dt;
    const yrect = { x: p.x, y: ny, w: p.w, h: p.h };
    let grounded = false;
    for (const g of WLD.ground) if (overlap(yrect, g)) {
      if (p.vy > 0) { ny = g.y - p.h; grounded = true; }
      else          { ny = g.y + g.h; }
      p.vy = 0; yrect.y = ny;
    }
    p.y = ny; p.onGround = grounded;

    // lever activation
    WLD.lever.cooldown = Math.max(0, WLD.lever.cooldown - dt);
    const wantsInteract = input.keys.has('KeyS') || input.keys.has('ArrowDown');
    if (controlsActive && wantsInteract && WLD.lever.cooldown === 0 && overlap(p, WLD.lever)) {
      WLD.lever.active = !WLD.lever.active;
      WLD.lever.cooldown = 0.3; // debounce
    }

    // edges kill: local viewport edges
    if (p.x <= WLD.minX || p.x + p.w >= WLD.maxX || p.y <= 0 || p.y + p.h >= H) return { dead: true };

    // spikes kill
    for (const s of WLD.spikes) {
      const hb = { x: s.x, y: s.y + 2, w: s.w, h: s.h - 2 };
      if (overlap(p, hb)) return { dead: true };
    }

    // gate logic
    const openRect = WLD.gate;
    if (state === 'play') {
      if (fullyInside(p, openRect)) { WLD.gate.closing = true; }
    }
    if (WLD.gate.closing && !WLD.gate.closed) {
      WLD.gate.doorProg = Math.min(1, WLD.gate.doorProg + dt * 1.2);
      if (WLD.gate.doorProg >= 1) WLD.gate.closed = true;
      return { closing: true };
    }

    return { dead: false, closing: false };
  }

  function triggerWin() {
    if (state === 'win') return;
    state = 'win'; winT = 0; flash = 1;
    // confetti from both gates
    for (const G of [worldA.gate, worldB.gate]) {
      const cx = G.x + G.w/2, cy = G.y + G.h/2;
      for (let i=0;i<80;i++){
        const a = Math.random()*Math.PI*2, sp = 220 + Math.random()*180;
        parts.push({
          x: cx, y: cy,
          vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 200,
          w: 3+Math.random()*3, h: 6+Math.random()*5,
          rot: Math.random()*Math.PI, spin: (Math.random()*6-3),
          hue: (Math.random()*360)|0, life: 1.2+Math.random()*0.8, kind: 'confetti'
        });
      }
    }
  }

  function triggerDeath() {
    if (state === 'dead' || state === 'win') return;
    state = 'dead'; deadT = 0; flash = 1;
    // burst at both players
    for (const P of [worldA.p, worldB.p]) {
      const cx = P.x + P.w/2, cy = P.y + P.h/2;
      for (let i=0;i<40;i++){
        const a = Math.random()*Math.PI*2, sp = 200 + Math.random()*240;
        parts.push({
          x: cx, y: cy,
          vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 100,
          w: 2+Math.random()*2, h: 2+Math.random()*2,
          rot: Math.random()*Math.PI, spin:(Math.random()*8-4),
          color: 'rgba(226,85,85,1)', life: 0.7+Math.random()*0.5, kind: 'spark'
        });
      }
    }
  }

  function updateParticles(dt, g) {
    for (const c of parts) {
      c.vy += g*dt; c.x += c.vx*dt; c.y += c.vy*dt; c.life -= dt; c.rot += c.spin*dt;
    }
    for (let i=parts.length-1;i>=0;i--) if (parts[i].life<=0 || parts[i].y>H+40) parts.splice(i,1);
  }

  function render() {
    // bg
    ctx.fillStyle = '#0f1115';
    ctx.fillRect(0,0,W,H);

    // divider
    ctx.fillStyle = '#1b222c';
    ctx.fillRect(VIEW_W-1, 0, 2, H);

    // draw worlds
    drawWorld(worldA);
    drawWorld(worldB);

    // FX
    if (state === 'win' || state === 'dead') {
      for (const c of parts) {
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot||0);
        ctx.fillStyle = (c.kind==='confetti') ? `hsl(${c.hue} 80% 60%)` : (c.color || '#44546a');
        ctx.fillRect(-(c.w||2)/2, -(c.h||2)/2, (c.w||2), (c.h||2));
        ctx.restore();
      }
      if (flash>0){ ctx.globalAlpha=Math.min(0.85,flash*0.85); ctx.fillStyle=(state==='win')?'#ffffff':'#ff3344'; ctx.fillRect(0,0,W,H); ctx.globalAlpha=1; }

      // banners
      ctx.save(); ctx.translate(W/2, H/2 - 80); ctx.textAlign='center';
      if (state==='win'){
        const t=Math.min(1, winT/0.6), s=easeOutBack(t);
        ctx.scale(s,s); ctx.globalAlpha=t; ctx.fillStyle='#e6e8eb';
        ctx.font='bold 40px system-ui, sans-serif'; ctx.fillText('BOTH LEVELS COMPLETE!',0,0);
        ctx.font='16px system-ui, sans-serif'; ctx.globalAlpha=Math.min(1, Math.max(0,(winT-0.4)*2)); ctx.fillText('Press R to restart',0,32);
      } else {
        const t=Math.min(1, deadT/0.4), s=easeOutCubic(t);
        ctx.scale(s,s); ctx.globalAlpha=t; ctx.fillStyle='#e6e8eb';
        ctx.font='bold 40px system-ui, sans-serif'; ctx.fillText('YOU DIED (SHARED)',0,0);
        ctx.font='16px system-ui, sans-serif'; ctx.globalAlpha=Math.min(1, Math.max(0,(deadT-0.2)*3)); ctx.fillText('Press R to restart',0,32);
      }
      ctx.restore();
    }
  }

  function drawWorld(WLD){
    const col = WLD.color;

    // ground
    ctx.fillStyle = col;
    for (const g of WLD.ground) ctx.fillRect(g.x, g.y, g.w, g.h);

    // lever
    ctx.save();
    ctx.translate(WLD.lever.x + WLD.lever.w/2, WLD.lever.y + WLD.lever.h/2);
    ctx.fillStyle = WLD.lever.active ? '#6aa0ff' : shade(col, -10);
    ctx.fillRect(-WLD.lever.w/2, -WLD.lever.h/2, WLD.lever.w, WLD.lever.h);
    ctx.restore();

    // spikes
    for (const s of WLD.spikes) drawSpikes(ctx, s, col);

    // gate
    drawGate(ctx, WLD.gate);

    // player
    ctx.fillStyle = '#6aa0ff';
    const p = WLD.p;
    ctx.fillRect(p.x|0, p.y|0, p.w|0, p.h|0);
  }

  // ---- helpers ----
  function drawSpikes(c, s, baseColor) {
    const { x, y, w, h } = s;
    // ensure per-tooth base ≤ 25
    const n = Math.max(1, Math.ceil(w / 25));
    const toothW = w / n;

    c.fillStyle = shade(baseColor, -25);
    c.fillRect(x, y + h - 3, w, 3);
    for (let i=0;i<n;i++){
      const bx = x + i*toothW;
      const apexX = bx + toothW/2, apexY = y;
      const leftX = bx, leftY = y + h, rightX = bx + toothW, rightY = y + h;
      c.beginPath(); c.moveTo(apexX, apexY); c.lineTo(rightX, rightY); c.lineTo(leftX, leftY); c.closePath();
      c.fillStyle = baseColor; c.fill();
      c.strokeStyle = shade(baseColor, +25); c.lineWidth = 1; c.beginPath(); c.moveTo(apexX, apexY); c.lineTo(rightX, rightY); c.stroke();
    }
  }

  function drawGate(c, g) {
    const { x,y,w,h,frame,border,doorProg } = g;
    const outerX = x - frame, outerY = y - frame, outerW = w + frame*2, outerH = h + frame*2;

    // frame
    c.fillStyle = '#243140'; c.fillRect(outerX, outerY, outerW, outerH);
    c.strokeStyle = '#4e6a86'; c.lineWidth = border; c.strokeRect(outerX + border/2, outerY + border/2, outerW - border, outerH - border);
    // opening
    c.fillStyle = '#0b1118'; c.fillRect(x, y, w, h);

    // doors
    const halfW = w/2, slide = halfW * doorProg;
    c.fillStyle = '#3f536b';
    c.fillRect(x, y, halfW - slide, h);
    c.fillRect(x + halfW + slide, y, halfW - slide, h);
    c.strokeStyle = '#6c87a6'; c.lineWidth = 2;
    c.strokeRect(x + 3, y + 3, (halfW - slide) - 6, h - 6);
    c.strokeRect(x + halfW + slide + 3, y + 3, (halfW - slide) - 6, h - 6);

    // glow
    c.globalAlpha = 0.10 * (1 - doorProg); c.fillStyle = '#49d17a'; c.fillRect(x, y, w, h); c.globalAlpha = 1;
  }

  function fullyInside(a, b) {
    return a.x >= b.x && (a.x + a.w) <= (b.x + b.w) && a.y >= b.y && (a.y + a.h) <= (b.y + b.h);
  }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function clamp(v, lo, hi){ return Math.max(lo, Math.min(hi, v)); }
  function easeOutBack(x){ const c1=1.70158,c3=c1+1; return 1 + c3*Math.pow(x-1,3) + c1*Math.pow(x-1,2); }
  function easeOutCubic(x){ return 1 - Math.pow(1 - x, 3); }
  function shade(hex, amt){
    let c = hex.replace('#',''); if (c.length===3) c = c.split('').map(ch=>ch+ch).join('');
    const num = parseInt(c,16); let r=(num>>16)+amt, g=((num>>8)&255)+amt, b=(num&255)+amt;
    r=Math.max(0,Math.min(255,r)); g=Math.max(0,Math.min(255,g)); b=Math.max(0,Math.min(255,b));
    return '#' + ((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  }
}
