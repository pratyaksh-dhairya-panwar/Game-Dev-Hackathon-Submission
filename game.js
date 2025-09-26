// game.js
(function () {
  const W = World.W, H = World.H;
  const TOTAL_LEVELS = 5;
  const AUTO_ADVANCE_MS = 1100;

  const TINT_RED_ALPHA   = 0.45;
  const TINT_GREEN_ALPHA = 0.40;

  // --- DOM lookups ----------------------------------------------------------
  const canvL = document.getElementById("left");
  const canvR = document.getElementById("right");
  const ctxL = canvL.getContext("2d");
  const ctxR = canvR.getContext("2d");
  const statusText = document.getElementById("statusText");
  const restartBtn = document.getElementById("restartBtn");
  const levelNumEl = document.getElementById("levelNum");
  const fpsBadge = document.getElementById("fps"); // optional

  // Overlays / modals
  const centerOverlay = document.getElementById("centerOverlay");
  const centerTitle   = document.getElementById("centerTitle");
  const centerSub     = document.getElementById("centerSub");
  const loadingPane   = document.getElementById("loadingPane");

  const guideBtn      = document.getElementById("guideBtn");
  const settingsBtn   = document.getElementById("settingsBtn");
  const guideModal    = document.getElementById("guideModal");
  const settingsModal = document.getElementById("settingsModal");
  const modalClose    = document.querySelectorAll("[data-close-modal]");
  const settingsSave  = document.getElementById("settingsSave");

  // Audio controls (header are optional; modal ones exist per your HTML)
  const muteBtn     = document.getElementById("muteBtn");     // optional
  const muteIcon    = document.getElementById("muteIcon");    // optional
  const volume      = document.getElementById("volume");      // optional
  const modalMute   = document.getElementById("modalMute");
  const modalVolume = document.getElementById("modalVolume");

  // --- Timings --------------------------------------------------------------
  const DEATH_FREEZE_MS = 1000;
  const OVERLAY_BLINK_MS = 700;

  // --- Game state -----------------------------------------------------------
  let running = true, won = false, advancing = false;
  let dead = false, deathAt = 0;
  let deadLeft = false, deadRight = false;
  let dt = 0, last = performance.now();
  let fpsAcc = 0, fpsFrames = 0, fpsLast = performance.now();

  // FX
  let doorGlowT = 0;
  let sparkles = [];

  // --- Tiny synth (no audio files) -----------------------------------------
  const AudioState = {
    ctx: null, gain: null,
    muted: localStorage.getItem('DSP_MUTE') === '1',
    vol: parseFloat(localStorage.getItem('DSP_VOL') || '0.7')
  };
  function ensureAudio(){
    if (AudioState.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const gain = ctx.createGain();
    gain.gain.value = AudioState.muted ? 0 : AudioState.vol;
    gain.connect(ctx.destination);
    AudioState.ctx = ctx;
    AudioState.gain = gain;
  }
  function aNow(){ return AudioState.ctx ? AudioState.ctx.currentTime : 0; }
  function blip({freq=440, dur=0.08, type='sine', vol=0.8, glide=0, decay=0.003}){
    if (!AudioState.ctx || AudioState.muted) return;
    const t0 = aNow();
    const o = AudioState.ctx.createOscillator();
    const g = AudioState.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.linearRampToValueAtTime(freq+glide, t0+dur*0.6);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(decay, dur));
    o.connect(g).connect(AudioState.gain);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }
  const SFX = {
    ui:   () => blip({freq: 880, dur:.05, type:'triangle', vol:.5}),
    jump: () => blip({freq: 620, dur:.10, type:'square', glide:-140, vol:.5}),
    land: () => blip({freq: 220, dur:.05, type:'sine', vol:.45}),
    lock: () => { blip({freq: 760, dur:.09, type:'sine', vol:.6}); setTimeout(()=>blip({freq: 1140, dur:.09, type:'sine', vol:.35}), 90); },
    win:  () => { blip({freq: 660, dur:.12, type:'triangle', vol:.6}); setTimeout(()=>blip({freq: 880, dur:.12, type:'triangle', vol:.6}), 110); },
    death:() => { blip({freq: 300, dur:.18, type:'sawtooth', vol:.55}); setTimeout(()=>blip({freq:180,dur:.14,type:'sawtooth',vol:.5}), 120); },
    slide:() => blip({freq: 340, dur:.07, type:'square', vol:.5, glide:-60})
  };
  function setMuted(m){
    ensureAudio();
    AudioState.muted = m;
    if (AudioState.gain) AudioState.gain.gain.value = m ? 0 : AudioState.vol;
    localStorage.setItem('DSP_MUTE', m ? '1' : '0');
    if (muteIcon)  muteIcon.textContent = m ? '🔇' : '🔊';
    if (modalMute) modalMute.checked = m;
  }
  function setVolume(v){
    ensureAudio();
    AudioState.vol = v;
    if (!AudioState.muted && AudioState.gain) AudioState.gain.gain.value = v;
    localStorage.setItem('DSP_VOL', String(v));
    if (volume)      volume.value = String(v);
    if (modalVolume) modalVolume.value = String(v);
  }
  // Unlock audio on first interaction
  ['keydown','pointerdown'].forEach(evt=>{
    window.addEventListener(evt, ()=>ensureAudio(), { once:true, passive:true });
  });

  // --- Utilities ------------------------------------------------------------
  function getCss(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function lerp(a,b,t){ return a + (b-a)*t; }
  function clamp01(x){ return Math.max(0, Math.min(1, x)); }
  function clampNumber(v, lo, hi, def){ return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; }
  function rgbToHex(rgb){
    if (!rgb) return "#ffffff";
    if (rgb.startsWith("#")) return rgb.trim();
    const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!m) return "#ffffff";
    const r = (+m[1]).toString(16).padStart(2,"0");
    const g = (+m[2]).toString(16).padStart(2,"0");
    const b = (+m[3]).toString(16).padStart(2,"0");
    return `#${r}${g}${b}`;
  }

  // Safe DOM helpers for settings controls
  function setVal(id, value) {
    const el = document.getElementById(id);
    if (!el) { console.warn('[settings] missing element:', id); return null; }
    el.value = value; return el;
  }
  function setChecked(id, checked) {
    const el = document.getElementById(id);
    if (!el) { console.warn('[settings] missing element:', id); return null; }
    el.checked = !!checked; return el;
  }
  function getVal(id, fallback) {
    const el = document.getElementById(id);
    if (!el) { console.warn('[settings] missing element:', id); return fallback; }
    return el.value ?? fallback;
  }
  function getNum(id, fallback) {
    const v = parseFloat(getVal(id, fallback));
    return Number.isFinite(v) ? v : fallback;
  }

  // --- Settings persistence (visual) ---------------------------------------
  const defaultSettings = {
    playerL: getCss("--playerL") || "#9AF47C",
    playerR: getCss("--playerR") || "#7FD9FF",
    door:    getCss("--door")    || "#ffd166",
    JUMP_SPEED: Tuning.JUMP_SPEED,
    MOVE_MAX:   Tuning.MOVE_MAX,
  };
  const saved = JSON.parse(localStorage.getItem("DSP_SETTINGS") || "null") || defaultSettings;
  applySettings(saved, false);

  // --- Restart-after-death buffer: any key ---------------------------------
  window.addEventListener("keydown", () => {
    if (!dead && !won) return;
    if (dead && performance.now() - deathAt < DEATH_FREEZE_MS) return;
    hideCenterOverlay();
    if (won) return; // auto-advance handles wins
    restart();
  });

  // --- Player factory -------------------------------------------------------
  function makePlayer(spawn, color) {
    return {
      x: spawn.x, y: spawn.y, w: Tuning.PLAYER.w, h: Tuning.PLAYER.h,
      vx: 0, vy: 0,
      onGround: false, coyote: 0, jumpBuffer: 0,
      color,
      locked: false, lockPos: null, pulse: 0
    };
  }
  const pL = { x:0,y:0,w:Tuning.PLAYER.w,h:Tuning.PLAYER.h, vx:0,vy:0, onGround:false,coyote:0,jumpBuffer:0, color:saved.playerL, locked:false, lockPos:null, pulse:0 };
  const pR = { x:0,y:0,w:Tuning.PLAYER.w,h:Tuning.PLAYER.h, vx:0,vy:0, onGround:false,coyote:0,jumpBuffer:0, color:saved.playerR, locked:false, lockPos:null, pulse:0 };

  // --- Triggers -------------------------------------------------------------
  function processTriggersForPlayer(player, side) {
    if (!side?.triggers?.length) return;
    for (const t of side.triggers) {
      if (!t || t.triggered) continue;
      const z = t.zone;
      if (!z || !Number.isFinite(z.x) || !Number.isFinite(z.y)) continue;
      if (AABB(player, z)) {
        if (t.type === "retract_ground") { try { applyRetractGround(side, t); SFX.slide(); } catch (e) { console.warn("retract_ground error:", e); } }
        t.triggered = true;
      }
    }
  }
  function applyRetractGround(side, trig) {
    const { groundId, gap, slideSpeed, dir } = trig;
    const list = side.platforms;
    const idx = list.findIndex(r => r.id === groundId);
    if (idx === -1) return;

    const g = list[idx];
    const segX1 = Math.max(g.x, gap.x);
    const segX2 = Math.min(g.x + g.w, gap.x + gap.w);
    if (!(segX2 > segX1)) return;

    const leftStaticW  = Math.max(0, segX1 - g.x);
    const rightStaticW = Math.max(0, (g.x + g.w) - segX2);

    const pieces = [];
    if (leftStaticW > 0)  pieces.push({ x: g.x, y: g.y, w: leftStaticW,      h: g.h, id: g.id + "_L" });
    const slidePiece =      { x: segX1, y: g.y, w: (segX2 - segX1), h: g.h, id: g.id + "_S" };
    if (rightStaticW > 0) pieces.push({ x: segX2, y: g.y, w: rightStaticW,   h: g.h, id: g.id + "_R" });

    list.splice(idx, 1, ...pieces.slice(0,1), slidePiece, ...pieces.slice(1));

    const margin = 2;
    const speed  = Number.isFinite(slideSpeed) ? slideSpeed : 480;

    let targetX;
    if (dir === 'left')  targetX = segX1 - slidePiece.w - margin;
    else                 targetX = segX1 + slidePiece.w + margin;

    trig.animating = true;
    trig.slide     = slidePiece;
    trig.targetX   = targetX;
    trig.speed     = speed;
  }
  function updateSlidingGround(side, dt) {
    const triggers = side?.triggers || [];
    for (const t of triggers) {
      if (!t?.animating || t.type !== 'retract_ground') continue;
      const S = t.slide; if (!S) { t.animating = false; continue; }
      const step = t.speed * dt;
      if (t.targetX < S.x) {
        const rem = Math.max(0, S.x - t.targetX);
        S.x -= Math.min(rem, step);
        if (S.x <= t.targetX + 0.001) t.animating = false;
      } else {
        const rem = Math.max(0, t.targetX - S.x);
        S.x += Math.min(rem, step);
        if (S.x >= t.targetX - 0.001) t.animating = false;
      }
    }
  }

  // --- Locking / Win --------------------------------------------------------
  function lockPlayerInDoor(player, door) {
    const pad = 2;
    const x = Math.round(door.x + pad);
    const y = Math.round(door.y + door.h - player.h);
    if (!player.locked) { SFX.lock(); }
    player.locked = true;
    player.lockPos = { x, y };
    player.x = x; player.y = y;
    player.vx = 0; player.vy = 0;
    player.onGround = true; player.coyote = 0;
    player.pulse = 0;
    spawnSparkles(x + player.w/2, y + player.h/2, player.color);
    doorGlowT = 0;
  }
  function enforceLock(player) {
    if (!player.locked || !player.lockPos) return;
    player.x = player.lockPos.x; player.y = player.lockPos.y;
    player.vx = 0; player.vy = 0;
  }

  // --- Death handling -------------------------------------------------------
  function handleDeath(sideLabel) {
    if (dead || won) return;
    dead = true; running = false; deathAt = performance.now();
    deadLeft  = sideLabel === 'L' || sideLabel === 'both';
    deadRight = sideLabel === 'R' || sideLabel === 'both';
    statusText.textContent = "You fell."; statusText.className = "status fail";
    showCenterOverlay("Game Over", "Press any key or Restart");
    SFX.death();
  }
  function touchedTrueBoundary(p) {
    return (p.x < 0 || p.y < 0 || p.x + p.w > W || p.y + p.h > H);
  }

  // --- FX helpers -----------------------------------------------------------
  function drawTint(ctx, color, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  function spawnSparkles(cx, cy, color) {
    for (let i=0;i<18;i++){
      const a = Math.random()*Math.PI*2;
      const s = 60 + Math.random()*90;
      sparkles.push({ x:cx, y:cy, vx:Math.cos(a)*s, vy:Math.sin(a)*s-40, age:0, life:0.6+Math.random()*0.4, color });
    }
  }
  function updateSparkles(dt){
    const g = 800;
    for (let i=sparkles.length-1;i>=0;i--){
      const p = sparkles[i];
      p.age += dt; p.vy += g*dt; p.x += p.vx*dt; p.y += p.vy*dt;
      if (p.age >= p.life) sparkles.splice(i,1);
    }
  }
  function drawSparkles(ctx){
    ctx.save();
    for (const p of sparkles){
      const t = clamp01(1 - p.age/p.life);
      ctx.globalAlpha = t; ctx.fillStyle = p.color; ctx.fillRect(p.x|0, p.y|0, 2, 2);
    }
    ctx.restore();
  }

  // --- Render ---------------------------------------------------------------
  function drawScene(ctx, side, player, isLeft) {
    ctx.fillStyle = side.bg; ctx.fillRect(0, 0, W, H);

    if (doorGlowT < 1) doorGlowT = Math.min(1, doorGlowT + dt*1.6);
    const d = side.door;
    if (player.locked) {
      ctx.save();
      const glow = Math.sin(performance.now()*0.01)*0.1 + 0.4;
      ctx.globalAlpha = glow;
      ctx.fillStyle = getCss("--door") || "#ffd166";
      ctx.fillRect(d.x-6, d.y-6, d.w+12, d.h+12);
      ctx.restore();
    }

    ctx.fillStyle = side.platColor;
    for (const r of side.platforms) {
      ctx.fillRect(Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h));
    }

    ctx.fillStyle = getCss("--door");
    ctx.fillRect(Math.round(d.x), Math.round(d.y), d.w, d.h);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(Math.round(d.x), Math.round(d.y + d.h - 6), d.w, 6);

    // player (pulse when locked)
    const baseW = player.w, baseH = player.h;
    let drawW = baseW, drawH = baseH, ox = 0, oy = 0;
    if (player.locked) {
      player.pulse = Math.min(1, player.pulse + dt*2.5);
      const s = 1 + 0.15*Math.sin(player.pulse*Math.PI*2);
      drawW = Math.round(baseW*s); drawH = Math.round(baseH*s);
      ox = Math.round((baseW - drawW)/2); oy = Math.round((baseH - drawH)/2);
    }
    ctx.fillStyle = player.color;
    ctx.fillRect(Math.round(player.x+ox), Math.round(player.y+oy), drawW, drawH);

    drawSparkles(ctx);

    if (player.locked) drawTint(ctx, "#16d36f", TINT_GREEN_ALPHA);
    if (dead) {
      const since = performance.now() - deathAt;
      const t = clamp01(Math.min(1, since/300));
      const alpha = lerp(0, TINT_RED_ALPHA, t);
      if (deadLeft  && isLeft)  drawTint(ctx, "#ff0033", alpha);
      if (deadRight && !isLeft) drawTint(ctx, "#ff0033", alpha);
    }
  }

  // --- Restart --------------------------------------------------------------
  function restart() {
    window.Level = getActiveLevel();
    const L = window.Level;

    Object.assign(pL, makePlayer(L.left.spawn,  getCss("--playerL") || saved.playerL));
    Object.assign(pR, makePlayer(L.right.spawn, getCss("--playerR") || saved.playerR));

    if (typeof getLevelNumber === "function" && levelNumEl) {
      levelNumEl.textContent = String(getLevelNumber());
    }

    dead = false; deathAt = 0; deadLeft = deadRight = false;
    won = false; running = true; advancing = false;
    doorGlowT = 0; sparkles.length = 0;

    statusText.textContent = "Reach both doors simultaneously.";
    statusText.className = "status";

    hideCenterOverlay();
  }
  restartBtn.addEventListener("click", () => { SFX.ui(); restart(); });
  window.Game = { restart };

  // --- Main loop ------------------------------------------------------------
  function step(now) {
    let elapsed = now - last; if (elapsed > 100) elapsed = 100; last = now; dt = elapsed / 1000;

    // FPS badge (optional)
    fpsFrames++; fpsAcc += elapsed;
    if (now - fpsLast >= 500) {
      const fps = Math.round((fpsFrames / fpsAcc) * 1000);
      if (fpsBadge) fpsBadge.textContent = `FPS: ${fps}`;
      fpsLast = now; fpsFrames = 0; fpsAcc = 0;
    }

    if (running) {
      if (Input.jumpJustPressed) {
        if (!pL.locked) pL.jumpBuffer = Math.max(pL.jumpBuffer, Tuning.JUMP_BUFFER);
        if (!pR.locked) pR.jumpBuffer = Math.max(pR.jumpBuffer, Tuning.JUMP_BUFFER);
        SFX.jump();
        Input.jumpJustPressed = false;
      }

      if (window.Level?.left && !pL.locked)  processTriggersForPlayer(pL, Level.left);
      if (window.Level?.right && !pR.locked) processTriggersForPlayer(pR, Level.right);

      updateSlidingGround(Level.left, dt);
      updateSlidingGround(Level.right, dt);

      // physics
      const prevGL = pL.onGround, prevGR = pR.onGround;
      if (!pL.locked) { applyMovement(pL, Input, dt); resolveCollisions(pL, Level.left.platforms, dt); }
      if (!pR.locked) { applyMovement(pR, Input, dt); resolveCollisions(pR, Level.right.platforms, dt); }
      if (!prevGL && pL.onGround) SFX.land();
      if (!prevGR && pR.onGround) SFX.land();

      // doors
      if (!pL.locked && AABB(pL, Level.left.door))  lockPlayerInDoor(pL, Level.left.door);
      if (!pR.locked && AABB(pR, Level.right.door)) lockPlayerInDoor(pR, Level.right.door);

      enforceLock(pL); enforceLock(pR);

      // death
      const fellL = touchedTrueBoundary(pL);
      const fellR = touchedTrueBoundary(pR);
      if (fellL || fellR) handleDeath(fellL && fellR ? 'both' : (fellL ? 'L' : 'R'));

      // win
      if (!advancing && pL.locked && pR.locked) {
        running = false; won = true; advancing = true;
        statusText.textContent = "Perfect sync! Level complete.";
        statusText.className = "status win";
        SFX.win();

        const current = (typeof getLevelNumber === "function") ? getLevelNumber() : 1;
        if (current >= TOTAL_LEVELS) {
          showCenterOverlay("Game Completed", "Congrats! Press any key to replay.");
        } else {
          showCenterOverlay("Level Complete", "Advancing…");
          setTimeout(() => { if (typeof setLevel === "function") setLevel(current + 1); }, AUTO_ADVANCE_MS);
        }
      }
    }

    updateSparkles(dt);

    drawScene(ctxL, Level.left,  pL, true);
    drawScene(ctxR, Level.right, pR, false);
    requestAnimationFrame(step);
  }

  // --- UI helpers -----------------------------------------------------------
  function showCenterOverlay(title, sub){
    if (!centerOverlay) return;
    centerTitle.textContent = title || "";
    centerSub.textContent   = sub || "";
    centerOverlay.classList.add("show");
  }
  function hideCenterOverlay(){ centerOverlay?.classList.remove("show"); }

  // Open/close modals
  function openModal(el){ if (el) el.classList.add("open"); }
  function closeModal(el){ if (el) el.classList.remove("open"); }

  // Guide button
  guideBtn?.addEventListener("click", ()=> { ensureAudio(); SFX.ui?.(); openModal(guideModal); });

  // Settings button (prefill + click)
  settingsBtn?.addEventListener("click", () => {
    ensureAudio(); SFX.ui?.();

    const s = saved;
    setVal("colorL",    rgbToHex(getCss("--playerL") || s.playerL));
    setVal("colorR",    rgbToHex(getCss("--playerR") || s.playerR));
    setVal("colorDoor", rgbToHex(getCss("--door")    || s.door));
    setVal("jumpSpeed", Tuning.JUMP_SPEED);
    setVal("moveMax",   Tuning.MOVE_MAX);

    if (modalVolume) modalVolume.value = String(AudioState.vol);
    if (modalMute)   modalMute.checked = !!AudioState.muted;

    openModal(settingsModal);
  });

  // Close buttons + ESC
  modalClose.forEach(btn => btn.addEventListener("click", ()=>{ SFX.ui(); closeModal(guideModal); closeModal(settingsModal); }));
  window.addEventListener("keydown", (e)=>{ if (e.key === "Escape") { closeModal(guideModal); closeModal(settingsModal); } });

  // Settings save (safe version ONLY)
  settingsSave?.addEventListener("click", () => {
    SFX.ui?.();

    const newSettings = {
      playerL: getVal("colorL", saved.playerL),
      playerR: getVal("colorR", saved.playerR),
      door:    getVal("colorDoor", saved.door),
      JUMP_SPEED: clampNumber(getNum("jumpSpeed", Tuning.JUMP_SPEED), 200, 1200, Tuning.JUMP_SPEED),
      MOVE_MAX:   clampNumber(getNum("moveMax",   Tuning.MOVE_MAX),    80,  600,  Tuning.MOVE_MAX),
    };

    applySettings(newSettings, true);
    localStorage.setItem("DSP_SETTINGS", JSON.stringify(newSettings));
    pL.color = newSettings.playerL; pR.color = newSettings.playerR;

    // audio
    if (modalMute)   setMuted(!!modalMute.checked);
    if (modalVolume) setVolume(parseFloat(modalVolume.value));

    closeModal(settingsModal);
  });

  // Header audio controls (optional)
  muteBtn?.addEventListener('click', ()=> { setMuted(!AudioState.muted); SFX.ui(); });
  volume?.addEventListener('input', (e)=> setVolume(parseFloat(e.target.value)));

  // Apply settings to CSS + tuning
  function applySettings(s, updateInputs){
    document.documentElement.style.setProperty("--playerL", s.playerL);
    document.documentElement.style.setProperty("--playerR", s.playerR);
    document.documentElement.style.setProperty("--door",    s.door);
    Tuning.JUMP_SPEED = s.JUMP_SPEED;
    Tuning.MOVE_MAX   = s.MOVE_MAX;
    if (updateInputs){
      setVal("jumpSpeed", Tuning.JUMP_SPEED);
      setVal("moveMax",   Tuning.MOVE_MAX);
    }
  }

  // --- Boot sync for audio controls ----------------------------------------
  if (volume)      volume.value      = String(AudioState.vol);
  if (modalVolume) modalVolume.value = String(AudioState.vol);
  setMuted(AudioState.muted);
  if (modalMute)   modalMute.checked = AudioState.muted;

  // --- Loader fade & start --------------------------------------------------
  function hideLoadingSoon(){ loadingPane?.classList.add("hide"); setTimeout(()=> loadingPane?.remove(), 450); }
  restart();
  hideLoadingSoon();
  requestAnimationFrame((t) => { last = t; requestAnimationFrame(step); });

  // --- Responsive stage scaling --------------------------------------------
  (function setupResponsiveScale(){
    const stage = document.querySelector(".canv-wrap");
    if (!stage) return;
    const STAGE_W = 720 + 12 + 720, STAGE_H = 540;
    function fitStage(){
      const header = document.querySelector("header"), footer = document.querySelector("footer");
      const padW = 24, padH = 24;
      const headerH = header ? header.getBoundingClientRect().height : 0;
      const footerH = footer ? footer.getBoundingClientRect().height : 0;
      const availW = Math.max(320, window.innerWidth  - padW*2);
      const availH = Math.max(240, window.innerHeight - headerH - footerH - padH*2);
      const s = Math.min(1, availW / STAGE_W, availH / STAGE_H);
      stage.style.transform = `scale(${s})`;
      stage.style.transformOrigin = "top center";
    }
    window.addEventListener("resize", fitStage);
    window.addEventListener("orientationchange", fitStage);
    document.fonts?.ready?.then(fitStage);
    fitStage();
  })();
})();
