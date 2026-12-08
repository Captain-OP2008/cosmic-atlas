/* ============================================================================
 * music.js —— 背景音乐（零依赖、file:// 可用、遵守自动播放策略）
 * 两首曲目顺序轮播；首次用户交互后自动开始（或用户主动点 HUD 的 ♪ 开关）。
 * 记忆：localStorage 'cosmos-bgm' = 'on' | 'off'
 * ========================================================================== */
(function () {
  'use strict';

  var TRACKS = [
    'assets/audio/cosmic-horizons.mp3',
    'assets/audio/cosmic-horizons-2.mp3'
  ];
  var LS_KEY = 'cosmos-bgm';
  var VOLUME = 0.3;

  var enabled = true;          // 用户意图：是否希望有音乐
  var idx = 0;                 // 当前曲目
  var button = null;
  var audio = null;
  var gestureArmed = false;    // 是否在等首次用户手势

  function readPref() {
    try {
      var v = localStorage.getItem(LS_KEY);
      if (v === 'on') return true;
      if (v === 'off') return false;
    } catch (e) { /* 隐私模式等 */ }
    return true;
  }

  function writePref() {
    try { localStorage.setItem(LS_KEY, enabled ? 'on' : 'off'); } catch (e) { /* ignore */ }
  }

  function paint(on) {
    if (!button) return;
    button.classList.toggle('is-on', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    var zh = on ? '暂停背景音乐' : '播放背景音乐';
    var en = on ? 'Pause background music' : 'Play background music';
    var label = document.documentElement.lang === 'en' ? en : zh;
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  }

  function load(i) {
    idx = (i + TRACKS.length) % TRACKS.length;
    audio.src = TRACKS[idx];
  }

  function play() {
    if (!audio) return;
    if (!audio.getAttribute('src')) load(idx);
    audio.volume = VOLUME;
    var p = audio.play();
    if (p && p.catch) {
      p.catch(function () {
        paint(false);
        armGesture();
      });
    }
  }

  function pause() {
    audio.pause();
  }

  function onEnded() {
    load(idx + 1);
    if (enabled) play();
  }

  function toggle() {
    // 以播放器的真实状态为准：首次点击时 audio 还没加载，视为要开始播放
    if (!audio.paused) {
      enabled = false;
      writePref();
      pause();
      paint(false);
    } else {
      enabled = true;
      writePref();
      play();
      paint(true);
    }
  }

  function armGesture() {
    if (gestureArmed) return;
    gestureArmed = true;
    var kick = function (e) {
      if (button && (e.target === button || (e.target && e.target.closest && e.target.closest('#music-toggle')))) {
        return; // 按钮自己会处理
      }
      document.removeEventListener('pointerdown', kick, true);
      document.removeEventListener('keydown', kick, true);
      gestureArmed = false;
      if (!enabled) return;
      if (!audio.paused) return;
      play();
      paint(true);
    };
    document.addEventListener('pointerdown', kick, true);
    document.addEventListener('keydown', kick, true);
  }

  function init() {
    button = document.getElementById('music-toggle');
    audio = document.getElementById('bgm');
    if (!button || !audio) return;

    enabled = readPref();
    audio.volume = VOLUME;
    audio.addEventListener('ended', onEnded);
    paint(false);

    button.addEventListener('click', toggle);

    if (enabled) armGesture();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
