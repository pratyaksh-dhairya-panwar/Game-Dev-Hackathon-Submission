// levels/level5.js
(function(){
  const wallT = 12;

  // Ground: flush to bottom
  const groundY = 480;
  const groundH = World.H - groundY;
  const groundLeftX = wallT;
  const groundRightX = World.W - wallT;
  const groundW = groundRightX - groundLeftX;

  // Helper to build a side with moving bars
  function makeSide(bgVar, platVar, groundId, offsets = {a:0, b:0, c:0}){
    return {
      bg: cssVar(bgVar),
      platColor: cssVar(platVar),
      door: { x: World.W - wallT - 110, y: groundY - 54, w: 28, h: 54 },
      platforms: [
        // Walls (no bottom wall so falling off still kills)
        ...makeWallsSelective({ top:true, left:true, right:true, bottom:false }, wallT),

        // Ground
        { id: groundId, x: groundLeftX, y: groundY, w: groundW, h: groundH },

        // --- Floating bars (start static; motion begins after delay) ---
        // Bar A: vertical oscillation, early
        { id:'barA', x: 200, y: 400, w: 90, h: 16,
          motion: { type:'osc', axis:'y', amplitude: 34, speedHz: 0.9, delayMs: 800 + offsets.a } },

        // Bar B: vertical oscillation, mid
        { id:'barB', x: 360, y: 350, w: 90, h: 16,
          motion: { type:'osc', axis:'y', amplitude: 40, speedHz: 0.7, delayMs: 1400 + offsets.b } },

        // Bar C: gentle horizontal drift (makes timing spicy)
        { id:'barC', x: 480, y: 300, w: 100, h: 16,
          motion: { type:'osc', axis:'x', amplitude: 36, speedHz: 0.5, delayMs: 2200 + offsets.c } },
      ],
      // Spawn a bit left on the ground
      spawn: { x: groundLeftX + 24, y: groundY - Tuning.PLAYER.h - 1 },
      // No hidden ground traps in this level
      triggers: []
    };
  }

  // Left and right start visually identical; right gets slight motion delays later
  window.Level5 = {
    left:  makeSide('--left-sky',  '--platL', 'gL5', {a:0,   b:0,   c:0}),
    right: makeSide('--right-sky', '--platR', 'gR5', {a:150, b:250, c:350}) // subtle offsets
  };
})();
