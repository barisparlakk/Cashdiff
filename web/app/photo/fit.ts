// Lays a photo out inside its section and maps the 360×792 app screen onto the phone in it.
//
// fitPhoto is also written into the page as an inline script (its source text), so that the first
// paint is already right. It must stay self-contained: nothing from outside its own body.

export type PhotoCorners = { w: number; h: number; quad: number[][] };
export type FitData = { wide: PhotoCorners; narrow?: PhotoCorners };

/** `root` is a photo header (with .wrap and .txt) or a [data-still] panel. */
export function fitPhoto(root: HTMLElement, data: FitData) {
  const small = window.matchMedia("(max-width: 820px)").matches;
  const still = root.hasAttribute("data-still");
  const q = (small && data.narrow) || data.wide;
  const stage = root.querySelector<HTMLElement>(".stage");
  if (!stage) return;
  const img = stage.querySelector("img");
  const screen = stage.querySelector<HTMLElement>(".scr");
  const W = root.clientWidth;
  if (!img || !W) return;

  let k: number;
  let left = 0;
  let top: number;
  if (still) {
    // Fills the panel, keeps the bottom edge and the phone in view.
    const H = root.clientHeight;
    k = Math.max(W / q.w, H / q.h) * (small ? 1.5 : 1);
    const mid = (q.quad[0][0] + q.quad[1][0]) / 2;
    left = Math.min(0, Math.max(W - q.w * k, W * 0.42 - mid * q.w * k));
    top = H - q.h * k;
  } else {
    const wrap = root.querySelector<HTMLElement>(".wrap");
    const txt = root.querySelector<HTMLElement>(".txt");
    if (!wrap || !txt) return;
    if (small) {
      // The text comes first; the section ends just under the phone.
      const need = txt.offsetHeight + parseFloat(getComputedStyle(wrap).paddingTop);
      k = W / q.w;
      const phoneTop = q.quad[0][1] * q.h * k;
      const H = Math.round(need + 34 + (q.h * k - phoneTop));
      wrap.style.height = H + "px";
      top = H - q.h * k;
    } else {
      // Covers the section, shifted so that the phone stays right of the text.
      wrap.style.height = "";
      const H = root.clientHeight;
      k = Math.max(W / q.w, H / q.h);
      let edge = 0;
      for (let i = 0; i < txt.children.length; i++) {
        const range = document.createRange();
        range.selectNodeContents(txt.children[i]);
        edge = Math.max(edge, range.getBoundingClientRect().right);
      }
      edge += 36 - root.getBoundingClientRect().left;
      left = Math.min(
        0,
        Math.max(W - q.w * k, edge - q.quad[3][0] * q.w * k, edge - q.quad[0][0] * q.w * k),
      );
      top = (H - q.h * k) * 0.7;
    }
  }

  const w = q.w * k;
  const h = q.h * k;
  stage.style.left = left + "px";
  stage.style.top = top + "px";
  stage.style.width = img.style.width = w + "px";
  stage.style.height = img.style.height = h + "px";
  if (!screen) return;

  // The perspective transform that takes the screen's corners to the four points in the photo.
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q.quad.map((p) => [p[0] * w, p[1] * h]);
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sy = y0 - y1 + y2 - y3;
  const D = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / D;
  const j = (dx1 * sy - sx * dy1) / D;
  const m = [
    (x1 - x0 + g * x1) / 360, (y1 - y0 + g * y1) / 360, 0, g / 360,
    (x3 - x0 + j * x3) / 792, (y3 - y0 + j * y3) / 792, 0, j / 792,
    0, 0, 1, 0,
    x0, y0, 0, 1,
  ];
  screen.style.transform = "matrix3d(" + m.join(",") + ")";
  screen.style.visibility = "visible";
}
