// levels/index.js
(function(){
  const LevelDefs = [ window.Level1, window.Level2, window.Level3, window.Level4, window.Level5 ];

  function levelIdxFromURL(){
    const p = new URLSearchParams(location.search);
    const i = parseInt(p.get('level'), 10);
    if (Number.isFinite(i) && i >= 1 && i <= LevelDefs.length) return i - 1;
    return 0;
  }

  function deepClone(obj){
    if (typeof structuredClone === 'function') return structuredClone(obj);
    return JSON.parse(JSON.stringify(obj));
  }

  let currentIdx = levelIdxFromURL();
  window.getActiveLevel = () => deepClone(LevelDefs[currentIdx]);
  window.getLevelNumber = () => currentIdx + 1;

  // persist last level for Home "Continue"
  function persist(){
    localStorage.setItem('DSP_LAST_LEVEL', String(currentIdx + 1));
  }

  window.setLevel = function(n){
    const idx = Math.max(1, Math.min(LevelDefs.length, n|0)) - 1;
    if (idx === currentIdx) { // still refresh URL + restart
      const params = new URLSearchParams(location.search);
      params.set('level', String(idx + 1));
      history.replaceState(null, '', `${location.pathname}?${params.toString()}`);
      window.Level = getActiveLevel();
      persist();
      if (window.Game?.restart) Game.restart();
      return;
    }
    currentIdx = idx;
    const params = new URLSearchParams(location.search);
    params.set('level', String(idx + 1));
    history.replaceState(null, '', `${location.pathname}?${params.toString()}`);
    window.Level = getActiveLevel();
    persist();
    if (window.Game?.restart) Game.restart();
  };

  // initialize
  window.Level = getActiveLevel();
  persist();
})();
