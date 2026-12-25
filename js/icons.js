// Procedurally drawn icons (no image files): item badges, language flags, speaker.
// Each function returns a <canvas>.

export const ICON_SIZE = 64;

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function paint(w, h, fn) {
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b, a = 1] = fn(x, y);
      const i = (y * w + x) * 4;
      img.data[i] = r * 255;
      img.data[i + 1] = g * 255;
      img.data[i + 2] = b * 255;
      img.data[i + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const CLEAR = [0, 0, 0, 0];
const WHITE = [1, 1, 1, 1];
const darken = (c, k) => [c[0] * (1 - k), c[1] * (1 - k), c[2] * (1 - k), 1];
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 1];
const len = (x, y) => Math.hypot(x, y);

function inPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inStar(u, v, rOut, rIn) {
  const poly = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10;
    const r = i % 2 === 0 ? rOut : rIn;
    poly.push([Math.sin(a) * r, Math.cos(a) * r]);
  }
  return inPoly(u, v, poly);
}

function segDist(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const h = Math.min(1, Math.max(0, ((px - ax) * abx + (py - ay) * aby) / (abx * abx + aby * aby)));
  return len(px - ax - abx * h, py - ay - aby * h);
}

const BOLT = [[0.15, 0.95], [-0.55, -0.05], [-0.05, -0.05], [-0.2, -0.95], [0.55, 0.1], [0.05, 0.1]];
const BOLT_IN = BOLT.map(([x, y]) => [x * 0.78, y * 0.78]);

function symbol(type, u, v) {
  const dark = [0.08, 0.08, 0.1, 1];
  switch (type) {
    case "star":
      if (inStar(u, v + 0.05, 1.0, 0.42)) return inStar(u, v + 0.05, 0.8, 0.32) ? [1, 0.92, 0.3] : [0.7, 0.45, 0];
      break;
    case "shield": {
      const w = v > -0.1 ? 0.75 : 0.75 * (1 - (-0.1 - v) / 0.95);
      if (v < 0.85 && v > -1.05 && Math.abs(u) < w) {
        if (v < 0.72 && Math.abs(u) < w - 0.14) {
          if (Math.abs(u) < 0.1 || Math.abs(v - 0.25) < 0.1) return WHITE;
          return [0.25, 0.65, 1];
        }
        return WHITE;
      }
      break;
    }
    case "heart": {
      const x = u * 1.15, y = v * 1.15 + 0.15;
      const q = (x * x + y * y - 1) ** 3 - x * x * y ** 3;
      if (q <= 0) {
        const x2 = x * 1.25, y2 = y * 1.25 + 0.05;
        const q2 = (x2 * x2 + y2 * y2 - 1) ** 3 - x2 * x2 * y2 ** 3;
        if (q2 <= 0) return len(x + 0.35, y - 0.35) < 0.16 ? WHITE : [1, 0.25, 0.35];
        return WHITE;
      }
      break;
    }
    case "freeze": {
      let best = 9;
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI / 3) * i;
        const dx = Math.sin(a), dy = Math.cos(a);
        best = Math.min(best, segDist(u, v, -dx * 0.95, -dy * 0.95, dx * 0.95, dy * 0.95));
        for (const s of [-1, 1]) {
          const bx = dx * 0.55 * s, by = dy * 0.55 * s;
          const ex = dx * s, ey = dy * s;
          const sx = -ey, sy = ex;
          best = Math.min(best, segDist(u, v, bx, by, bx + (ex + sx) * 0.3, by + (ey + sy) * 0.3));
          best = Math.min(best, segDist(u, v, bx, by, bx + (ex - sx) * 0.3, by + (ey - sy) * 0.3));
        }
      }
      if (best < 0.09) return [0.85, 0.97, 1];
      break;
    }
    case "bomb":
      if (segDist(u, v, 0.3, 0.45, 0.55, 0.75) < 0.07) return [0.75, 0.6, 0.4];
      if (len(u - 0.62, v - 0.85) < 0.17) return [1, 0.85, 0.2];
      if (Math.abs(u - 0.22) < 0.15 && v > 0.28 && v < 0.5 && Math.abs(u - 0.22) + (v - 0.28) < 0.4) return [0.3, 0.3, 0.35];
      if (len(u + 0.08, v + 0.12) < 0.68) return len(u + 0.3, v - 0.12) < 0.15 ? [0.6, 0.6, 0.65] : dark;
      break;
    case "amphibious":
      if (v > -0.05 && v < 0.35 && Math.abs(u) < 0.62) return v > 0 ? [0.3, 0.85, 0.6] : [0.15, 0.4, 0.3];
      if (v >= 0.35 && v < 0.6 && Math.abs(u + 0.05) < 0.28) return [0.45, 0.95, 0.7];
      if (Math.abs(v - 0.47) < 0.06 && u > 0.2 && u < 0.8) return dark;
      for (let k = 0; k < 2; k++) {
        const wy = -0.3 - k * 0.38 + Math.sin(u * 6 + k * 1.5) * 0.1;
        if (Math.abs(v - wy) < 0.09 && Math.abs(u) < 0.95) return [0.55, 0.85, 1];
      }
      break;
    case "flame": {
      const body = len(u, v + 0.3) < 0.58 || (v > -0.3 && v < 0.95 && Math.abs(u) < 0.58 * (1 - (v + 0.3) / 1.25));
      if (body) {
        const core = len(u, v + 0.42) < 0.32 || (v > -0.42 && v < 0.45 && Math.abs(u) < 0.32 * (1 - (v + 0.42) / 0.87));
        return core ? [1, 0.92, 0.35] : [1, 0.35, 0.08];
      }
      break;
    }
    case "speed":
      if (inPoly(u, v, BOLT)) return inPoly(u, v, BOLT_IN) ? [1, 0.95, 0.35] : [0.85, 0.4, 0];
      break;
    case "slow": {
      if (Math.abs(v) > 0.78 && Math.abs(v) < 0.95 && Math.abs(u) < 0.62) return [0.75, 0.55, 0.3];
      const half = Math.abs(v);
      if (half <= 0.78 && Math.abs(u) < 0.08 + half * 0.6) {
        const w = 0.06 + half * 0.55;
        const sand = (v < -0.25 && Math.abs(u) < w) || (v > 0 && v < 0.35 && Math.abs(u) < w) || (Math.abs(u) < 0.04 && v < 0);
        if (sand) return [1, 0.8, 0.35];
        if (Math.abs(u) > half * 0.6 - 0.02) return WHITE;
        return [0.75, 0.9, 1];
      }
      break;
    }
  }
  return null;
}

/** Round badge with a picture for an item type; col is [r, g, b] in 0..1. */
export function itemIcon(type, col) {
  const n = ICON_SIZE;
  return paint(n, n, (x, y) => {
    const u = ((x + 0.5) / n) * 2 - 1;
    const v = 1 - ((y + 0.5) / n) * 2;
    const r = len(u, v);
    if (r > 0.98) return CLEAR;
    if (r > 0.86) return WHITE;
    if (r > 0.8) return darken(col, 0.5);
    const fg = symbol(type, u / 0.72, v / 0.72);
    if (fg) return fg;
    return mix(darken(col, 0.55), darken(col, 0.25), (v + 1) * 0.5);
  });
}

export function flagIcon(code) {
  const w = 72, h = 48;
  return paint(w, h, (x, y) => {
    const fx = (x + 0.5) / w, fy = (y + 0.5) / h;
    let c = WHITE;
    if (code === "th") {
      const band = fy * 6;
      if (band < 1 || band >= 5) c = [0.65, 0.1, 0.2];
      else if (band >= 2 && band < 4) c = [0.18, 0.18, 0.42];
    } else if (code === "de") {
      c = fy < 1 / 3 ? [0.05, 0.05, 0.05] : fy < 2 / 3 ? [0.87, 0, 0] : [1, 0.8, 0];
    } else if (code === "nl") {
      c = fy < 1 / 3 ? [0.68, 0.11, 0.16] : fy < 2 / 3 ? WHITE : [0.13, 0.27, 0.55];
    } else if (code === "en") {
      // simplified Union Jack
      c = [0, 0.14, 0.49];
      const px = fx * 2;
      const d1 = Math.abs(px - fy * 2) / Math.sqrt(5);
      const d2 = Math.abs(2 - px - fy * 2) / Math.sqrt(5);
      const dd = Math.min(d1, d2);
      if (dd < 0.1) c = WHITE;
      if (dd < 0.035) c = [0.78, 0.06, 0.18];
      const cx = Math.abs(fx - 0.5), cy = Math.abs(fy - 0.5);
      if (cx < 0.085 || cy < 0.17) c = WHITE;
      if (cx < 0.05 || cy < 0.1) c = [0.78, 0.06, 0.18];
    }
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) c = [0.1, 0.1, 0.1];
    return c;
  });
}

export function speakerIcon(on) {
  const n = 48;
  return paint(n, n, (x, y) => {
    const u = ((x + 0.5) / n) * 2 - 1;
    const v = ((y + 0.5) / n) * 2 - 1;
    let c = CLEAR;
    if (len(u, v) < 0.98) c = [0.1, 0.12, 0.15, 0.85];
    if ((u > -0.6 && u < -0.3 && Math.abs(v) < 0.2) || (u >= -0.3 && u < 0.05 && Math.abs(v) < 0.2 + (u + 0.3) * 1.3)) c = WHITE;
    if (on) {
      const r = len(u, v);
      if (u > 0.12 && (Math.abs(r - 0.38) < 0.06 || Math.abs(r - 0.62) < 0.06) && Math.abs(v) < u * 1.2) c = [0.5, 1, 0.7];
    } else {
      const a = Math.abs(u - 0.48 - v), b = Math.abs(u - 0.48 + v);
      if ((a < 0.08 || b < 0.08) && Math.abs(u - 0.48) < 0.28 && Math.abs(v) < 0.28) c = [1, 0.35, 0.35];
    }
    return c;
  });
}
