// Rendering refinements for the Udon Thani viewer, loaded before the engine bundle.
// - adaptive device pixel ratio (up to 2x CSS pixels, reduced by the engine's quality governor)
// - film look keeps its colour grade but drops motion blur, heavy softness and fringe by default
// - keeps the engine's own quality ladder (detail, shadows, vegetation) and only changes pixel density
(function () {
  'use strict';
  var density = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  var params = new URLSearchParams(location.search);
  var still = params.has('still');
  var forceQ = params.has('q');
  var hooked = false;

  // Q.scale / Q.out are in CSS pixels. Lift them by the device pixel ratio and cap at 2x CSS pixels.
  function lift() {
    var Q = B.E && B.E.Q;
    if (!Q || forceQ) return;
    var ns = Math.min(2, Q.scale * density);
    if (Math.abs(ns - Q.scale) > 1e-6 || Q.out !== 0) {
      Q.scale = ns;
      Q.out = 0;
      try {
        B.E.resize(globalThis.frameW || innerWidth, globalThis.frameH || innerHeight);
      } catch (e) {}
    }
  }
  function lens() {
    var L = B.mods && B.mods.lens;
    if (!L || !L.presets || L.__refined) return;
    L.__refined = true;
    // Still, crisp film look: no motion blur unless asked for, lighter softness, no fringe, less grain.
    Object.assign(L.presets.film, { motion: 0, dof: 0.5, bloom: 0.95, halation: 0.85, grain: 0.5, fringe: 0, soft: 0.5, vignette: 0.85 });
    Object.assign(L.presets.clean, { motion: 0 });
    if (L.current === 'film' || L.current === 'clean') L.set(L.presets[L.current]);
  }
  // The engine exposes B before its quality governor exists (asynchronously), except in ?still mode.
  function hook() {
    if (hooked || !window.B) return;
    var gov = B.gov;
    if (!gov) {
      if (!still) return;
    } else {
      var orig = gov.apply;
      gov.apply = function (level) {
        orig.call(this, level);
        lift();
      };
      lift();
    }
    lens();
    hooked = true;
    if (window.__refine) window.__refine.refined = true;
  }
  hook();
  if (!hooked) {
    var timer = setInterval(function () {
      hook();
      if (hooked) clearInterval(timer);
    }, 12);
    addEventListener('city-ready', hook);
    setTimeout(function () {
      clearInterval(timer);
    }, 120000);
  }
  window.__refine = { density: density, still: still, forced: forceQ, refined: hooked };
})();
