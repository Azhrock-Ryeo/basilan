/* The Yakan weave from the landing page, drawn small: a band for cards and a field for the login page. */
(() => {
'use strict';
const W = window.YakanWeave;
if (!W) return;
const paint = (cv, cols, r0, rows, dx) => {
  cv.width = cols; cv.height = rows;
  const g = cv.getContext('2d');
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { g.fillStyle = W.PAL[W.motif(x + dx, y + r0, 13)]; g.fillRect(x, y, 1, 1); }
};
/* one repeat of the diamond band: 28 threads wide, 9 rows */
const band = document.createElement('canvas');
paint(band, 84, 9, 9, 0);
document.documentElement.style.setProperty('--weave', `url(${band.toDataURL()})`);
/* the login panel is drawn again by app.js on every render, so fill any new canvas */
const field = () => document.querySelectorAll('canvas.weave').forEach(cv => {
  const h = cv.clientHeight, w = cv.clientWidth; if (!w) return;
  const rows = 26, cols = Math.ceil(w / (h / rows)); if (cv.width === cols && cv.height === rows) return;
  paint(cv, cols, 0, rows, 0);
});
new MutationObserver(field).observe(document.getElementById('root'), {childList: true});
addEventListener('resize', field);
field();
})();
