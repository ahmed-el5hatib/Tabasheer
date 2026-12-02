/* Slides on an infinite board: frames (16:9 rectangles) shown in order, with animated camera transitions. Pure logic here, UI hooks in app.js. */
(function (g) {
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  /* camera that shows frame f centred in a W x H screen with a margin (fraction) */
  function cameraFor(f, W, H, margin) { const m = 1 - (margin == null ? 0.04 : margin) * 2, z = Math.min(W / f.w, H / f.h) * m; return { z, x: (W - f.w * z) / 2 - f.x * z, y: (H - f.h * z) / 2 - f.y * z }; }
  /* interpolate between two cameras so the motion looks like a smooth "fly": zoom in log space, position follows the point at the screen centre */
  function lerpCam(a, b, t, W, H) { t = ease(Math.max(0, Math.min(1, t))); const z = a.z * Math.pow(b.z / a.z, t); const wa = { x: (W / 2 - a.x) / a.z, y: (H / 2 - a.y) / a.z }, wb = { x: (W / 2 - b.x) / b.z, y: (H / 2 - b.y) / b.z }; const cx = wa.x + (wb.x - wa.x) * t, cy = wa.y + (wb.y - wa.y) * t; return { z, x: W / 2 - cx * z, y: H / 2 - cy * z }; }
  function newFrame(frames, center, size) { const w = size || 960, h = Math.round(w * 9 / 16); return { id: 'fr' + Math.random().toString(36).slice(2, 8), x: Math.round(center.x - w / 2), y: Math.round(center.y - h / 2), w, h, name: 'Slide ' + (frames.length + 1) }; }
  const api = { ease, cameraFor, lerpCam, newFrame };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.WB_SLIDES = api;
})(typeof window !== 'undefined' ? window : globalThis);
