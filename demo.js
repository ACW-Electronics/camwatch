// Draws the saved CamWatch output (media/*.json) over the plain video.
const $ = s => document.querySelector(s);
const video = $('#video'), canvas = $('#overlay'), g = canvas.getContext('2d'), on = $('#on'), log = $('#log');
const COLOR = { high: '#ff5b47', medium: '#ffb347' }, SEEN = '#1fd1b2';
// Joint pairs. Joints 0-4 (face) are left out of the files, so these are COCO numbers minus 5.
const BONES = [[0, 1], [0, 2], [2, 4], [1, 3], [3, 5], [0, 6], [1, 7], [6, 7], [6, 8], [8, 10], [7, 9], [9, 11]];
let data = null, wanted = '';

const clock = s => `0:${String(Math.floor(s)).padStart(2, '0')}`;

async function load(name) {
  wanted = name;
  data = null;
  log.replaceChildren();
  document.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === name));
  video.poster = `media/${name}.jpg`;
  video.src = `media/${name}.mp4`;
  if (started) video.play().catch(() => {});
  const r = await fetch(`media/${name}.json`);
  if (!r.ok) throw new Error(`media/${name}.json: ${r.status}`);
  const d = await r.json();
  if (wanted !== name) return;                    // another clip was picked meanwhile
  data = d;
  canvas.width = d.w; canvas.height = d.h;
  for (const a of d.alerts) {
    const li = document.createElement('li'), b = document.createElement('button');
    li.style.setProperty('--c', COLOR[a.severity]);
    li.dataset.t = a.t;
    b.append(a.label, Object.assign(document.createElement('span'), { textContent: clock(a.t) }));
    b.onclick = () => { video.currentTime = a.t; };
    li.append(b); log.append(li);
  }
}

function label(text, x, y, color) {
  g.font = '700 21px "Schibsted Grotesk", sans-serif';
  const w = g.measureText(text).width + 16;
  x = Math.min(Math.max(x, 0), canvas.width - w); y = Math.max(y, 30);
  g.fillStyle = color; g.fillRect(x, y - 30, w, 30);
  g.fillStyle = '#10202b'; g.fillText(text, x + 8, y - 8);
}

function draw() {
  requestAnimationFrame(draw);
  if (!data) return;
  g.clearRect(0, 0, canvas.width, canvas.height);
  const t = video.currentTime;
  for (const li of log.children) li.classList.toggle('hit', t >= +li.dataset.t);
  if (!on.checked) return;
  g.lineWidth = 3; g.lineJoin = 'round';
  for (const z of data.zones) {
    g.beginPath(); z.points.forEach(([x, y]) => g.lineTo(x * canvas.width, y * canvas.height)); g.closePath();
    g.setLineDash([12, 8]); g.strokeStyle = '#fff'; g.stroke(); g.setLineDash([]);
  }
  const frame = data.frames[Math.min(Math.floor(t / data.step + 0.01), data.frames.length - 1)];
  for (const [, rule, [x1, y1, x2, y2], joints] of frame) {
    const color = rule ? COLOR[data.severity[rule]] : SEEN;
    g.strokeStyle = '#ffffffcc'; g.beginPath();
    for (const [a, b] of BONES) if (joints[a] && joints[b]) { g.moveTo(...joints[a]); g.lineTo(...joints[b]); }
    g.stroke();
    g.strokeStyle = color; g.strokeRect(x1, y1, x2 - x1, y2 - y1);
    label(rule ? data.labels[rule] : 'Person', x1, y1, color);
  }
}

on.onchange = () => { log.hidden = !on.checked; $('#logoff').hidden = on.checked; };
document.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => load(b.dataset.c).catch(console.error); });
const play = $('#play');
const showState = () => { play.textContent = video.paused ? 'Play' : 'Pause'; play.setAttribute('aria-label', `${play.textContent} video`); };
video.onplay = video.onpause = showState;
let started = false, stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
play.onclick = () => { stopped = !video.paused; started = !stopped; stopped ? video.pause() : video.play(); };
new IntersectionObserver(([e]) => {
  started = e.isIntersecting && !stopped;
  started ? video.play().catch(() => {}) : video.pause();
}, { threshold: 0.3 }).observe(video);
showState();
load('livingroom').catch(console.error);
draw();
