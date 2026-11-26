// Squarified treemap (Bruls et al.) — pure layout, no DOM.
// items: [{ ref, v }] sorted or not; returns [{ ref, x, y, w, h }] filling the box exactly.
export function squarify(items, x, y, W, H) {
  const list = items.filter((i) => i.v > 0).sort((a, b) => b.v - a.v);
  if (!list.length || W <= 0 || H <= 0) return [];
  const total = list.reduce((a, b) => a + b.v, 0);
  const k = (W * H) / total;
  const nodes = list.map((o) => ({ ref: o.ref, a: o.v * k }));
  const out = [];
  const r = { x, y, w: W, h: H };
  let row = [];

  const worst = (rw, s) => {
    const sum = rw.reduce((a, b) => a + b.a, 0);
    const mx = Math.max(...rw.map((n) => n.a));
    const mn = Math.min(...rw.map((n) => n.a));
    return Math.max((s * s * mx) / (sum * sum), (sum * sum) / (s * s * mn));
  };
  const lay = (rw) => {
    const sum = rw.reduce((a, b) => a + b.a, 0);
    const side = Math.min(r.w, r.h);
    const thick = sum / side;
    const horiz = r.w >= r.h;
    let off = 0;
    rw.forEach((n) => {
      const len = n.a / thick;
      out.push(horiz ? { ref: n.ref, x: r.x, y: r.y + off, w: thick, h: len } : { ref: n.ref, x: r.x + off, y: r.y, w: len, h: thick });
      off += len;
    });
    if (horiz) {
      r.x += thick;
      r.w -= thick;
    } else {
      r.y += thick;
      r.h -= thick;
    }
  };
  for (const n of nodes) {
    const s = Math.min(r.w, r.h);
    if (!row.length || worst([...row, n], s) <= worst(row, s)) row.push(n);
    else {
      lay(row);
      row = [n];
    }
  }
  if (row.length) lay(row);
  return out;
}

/**
 * Two-level layout: phases (big blocks, with a header strip) containing tasks.
 * phases: [{ id, tasks: [{ id, weight }] }]
 * Returns { phases: {id: rect}, tasks: {id: rect} } in px, relative to the box.
 */
export function layoutTree(phases, W, H, { gap = 6, head = 32, pad = 6 } = {}) {
  const out = { phases: {}, tasks: {} };
  const items = phases.map((p) => ({ ref: p, v: p.tasks.reduce((a, t) => a + t.weight, 0) + (head ? 3.5 : 0.8) }));
  squarify(items, 0, 0, W, H).forEach((r) => {
    const p = r.ref;
    const px = r.x + gap / 2;
    const py = r.y + gap / 2;
    const pw = Math.max(0, r.w - gap);
    const ph = Math.max(0, r.h - gap);
    out.phases[p.id] = { x: px, y: py, w: pw, h: ph };
    const ix = px + pad;
    const iy = py + head + (head ? 2 : pad - 2);
    const iw = pw - pad * 2;
    const ih = ph - head - (head ? 2 : pad - 2) - pad;
    if (iw < 6 || ih < 6) return;
    squarify(p.tasks.map((t) => ({ ref: t, v: t.weight })), ix, iy, iw, ih).forEach((q) => {
      out.tasks[q.ref.id] = { x: q.x + 2, y: q.y + 2, w: Math.max(0, q.w - 4), h: Math.max(0, q.h - 4) };
    });
  });
  return out;
}

// How should a task label be set inside a w×h block?
// Text always wraps — on spaces and after hyphens — and is NEVER replaced by an ellipsis.
// Lines are measured with the real font (canvas), so what we compute is what the browser draws.
// 1. horizontal, in fixed type tiers (bigger blocks get bigger tiers; no word is torn)
// 2. tall + narrow blocks: the label runs vertically
// 3. last resort: smallest size, a word that is wider than the block is broken with a hyphen
// Returns null only when the block is too small for any text (the hover card still names it).
const TIERS = [16, 14, 12.5, 11.5, 10.5];
const FONT = "Poppins, system-ui, sans-serif";
let ctx = null;
const cache = new Map();

export function resetMeasure() {
  cache.clear();
}

function textWidth(text, fs) {
  const key = `${fs}|${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  if (!ctx && typeof document !== "undefined") ctx = document.createElement("canvas").getContext("2d");
  let wd;
  if (ctx) {
    ctx.font = `500 ${fs}px ${FONT}`;
    wd = ctx.measureText(text).width;
  } else wd = text.length * fs * 0.6;
  cache.set(key, wd);
  return wd;
}

function tokens(label) {
  return label
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((w) => w.match(/[^-]+-?|-/g) ?? [w]);
}

// greedy wrap; returns null when a token is wider than maxW and breaking is not allowed
function wrap(label, maxW, fs, allowBreak) {
  const lines = [];
  let cur = "";
  let glue = false;
  for (let t of tokens(label)) {
    while (textWidth(t, fs) > maxW) {
      if (!allowBreak) return null;
      if (cur) {
        lines.push(cur);
        cur = "";
      }
      let k = t.length - 1;
      while (k > 2 && textWidth(`${t.slice(0, k)}-`, fs) > maxW) k -= 1;
      if (t.length - k === 1 && k > 3) k -= 1; // don't strand a single letter
      lines.push(`${t.slice(0, k)}-`);
      t = t.slice(k);
    }
    const joined = cur ? cur + (glue ? "" : " ") + t : t;
    if (!cur || textWidth(joined, fs) <= maxW) cur = joined;
    else {
      lines.push(cur);
      cur = t;
    }
    glue = t.endsWith("-");
  }
  if (cur) lines.push(cur);
  return lines;
}

export function fitLabel(label, w, h, footer = false) {
  const small = w < 112 || h < 80;
  const padX = small ? 8 : 11;
  const padY = small ? 8 : 10;
  const base = { padX, padY };
  const availW = w - padX * 2;
  const reserve = footer ? 22 : 0;
  const availH = h - padY * 2 - reserve;
  const area = Math.sqrt(w * h);
  const start = area > 150 ? 0 : area > 105 ? 1 : 2;

  if (availW >= 24 && availH >= 12) {
    for (let i = start; i < TIERS.length; i++) {
      const fs = TIERS[i];
      const lines = wrap(label, availW, fs, false);
      if (lines && lines.length * fs * 1.25 <= availH) return { ...base, fontSize: fs, lines, mode: "h" };
    }
  }

  // tall, narrow block: set the label vertically so every word stays whole
  if (h > w * 1.5) {
    const fs = 11.5;
    const len = h - padY * 2 - reserve;
    const cols = Math.floor((w - 12) / (fs * 1.25));
    const lines = cols >= 1 && len > 40 ? wrap(label, len, fs, false) : null;
    if (lines && lines.length <= cols) return { ...base, fontSize: fs, lines, mode: "v" };
  }

  // last resort: smaller sizes, break only the words that cannot fit; footer is dropped before text is
  if (w < 34) return null;
  let best = null;
  for (const fs of [10.5, 10, 9.5, 9]) {
    for (const withFooter of footer ? [true, false] : [false]) {
      const cap = Math.floor((h - padY * 2 - (withFooter ? 22 : 0)) / (fs * 1.25));
      const lines = wrap(label, availW, fs, true);
      if (!lines || cap < 1) continue;
      if (lines.length <= cap) return { ...base, fontSize: fs, lines, mode: "break", noFooter: footer && !withFooter };
      if (!best) best = { ...base, fontSize: fs, lines: lines.slice(0, cap), mode: "break", noFooter: footer };
    }
  }
  return best;
}
