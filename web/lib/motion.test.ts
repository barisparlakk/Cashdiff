import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyMatrix,
  ease,
  flightQuad,
  growQuad,
  islandWide,
  mixQuad,
  openStep,
  phoneScale,
  progress,
  quadMatrix,
  rectQuad,
  restOf,
  screenAt,
  stripAt,
  type Quad,
} from "./motion.ts";

const close = (a: number[], b: number[]) =>
  a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) < 1e-6, `${a} is not ${b}`));

test("progress stays between 0 and 1, also with no distance", () => {
  assert.equal(progress(-5, 0, 10), 0);
  assert.equal(progress(5, 0, 10), 0.5);
  assert.equal(progress(50, 0, 10), 1);
  assert.equal(progress(3, 4, 4), 0);
  assert.equal(progress(4, 4, 4), 1);
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
});

test("each screen rests, moves forward only, and the last one stays", () => {
  assert.equal(screenAt(0, 3), 0);
  assert.equal(screenAt(1, 3), 2);
  let last = 0;
  for (let p = 0; p <= 1; p += 0.01) {
    const at = screenAt(p, 3);
    assert.ok(at >= last);
    last = at;
  }
  for (const i of [0, 1, 2]) assert.equal(screenAt(restOf(i, 3), 3), i);
});

test("the matrix takes the box's corners to the four points", () => {
  const quad: Quad = [[716, 237], [920, 238], [932, 704], [725, 708]];
  const m = quadMatrix(quad, 360, 792);
  close(applyMatrix(m, 0, 0), quad[0]);
  close(applyMatrix(m, 360, 0), quad[1]);
  close(applyMatrix(m, 360, 792), quad[2]);
  close(applyMatrix(m, 0, 792), quad[3]);
});

test("the flight starts on the photo's phone and ends upright in the panel", () => {
  const photo: Quad = [[716, 237], [920, 238], [932, 704], [725, 708]];
  const panel = rectQuad(900, 1300, 300, 636);
  assert.deepEqual(mixQuad(photo, panel, 0), photo);
  assert.deepEqual(mixQuad(photo, panel, 1), panel);
  close(quadMatrix(panel, 300, 636), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 900, 1300, 0, 1]);
});

test("the frame sits evenly around an upright screen", () => {
  const grown = growQuad(rectQuad(12, 12, 360, 792), 360, 792, 12);
  rectQuad(0, 0, 384, 816).forEach((p, i) => close(grown[i], p));
});

test("the flying phone stays on the photo's phone until 0.1 and lands on its place", () => {
  const photo: Quad = [[716, 237], [920, 238], [932, 704], [725, 708]];
  const panel = rectQuad(869, 1032, 300, 636);
  assert.deepEqual(flightQuad(0, photo, panel), photo);
  assert.deepEqual(flightQuad(0.1, photo, panel), photo);
  assert.notDeepEqual(flightQuad(0.11, photo, panel), photo);
  assert.deepEqual(flightQuad(1, photo, panel), panel);
});

test("the flying phone holds its height in the window instead of bobbing", () => {
  const photo: Quad = [[679, 230], [905, 231], [919, 711], [688, 716]];
  const panel = rectQuad(869, 1032, 300, 636);
  // 900px to where the section pins: the phone's top, as seen in the window.
  const top = (s: number) => flightQuad(s, photo, panel)[0][1] - s * 900;
  const [a, b] = [top(0.1), top(1)];
  let last = a;
  for (let s = 0.1; s <= 1; s += 0.005) {
    assert.ok(top(s) <= Math.max(a, b) + 1e-6 && top(s) >= Math.min(a, b) - 1e-6, `${top(s)} at ${s}`);
    assert.ok((top(s) - last) * (b - a) >= -1e-6, `turns back at ${s}`);
    last = top(s);
  }
});

test("the app only scrolls on while the page scrolls down, from refund to refund", () => {
  // 900px to where the section pins, then 2000px of pin.
  const at = (y: number) => stripAt(progress(y, 0, 900), progress(y - 900, 0, 2000));
  assert.equal(at(0), 0);
  assert.equal(at(405), 0);
  assert.equal(at(900), 1);
  assert.equal(at(2900), 3);
  let last = 0;
  for (let y = 0; y <= 3000; y += 3) {
    assert.ok(at(y) >= last, `goes back at ${y}`);
    assert.ok(at(y) - last < 0.1, `jumps at ${y}`);
    last = at(y);
  }
});

test("the island is wide on the refund pages only", () => {
  assert.deepEqual([0, 0.49, 0.5, 1, 2, 2.5, 2.51, 3].map(islandWide), [
    true, true, false, false, false, false, true, true,
  ]);
});

test("the open step is the screen that is mostly showing", () => {
  assert.equal(openStep(0), 0);
  assert.equal(openStep(1), 2);
  for (const i of [0, 1, 2]) assert.equal(openStep(restOf(i, 3)), i);
  // The middle of the first slide: the rest ends at 0.6 of a third, the slide at a third.
  assert.equal(openStep(0.79 / 3), 0);
  assert.equal(openStep(0.81 / 3), 1);
});

test("the phone keeps the still page's proportions, and stays readable in a short panel", () => {
  assert.equal(phoneScale(730, false), 0.78);
  assert.ok(phoneScale(464, false) * 816 < 464);
  assert.equal(phoneScale(200, true), 0.56);
  assert.equal(phoneScale(500, true), 0.74);
});
