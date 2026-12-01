<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Boat route</title>
<style>
  :root {
    --sea: #e4eef0;
    --ink: #1d3a44;
    --line: #2b5b6b;
    --stop: #f7fbfb;
    --hull: #b5533c;
    --sail: #fffaf0;
    --button: #1d3a44;
    --button-text: #f2f8f8;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --sea: #11262d;
      --ink: #d7e8ec;
      --line: #6fa3b3;
      --stop: #1b3a44;
      --hull: #d8765d;
      --sail: #f3ead6;
      --button: #d7e8ec;
      --button-text: #11262d;
    }
  }

  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    background: var(--sea);
    color: var(--ink);
    font-family: "Trebuchet MS", "Gill Sans", Verdana, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 28px;
    padding: 24px 16px;
  }

  #map {
    width: min(100%, 860px);
    height: auto;
    overflow: visible;
  }

  .route-line {
    fill: none;
    stroke: var(--line);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .stop {
    fill: var(--stop);
    stroke: var(--line);
    stroke-width: 3;
  }
  .stop-label {
    fill: var(--ink);
    font-size: 15px;
    text-anchor: middle;
  }
  .hull  { fill: var(--hull); stroke: var(--ink); stroke-width: 2.5; stroke-linejoin: round; }
  .mast  { stroke: var(--ink); stroke-width: 3; stroke-linecap: round; }
  .sail  { fill: var(--sail); stroke: var(--ink); stroke-width: 2.5; stroke-linejoin: round; }

  .controls {
    display: flex;
    flex-direction: column;
    gap: 14px;
    width: min(100%, 240px);
  }
  button {
    font: inherit;
    font-size: 1.15rem;
    padding: 12px 20px;
    background: transparent;
    color: var(--ink);
    border: 3px solid var(--ink);
    border-radius: 3px;
    cursor: pointer;
  }
  button:hover:not(:disabled) { background: var(--button); color: var(--button-text); }
  button:focus-visible { outline: 3px solid var(--line); outline-offset: 3px; }
  button:disabled { opacity: 0.4; cursor: not-allowed; }

  #status { min-height: 1.4em; margin: 0; font-size: 1rem; }
</style>
</head>
<body>

<svg id="map" viewBox="0 0 800 340" role="img" aria-label="Boat travelling along a route between stops"></svg>

<div class="controls">
  <button id="move-btn" type="button">Move</button>
  <button id="stay-btn" type="button">Stay</button>
</div>
<p id="status" aria-live="polite"></p>

<script>
/* ============================================================
   EDIT THIS SECTION TO CHANGE THE ROUTE
   ============================================================

   Map size is 800 wide x 340 tall (x goes right, y goes DOWN).

   Each stop is a circle on the map:
     id    – a unique name
     x, y  – where the circle is
     next  – the id of the stop the boat goes to when you press
             Move (use null for the last stop)
     via   – OPTIONAL bend points the line passes through on the
             way to the next stop, e.g. via: [[300, 200], [350, 260]]
             Leave it out for a straight line.
     label – OPTIONAL text under the circle

   To make the boat go down instead of straight, just change a
   stop's y value. To add a stop, add a new line and point the
   previous stop's "next" at it.
*/
const STOPS = [
  { id: "A", x: 80,  y: 200, next: "B", label: "Start" },
  { id: "B", x: 280, y: 215, next: "C" },
  { id: "C", x: 480, y: 215, next: "D", via: [[400, 200]] },
  { id: "D", x: 700, y: 210, next: null, label: "End" },
];

const START_STOP   = "A";            // where the boat begins
const BOAT_OFFSET  = { x: 0, y: -26 }; // boat position relative to a stop (negative y = above it)
const STOP_RADIUS  = 22;             // size of the circles
const BOAT_SPEED   = 140;            // pixels per second

/* Runs when "Stay" is clicked. Nothing for now: add your code here later. */
function onStay(currentStop) {
  // example: console.log("Staying at", currentStop.id);
}

/* ============================================================
   ENGINE – you shouldn't need to change anything below
   ============================================================ */
const SVG_NS = "http://www.w3.org/2000/svg";
const map = document.getElementById("map");
const moveBtn = document.getElementById("move-btn");
const stayBtn = document.getElementById("stay-btn");
const statusEl = document.getElementById("status");

const stopsById = Object.fromEntries(STOPS.map(s => [s.id, s]));

function el(name, attrs = {}, parent = map) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent.appendChild(node);
  return node;
}

/* Points a line passes through, from one stop to its next stop. */
function segmentPoints(stop) {
  const next = stopsById[stop.next];
  return [[stop.x, stop.y], ...(stop.via || []), [next.x, next.y]];
}

/* Lines are drawn first so circles sit on top of them. */
for (const stop of STOPS) {
  if (!stop.next) continue;
  if (!stopsById[stop.next]) {
    console.error(`Stop "${stop.id}" points at "${stop.next}", which doesn't exist.`);
    continue;
  }
  const pts = segmentPoints(stop);
  /* Start/end the visible line at the circle edge, not the centre. */
  const trimmed = trimEnds(pts, STOP_RADIUS);
  el("polyline", { class: "route-line", points: trimmed.map(p => p.join(",")).join(" ") });
}

for (const stop of STOPS) {
  el("circle", { class: "stop", cx: stop.x, cy: stop.y, r: STOP_RADIUS });
  if (stop.label) {
    const t = el("text", { class: "stop-label", x: stop.x, y: stop.y + STOP_RADIUS + 22 });
    t.textContent = stop.label;
  }
}

/* The boat: drawn with its origin at the bottom-centre of the hull. */
const boat = el("g", { id: "boat" });
el("line",    { class: "mast", x1: 0, y1: -4, x2: 0, y2: -58 }, boat);
el("path",    { class: "sail", d: "M 0 -58 L 24 -24 L 0 -24 Z" }, boat);
el("path",    { class: "hull", d: "M -34 -6 L 34 -6 Q 28 18 0 20 Q -28 18 -34 -6 Z" }, boat);

/* Hull bottom should sit just above the circle, so lift the boat by its depth. */
function placeBoat(x, y) {
  boat.setAttribute("transform", `translate(${x + BOAT_OFFSET.x}, ${y + BOAT_OFFSET.y})`);
}

/* ---------- movement ---------- */
let current = stopsById[START_STOP];
let moving = false;

placeBoat(current.x, current.y);
updateUI();

function pathLengths(pts) {
  const lens = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(d);
    total += d;
  }
  return { lens, total };
}

function pointAt(pts, lens, distance) {
  for (let i = 0; i < lens.length; i++) {
    if (distance <= lens[i]) {
      const t = lens[i] === 0 ? 0 : distance / lens[i];
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t,
      ];
    }
    distance -= lens[i];
  }
  return pts[pts.length - 1];
}

function trimEnds(pts, amount) {
  const out = pts.map(p => p.slice());
  const cut = (from, toward) => {
    const dx = toward[0] - from[0], dy = toward[1] - from[1];
    const d = Math.hypot(dx, dy) || 1;
    return [from[0] + (dx / d) * amount, from[1] + (dy / d) * amount];
  };
  out[0] = cut(pts[0], pts[1]);
  out[out.length - 1] = cut(pts[pts.length - 1], pts[pts.length - 2]);
  return out;
}

function moveBoat() {
  if (moving || !current.next) return;
  const target = stopsById[current.next];
  if (!target) return;

  const pts = segmentPoints(current);
  const { lens, total } = pathLengths(pts);
  const duration = (total / BOAT_SPEED) * 1000;
  const startTime = performance.now();
  moving = true;
  updateUI();

  function frame(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const [x, y] = pointAt(pts, lens, total * progress);
    placeBoat(x, y);
    if (progress < 1) {
      requestAnimationFrame(frame);
    } else {
      current = target;
      moving = false;
      updateUI();
    }
  }
  requestAnimationFrame(frame);
}

function updateUI() {
  const atEnd = !current.next;
  moveBtn.disabled = moving || atEnd;
  stayBtn.disabled = moving;
  statusEl.textContent = moving
    ? "Sailing…"
    : atEnd
      ? `Arrived at ${current.label || current.id}. This is the last stop.`
      : `Docked at ${current.label || current.id}.`;
}

moveBtn.addEventListener("click", moveBoat);
stayBtn.addEventListener("click", () => onStay(current));
</script>
</body>
</html>
