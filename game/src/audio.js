// DRIFTWOOD — audio.js
// One job: AudioSynth — every sound is a WebAudio oscillator, no audio files.
// The context starts on the first user gesture; muted state survives a restart.
DW.AudioSynth = (function () {
  var ctx = null;
  var muted = false;
  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }
  function tone(freq, dur, type, vol, slide) {
    if (muted) return;
    var ac = ensure();
    if (!ac) return;
    try {
      var o = ac.createOscillator();
      var g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, ac.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), ac.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + dur);
    } catch (e) { /* headless or blocked audio must never break the game */ }
  }
  function chopTick() { tone(180, 0.08, 'square', 0.07, 90); }
  function pickup() { tone(620, 0.12, 'sine', 0.12, 940); }
  function craft() { tone(320, 0.16, 'triangle', 0.12, 520); tone(520, 0.14, 'sine', 0.08, 700); }
  function eat() { tone(440, 0.1, 'sine', 0.1, 660); }
  function hurt() { tone(140, 0.22, 'sawtooth', 0.14, 60); }
  function growl() { tone(70, 0.5, 'sawtooth', 0.1, 45); }
  function winJingle() { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.25, 'sine', 0.12); }, i * 140); }); }
  function setMuted(m) { muted = m; }
  function isMuted() { return muted; }
  return { chopTick: chopTick, pickup: pickup, craft: craft, eat: eat, hurt: hurt, growl: growl, winJingle: winJingle, setMuted: setMuted, isMuted: isMuted, ensure: ensure };
})();
