(function(){
  const state = {
    left:false, right:false,
    // one-shot broadcast flag so BOTH players receive the same buffered jump
    jumpJustPressed:false
  };

  window.Input = state;

  window.addEventListener('keydown', (e)=>{
    if (e.key === 'ArrowLeft')  state.left = true;
    if (e.key === 'ArrowRight') state.right = true;
    if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Space') state.jumpJustPressed = true;
    if (e.key === 'r' || e.key === 'R') {
      if (window.Game && Game.restart) Game.restart();
    }
  });
  window.addEventListener('keyup', (e)=>{
    if (e.key === 'ArrowLeft')  state.left = false;
    if (e.key === 'ArrowRight') state.right = false;
    // we don't need to track jump hold here for this foundation
  });
})();
