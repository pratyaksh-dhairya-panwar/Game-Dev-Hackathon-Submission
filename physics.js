window.AABB = function(a,b){
  return !(a.x+a.w <= b.x || a.x >= b.x+b.w || a.y+a.h <= b.y || a.y >= b.y+b.h);
};
window.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

window.resolveCollisions = function(player, plats, dt){
  // Horizontal
  player.x += player.vx * dt;
  for (const r of plats){
    if (!AABB(player, r)) continue;
    if (player.vx > 0) player.x = r.x - player.w;
    else if (player.vx < 0) player.x = r.x + r.w;
    player.vx = 0;
  }
  // Vertical
  player.y += player.vy * dt;
  player.onGround = false;
  for (const r of plats){
    if (!AABB(player, r)) continue;
    if (player.vy > 0){ // falling
      player.y = r.y - player.h;
      player.vy = 0;
      player.onGround = true;
      player.coyote = Tuning.COYOTE_TIME;
    } else if (player.vy < 0){ // rising
      player.y = r.y + r.h;
      player.vy = 0;
    }
  }
// World bounds (no bottom clamp → can fall out and trigger loss)
if (player.x < 0){ player.x = 0; player.vx = 0; }
if (player.x + player.w > World.W){ player.x = World.W - player.w; player.vx = 0; }
// Deliberately no clamp for player.y + player.h > World.H

};

window.applyMovement = function(player, input, dt){
  // Horizontal
  let ax = 0;
  if (input.left)  ax -= Tuning.MOVE_ACCEL;
  if (input.right) ax += Tuning.MOVE_ACCEL;
  player.vx += ax * dt;

  // Friction
  const fric = player.onGround ? Tuning.GROUND_FRICTION : Tuning.AIR_FRICTION;
  if (ax === 0){
    if (player.vx > 0) player.vx = Math.max(0, player.vx - fric * dt);
    else if (player.vx < 0) player.vx = Math.min(0, player.vx + fric * dt);
  }
  player.vx = clamp(player.vx, -Tuning.MOVE_MAX, Tuning.MOVE_MAX);

  // Gravity
  player.vy += Tuning.GRAVITY * dt;

  // Per-player buffer + coyote
  if (player.jumpBuffer > 0){
    if (player.onGround || player.coyote > 0){
      player.vy = -Tuning.JUMP_SPEED;
      player.onGround = false;
      player.coyote = 0;
      player.jumpBuffer = 0;
    }
  }

  if (!player.onGround) player.coyote = Math.max(0, player.coyote - dt);
  player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
};
