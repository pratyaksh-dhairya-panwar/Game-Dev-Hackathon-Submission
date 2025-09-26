// levels/level3.js
(function(){
  const wallT = 12;
  const groundY = 480;
  const groundH = World.H - groundY;
  const groundLeftX = wallT;
  const groundRightX = World.W - wallT;
  const groundW = groundRightX - groundLeftX;

  window.Level3 = {
    left: {
      bg: cssVar('--left-sky'),
      platColor: cssVar('--platL'),
      door: { x: World.W - wallT - 100, y: groundY - 54, w: 28, h: 54 },
      platforms: [
        ...makeWallsSelective({ top:true, left:true, right:true, bottom:false }, wallT),
        { id:'groundL', x: groundLeftX, y: groundY, w: groundW, h: groundH }
      ],
      spawn: { x: groundLeftX + 20, y: groundY - Tuning.PLAYER.h - 1 },
      triggers: [
{
  type: 'retract_ground',
  zone:     { x: 260, y: 0, w: 8, h: World.H },  // a few px before the gap
  groundId: 'groundL',
  gap:      { x: 280, w: 60 },                   // the segment that will slide away
  dir:      'left',                               // ⬅️ NEW
  slideSpeed: 520,
  triggered: false
},
      ]
    },

    right: {
      bg: cssVar('--right-sky'),
      platColor: cssVar('--platR'),
      door: { x: World.W - wallT - 100, y: groundY - 54, w: 28, h: 54 },
      platforms: [
        ...makeWallsSelective({ top:true, left:true, right:true, bottom:false }, wallT),
        { id:'groundR', x: groundLeftX, y: groundY, w: groundW, h: groundH }
      ],
      spawn: { x: groundLeftX + 20, y: groundY - Tuning.PLAYER.h - 1 },
      triggers: [
        {
            type: 'retract_ground',
            zone:     { x: 450, y: 0, w: 8, h: World.H },
            groundId: 'groundR',
            gap:      { x: 460, w: 60 },
            dir:      'right',                              // ⬅️ NEW
            slideSpeed: 520,
            triggered: false
            }
      ]
    }
  };
})();
