// levels/level4.js
(function () {
  const wallT = 12;

  // ----- Raised, thick ground -----
  const groundTopY = 360;                   // top of ground
  const h          = World.H - groundTopY;  // ground thickness
  const leftX      = wallT;
  const rightX     = World.W - wallT;

  // left “h-50, width 50” step
  const STEP_DROP   = 50;
  const STEP_W      = 20;

  // Pre-opened gap (exists from start)
  const GAP_START   = 460;
  const GAP_W0      = 75;
  const GAP_END     = GAP_START + GAP_W0;

  // Wedge (small block that slides on trigger to widen the gap)
  const WEDGE_W     = 45;
  const TRIG_X      = GAP_START - 8;  // a few pixels before gap
  const SLIDE_SPEED = 560;

  // Goal
  const doorX = rightX - 90;
  const doorY = groundTopY - 54;

  // =============== LEFT SIDE (5 parts) ===============
  // Order across X:
  // [S1 full h] [S2 lowered h-50 (w=50)] [S3 full h] [GAP (open)] [WEDGE (slides right)] [S5 full h to wall]
  function leftPlatforms() {
    // choose widths so things fit nicely
    const s1W = 0;
    const s2X = leftX + s1W;
    const s3X = s2X + STEP_W;
    const s3W = Math.max(0, GAP_START - s3X);         // ends where the gap begins

    const wedgeX = GAP_END;                           // wedge sits on the RIGHT side of the gap
    const s5X    = wedgeX + WEDGE_W;
    const s5W    = Math.max(0, rightX - s5X);

    const arr = [
      ...makeWallsSelective({ top:true, left:true, right:true, bottom:false }, wallT),

      // S1: full height
      { id: 'L_s1', x: leftX, y: groundTopY, w: s1W, h },

      // S2: lowered top by 50 (height h - 50), width 50
      { id: 'L_s2', x: s2X, y: groundTopY + STEP_DROP, w: STEP_W, h: h - STEP_DROP },

      // S3: full height up to the gap
      { id: 'L_s3', x: s3X, y: groundTopY, w: s3W, h },

      // GAP: (GAP_START..GAP_END) — intentionally no platform rect here

      // WEDGE: sits directly after the gap; slides RIGHT on trigger to widen the gap
      { id: 'L_wedge', x: wedgeX, y: groundTopY, w: WEDGE_W, h },

      // S5: full height to the right wall (goal sits here)
      { id: 'L_s5', x: s5X, y: groundTopY, w: s5W, h },
    ];
    return arr;
  }

  function leftTriggers() {
    return [
      {
        type: 'retract_ground',
        zone:       { x: TRIG_X, y: 0, w: 8, h: World.H },  // trigger before gap
        groundId:   'L_wedge',                               // slide this block
        gap:        { x: GAP_END, w: WEDGE_W },              // slice equals the wedge itself
        dir:        'right',                                 // widen gap to the RIGHT on LEFT screen
        slideSpeed: SLIDE_SPEED,
        triggered:  false
      }
    ];
  }

  // =============== RIGHT SIDE (2 parts + wedge left of gap) ===============
  // Requirements:
  // - Where left had h-50, right must be full h (no dip).
  // - Wedge AND the block that shifts should be on the LEFT of the gap; wedge slides LEFT.
  //
  // Order across X:
  // [S1 full h (covers area where left’s S1+S2 were)] [WEDGE (left of gap, slides left)]
  // [GAP (open)] [S2 full h to the wall w/ goal]
  function rightPlatforms() {
    // For symmetry, let S1 end a bit before the wedge so wedge can sit flush to the left gap edge.
    const s1W     = Math.max(0, (GAP_START - WEDGE_W) - leftX);
    const wedgeX  = GAP_START - WEDGE_W;                 // wedge on the LEFT edge of the gap
    const s2X     = GAP_END;
    const s2W     = Math.max(0, rightX - s2X);

    const arr = [
      ...makeWallsSelective({ top:true, left:true, right:true, bottom:false }, wallT),

      // S1: full height ground (no lowered part on the right)
      { id: 'R_s1', x: leftX, y: groundTopY, w: s1W, h },

      // WEDGE: sits just before the gap; slides LEFT to widen gap from the LEFT side
      { id: 'R_wedge', x: wedgeX, y: groundTopY, w: WEDGE_W, h },

      // GAP: (GAP_START..GAP_END)

      // S2: full height to the right wall (goal sits here)
      { id: 'R_s2', x: s2X, y: groundTopY, w: s2W, h },
    ];
    return arr;
  }

  function rightTriggers() {
    return [
      {
        type: 'retract_ground',
        zone:       { x: TRIG_X-WEDGE_W, y: 0, w: 8, h: World.H },  // same trigger position
        groundId:   'R_wedge',
        gap:        { x: GAP_START - WEDGE_W, w: WEDGE_W }, // the wedge region itself
        dir:        'left',                                  // widen gap to the LEFT on RIGHT screen
        slideSpeed: SLIDE_SPEED,
        triggered:  false
      }
    ];
  }

  window.Level4 = {
    left: {
      bg: cssVar('--left-sky'),
      platColor: cssVar('--platL'),
      door: { x: doorX, y: doorY, w: 28, h: 54 },
      platforms: leftPlatforms(),
      spawn: { x: leftX + 20, y: groundTopY - Tuning.PLAYER.h - 1 },
      triggers: leftTriggers()
    },
    right: {
      bg: cssVar('--right-sky'),
      platColor: cssVar('--platR'),
      door: { x: doorX, y: doorY, w: 28, h: 54 },
      platforms: rightPlatforms(),
      spawn: { x: leftX + 20, y: groundTopY - Tuning.PLAYER.h - 1 },
      triggers: rightTriggers()
    }
  };
})();
