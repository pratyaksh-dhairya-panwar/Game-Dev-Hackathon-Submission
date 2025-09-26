// levels/config.js
(function(){
  // === World ===
  window.World = { W: 720, H: 540 };

  // === Your tuning ===
  window.Tuning = {
    GRAVITY: 2520,
    MOVE_ACCEL: 900,
    MOVE_MAX: 200,
    GROUND_FRICTION: 17240,
    AIR_FRICTION: 360,
    JUMP_SPEED: 600,
    COYOTE_TIME: 0.08,
    JUMP_BUFFER: 0.10,
    PLAYER: { w: 20, h: 35 }
  };

  // Helpers
  window.cssVar = (v)=> getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  // Walls
  window.makeWallsSelective = function({ top=true, left=true, right=true, bottom=false } = {}, t=12){
    const { W, H } = World, walls = [];
    if (top)    walls.push({ x:0,   y:0,   w:W, h:t,  kind:'wall' });
    if (bottom) walls.push({ x:0,   y:H-t, w:W, h:t,  kind:'wall' });
    if (left)   walls.push({ x:0,   y:0,   w:t, h:H,  kind:'wall' });
    if (right)  walls.push({ x:W-t, y:0,   w:t, h:H,  kind:'wall' });
    return walls;
  };

  // Dev flag via URL ?dev=1
  function devFromURL(){
    const p = new URLSearchParams(location.search);
    return p.get('dev') === '1';
  }
  window.Dev = { enabled: devFromURL() };
})();
