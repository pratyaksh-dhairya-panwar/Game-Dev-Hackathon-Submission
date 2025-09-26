// levels/level1.js
(function () {
  const wallT = 12;

  // Simple raised ground
  const groundTopY = 480;                  // top of ground (60px tall if H=540)
  const groundH    = World.H - groundTopY; // thickness
  const leftX      = wallT;
  const rightX     = World.W - wallT;

  // Doors sit on the ground near the far right
  const doorX = rightX - 90;
  const doorY = groundTopY - 54;

  // Small demo block on LEFT side only (shows independence)
  const blockW = 100, blockH = 50;
  const blockX = leftX + Math.floor((rightX - leftX) * 0.28); // “left half, around center”
  const blockY = groundTopY - blockH;

  window.Level1 = {
    left: {
      bg: cssVar('--left-sky'),
      platColor: cssVar('--platL'),
      door: { x: doorX, y: doorY, w: 28, h: 54 },
      platforms: [
        // 3 edges (top, left, right). No bottom—falling still causes a loss.
        ...makeWallsSelective({ top:true, left:true, right:true, bottom:false }, wallT),

        // Flat ground
        { id: 'L_ground', x: leftX, y: groundTopY, w: rightX - leftX, h: groundH },

        // The one tiny block on the LEFT side
        { id: 'L_block',  x: blockX, y: blockY, w: blockW, h: blockH },
      ],
      spawn: { x: leftX + 20, y: groundTopY - Tuning.PLAYER.h - 1 },
      triggers: []
    },

    right: {
      bg: cssVar('--right-sky'),
      platColor: cssVar('--platR'),
      door: { x: doorX, y: doorY, w: 28, h: 54 },
      platforms: [
        ...makeWallsSelective({ top:true, left:true, right:true, bottom:false }, wallT),

        // Flat ground (no extra block on the RIGHT side)
        { id: 'R_ground', x: leftX, y: groundTopY, w: rightX - leftX, h: groundH },
      ],
      spawn: { x: leftX + 20, y: groundTopY - Tuning.PLAYER.h - 1 },
      triggers: []
    }
  };
})();
