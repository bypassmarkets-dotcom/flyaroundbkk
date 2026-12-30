# Changelog

## 2026-12-30 — Cinematic refinement pass

### Rendering quality
- Render resolution now follows the device pixel ratio (up to 2× CSS pixels) instead of being capped at 1× CSS pixels; the engine's own quality ladder (detail, shadows, vegetation, mirror) still steps down automatically on slow devices, and mobile now steps down pixel density with it.
- Anisotropic texture filtering raised from 8× to 16× (three.js clamps to what the GPU supports).
- Film look default made cleaner and crisper: depth-of-field 0.75 → 0.5, lens softness 1 → 0.5, chromatic fringe 1 → 0, grain 1 → 0.5, halation 1 → 0.85, vignette 1 → 0.85.
- Clean preset unchanged apart from motion blur (below).

### Motion blur
- Motion blur is off by default in both looks (`motion: 0`).
- If enabled, the shutter is 1/60 s (was 1/48 s at 24 fps), it ramps in smoothly with camera speed, and it only starts above a real movement threshold (view-projection delta 1.5, was 0.00001). Slow orbits, drags and pans stay crisp.

### Interface
- Redesigned as a dark, translucent, minimal viewer: no boxes around words, small icons, soft transitions.
- Bottom bar keeps only: fly the bus (white pill), tour, places, camera shots, settings.
- Sound toggle and About/Share are compact icon buttons in the top-right with tooltips and keyboard labels. `M` still toggles sound.
- Settings sheet holds time, weather and picture options in compact rows (one sheet at a time, as before).
- Camera shots panel restyled as a glass side panel on desktop and a bottom sheet on phones.
- About dialog is now dark glass and includes a Share block: locally generated QR code (no network), the link, copy-link and native share buttons. `qr.js` is self-contained and verified against a QR decoder.
- Places sheet with search, scene pills and grouped landmarks for Wang Sam Mo.
- Hovering the top-right tools keeps the interface awake; controls still fade away when idle and come back on movement or `H`.

### Responsive
- Phone layout: icon-only sheet buttons, no overlapping controls, bottom sheets with scroll limits, header wraps instead of colliding with the tools, story text is clamped at landmarks.
- Short landscape screens get compact dock and full-height shots panel.
- Safe-area insets respected for notch devices.

### Engine bundle patches (applied identically to all five `*/js/main.js`)
- `anisotropy: 8` / `anisotropy = 8` → 16.
- Motion-blur gate and shutter ramp as above.
- Idle detection now also treats `#tools:hover` as "in use".
- Default film preset in the bundle: `dof: .5`, `motion: 0` (also set at runtime by `refine.js`).
- Sound start: removed a stray `seen=-1` assignment in `on()` that threw `ReferenceError: seen is not defined` the first time sound was switched on; sound now starts without an error.

### Files added
- `refine.js` — runtime refinement layer loaded before the engine.
- `qr.js` — small MIT-style QR generator (byte mode, ECC M, versions 1–10).
- `README.md`, `CHANGELOG.md`.
