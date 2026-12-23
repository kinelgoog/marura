import type { Cell } from "./world";
import { hash } from "./util";

type Dir = "n" | "e" | "s" | "w";
type Corner = "ne" | "se" | "sw" | "nw";

export type FishMeter = {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  track: { x: number; y: number; w: number; h: number };
  knob: HTMLCanvasElement | null;
  knobAnchor: { x: number; y: number };
  pink: string;
  green: string;
};

export type TerrainKit = {
  ready: boolean;
  draw(
    ctx: CanvasRenderingContext2D,
    cells: Cell[][],
    cell: Cell,
    tx: number,
    ty: number,
    tick: number,
    dx: number,
    dy: number,
  ): boolean;
};

type Pack = {
  grass: HTMLCanvasElement[];
  sand: HTMLCanvasElement[];
  grassBase: HTMLCanvasElement[];
  dirtBase: HTMLCanvasElement;
  sandBase: HTMLCanvasElement[];
  lakeShallow: HTMLCanvasElement[];
  lakeMid: HTMLCanvasElement[];
  lakeDeep: HTMLCanvasElement[];
  seaShallow: HTMLCanvasElement[];
  seaMid: HTMLCanvasElement[];
  seaDeep: HTMLCanvasElement[];
  shore: Record<"grass" | "dirt" | "sand", HTMLCanvasElement[][]>;
  shoreCorner: Record<"grass" | "dirt" | "sand", Record<Corner, HTMLCanvasElement>>;
  wet: Record<"grass" | "dirt" | "sand", HTMLCanvasElement[][]>;
  bite: Record<"grass" | "dirt" | "sand", HTMLCanvasElement[]>;
  sandOnGrass: HTMLCanvasElement[];
  dirtOnGrass: HTMLCanvasElement[];
  sandOnDirt: HTMLCanvasElement[];
};

const DIRS: Dir[] = ["e", "s", "w", "n"];

export function createTerrain(): TerrainKit {
  return { ready: false, draw: () => false };
}

export function buildTerrain(kit: TerrainKit, shore: HTMLImageElement, sandImg: HTMLImageElement) {
  const grass = slice(shore, 6, 4);
  const sand = slice(sandImg, 7, 4);
  const g = (c: number, r: number) => grass[r * 6 + c]!;
  const s = (c: number, r: number) => sand[r * 7 + c]!;
  const pack: Pack = {
    grass,
    sand,
    grassBase: [g(0, 0), g(0, 2), g(1, 2), g(0, 3), g(1, 3)],
    dirtBase: g(1, 0),
    sandBase: [s(0, 0), s(1, 0)],
    lakeShallow: [g(5, 0), g(2, 1), g(3, 1)],
    lakeMid: [g(4, 1), g(5, 1), g(4, 3)],
    lakeDeep: [g(5, 1), s(0, 2), s(1, 2), s(5, 0)],
    seaShallow: [g(3, 1), g(4, 1), s(4, 1)],
    seaMid: [s(5, 0), g(4, 1), g(5, 1)],
    seaDeep: [s(0, 2), s(1, 2), s(2, 2), s(3, 2), s(4, 2), s(5, 2), s(6, 2)],
    shore: {
      grass: landWestRots([g(3, 2)]),
      dirt: landWestRots([g(3, 0)]),
      sand: landWestRots([s(3, 0)]),
    },
    shoreCorner: {
      grass: cornerRots(g(0, 1)),
      dirt: cornerRots(g(1, 1)),
      sand: cornerRots(s(0, 1)),
    },
    wet: {
      grass: dirs(wetOverlay, [g(3, 2)]),
      dirt: dirs(wetOverlay, [g(3, 0)]),
      sand: dirs(wetOverlay, [s(3, 0)]),
    },
    bite: {
      grass: cornerWet(g(0, 1)),
      dirt: cornerWet(g(1, 1)),
      sand: cornerWet(s(0, 1)),
    },
    sandOnGrass: fringeDirs(g(2, 0), isPale, "e"),
    dirtOnGrass: fringeDirs(g(2, 3), isDirt, "s"),
    sandOnDirt: fringeDirs(s(0, 0), isPale, "e"),
  };
  kit.draw = (ctx, cells, cell, tx, ty, tick, dx, dy) => paint(ctx, pack, cells, cell, tx, ty, tick, dx, dy);
  kit.ready = true;
}

export function woodOverlay(src: HTMLCanvasElement): HTMLCanvasElement {
  return maskCopy(src, (_x, _y, r, g, b, a) => a > 200 && r > b + 18 && r > 80);
}

export function prepareFishMeter(img: HTMLImageElement): FishMeter | null {
  const full = document.createElement("canvas");
  full.width = img.naturalWidth || img.width;
  full.height = img.naturalHeight || img.height;
  const fg = full.getContext("2d");
  if (!fg || !full.width || !full.height) return null;
  fg.drawImage(img, 0, 0);
  const data = fg.getImageData(0, 0, full.width, full.height).data;
  const w = full.width;
  const h = full.height;
  const rows = new Uint32Array(h);
  const pinkAt = (x: number, y: number) => {
    const o = (y * w + x) * 4;
    const r = data[o] ?? 0;
    const g = data[o + 1] ?? 0;
    const b = data[o + 2] ?? 0;
    const a = data[o + 3] ?? 0;
    return a > 160 && r > 155 && b > 105 && r > g + 30 && g < 175 && r - b < 120 && b + 8 > g;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) if (pinkAt(x, y)) rows[y]!++;
  }
  let best = 0;
  for (let y = 1; y < h; y++) if (rows[y]! > rows[best]!) best = y;
  if (rows[best]! < 40) return null;
  let y0 = best;
  let y1 = best;
  const gate = rows[best]! * 0.35;
  while (y0 > 0 && rows[y0 - 1]! > gate) y0--;
  while (y1 < h - 1 && rows[y1 + 1]! > gate) y1++;
  let x0 = w;
  let x1 = 0;
  let pr = 0;
  let pg = 0;
  let pb = 0;
  let pn = 0;
  let gr = 0;
  let gg = 0;
  let gb = 0;
  let gn = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const r = data[o] ?? 0;
      const g = data[o + 1] ?? 0;
      const b = data[o + 2] ?? 0;
      if (pinkAt(x, y)) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        pr += r;
        pg += g;
        pb += b;
        pn++;
      } else if ((data[o + 3] ?? 0) > 160 && g > r + 10 && g > 115 && r < 210) {
        gr += r;
        gg += g;
        gb += b;
        gn++;
      }
    }
  }
  if (x1 <= x0) return null;
  const pale = (x: number, y: number) => {
    const o = (y * w + x) * 4;
    const r = data[o] ?? 0;
    const g = data[o + 1] ?? 0;
    const b = data[o + 2] ?? 0;
    const a = data[o + 3] ?? 0;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    return a > 170 && mx > 198 && mx - mn < 48;
  };
  const stick: number[] = [];
  for (let x = 0; x < w; x++) {
    let above = 0;
    let below = 0;
    let inside = 0;
    for (let y = y0 - 1; y >= Math.max(0, y0 - 50); y--) if (pale(x, y)) above++;
    for (let y = y1 + 1; y <= Math.min(h - 1, y1 + 50); y++) if (pale(x, y)) below++;
    for (let y = y0; y <= y1; y++) if (pale(x, y)) inside++;
    if (above > 6 && below > 6 && inside > (y1 - y0) * 0.35) stick.push(x);
  }
  let knob: HTMLCanvasElement | null = null;
  let knobSrc = { x: 0, y: 0, w: 0, h: 0, ax: 0, ay: 0 };
  if (stick.length) {
    const sx0 = stick[0]!;
    const sx1 = stick[stick.length - 1]!;
    const mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = sx0; x <= sx1; x++) if (pale(x, y)) mask[y * w + x] = 1;
    for (let y = 1; y < h - 1; y++) {
      for (let x = sx0 - 1; x <= sx1 + 1; x++) {
        if (x < 0 || x >= w || mask[y * w + x]) continue;
        let near = false;
        for (let oy = -1; oy <= 1 && !near; oy++) for (let ox = -1; ox <= 1; ox++) {
          const nx = x + ox;
          const ny = y + oy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && mask[ny * w + nx]) near = true;
        }
        if (!near) continue;
        const o = (y * w + x) * 4;
        const r = data[o] ?? 0;
        const g = data[o + 1] ?? 0;
        const b = data[o + 2] ?? 0;
        const a = data[o + 3] ?? 0;
        if (a < 80 || pinkAt(x, y)) continue;
        if (r > g + 18 && r > b + 18) continue;
        mask[y * w + x] = 1;
      }
    }
    let kx0 = w;
    let ky0 = h;
    let kx1 = 0;
    let ky1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) {
      if (x < kx0) kx0 = x;
      if (y < ky0) ky0 = y;
      if (x > kx1) kx1 = x;
      if (y > ky1) ky1 = y;
    }
    if (kx1 > kx0 && ky1 > ky0) {
      const kw = kx1 - kx0 + 1;
      const kh = ky1 - ky0 + 1;
      const piece = document.createElement("canvas");
      piece.width = kw;
      piece.height = kh;
      const pg2 = piece.getContext("2d");
      if (pg2) {
        const cut = pg2.createImageData(kw, kh);
        for (let y = 0; y < kh; y++) for (let x = 0; x < kw; x++) {
          if (!mask[(y + ky0) * w + (x + kx0)]) continue;
          const s = ((y + ky0) * w + (x + kx0)) * 4;
          const d = (y * kw + x) * 4;
          cut.data[d] = data[s]!;
          cut.data[d + 1] = data[s + 1]!;
          cut.data[d + 2] = data[s + 2]!;
          cut.data[d + 3] = data[s + 3]!;
        }
        pg2.putImageData(cut, 0, 0);
        knob = piece;
        knobSrc = { x: kx0, y: ky0, w: kw, h: kh, ax: (sx0 + sx1) / 2 - kx0, ay: (y0 + y1) / 2 - ky0 };
      }
      const wood = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return false;
        const o = (y * w + x) * 4;
        const r = data[o] ?? 0;
        const g = data[o + 1] ?? 0;
        const b = data[o + 2] ?? 0;
        const a = data[o + 3] ?? 0;
        return a > 140 && r > 115 && g > 70 && b < 170 && r > b + 22;
      };
      for (let x = sx0 - 28; x <= sx1 + 28; x++) {
        if (x < 0 || x >= w) continue;
        let above = 0;
        let below = 0;
        for (let y = y0 - 22; y <= y0 - 3; y++) if (wood(x, y)) above++;
        for (let y = y1 + 3; y <= y1 + 22; y++) if (wood(x, y)) below++;
        if (above <= 6 || below <= 6) continue;
        for (let y = Math.max(0, y0 - 48); y <= Math.min(h - 1, y1 + 48); y++) {
          if (wood(x, y) || pale(x, y)) mask[y * w + x] = 1;
        }
      }
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!mask[y * w + x]) continue;
          let src = -1;
          for (let k = x - 1; k >= 0; k--) if (!mask[y * w + k] && (data[(y * w + k) * 4 + 3] ?? 0) > 20) { src = k; break; }
          if (src < 0) for (let k = x + 1; k < w; k++) if (!mask[y * w + k] && (data[(y * w + k) * 4 + 3] ?? 0) > 20) { src = k; break; }
          const o = (y * w + x) * 4;
          if (src < 0) { data[o + 3] = 0; continue; }
          const s = (y * w + src) * 4;
          data[o] = data[s]!;
          data[o + 1] = data[s + 1]!;
          data[o + 2] = data[s + 2]!;
          data[o + 3] = data[s + 3]!;
        }
      }
      fg.putImageData(new ImageData(data, w, h), 0, 0);
    }
  }
  let cx0 = w;
  let cy0 = h;
  let cx1 = 0;
  let cy1 = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((data[(y * w + x) * 4 + 3] ?? 0) < 12) continue;
      if (x < cx0) cx0 = x;
      if (y < cy0) cy0 = y;
      if (x > cx1) cx1 = x;
      if (y > cy1) cy1 = y;
    }
  }
  const cropW = Math.max(1, cx1 - cx0 + 1);
  const cropH = Math.max(1, cy1 - cy0 + 1);
  const dw = 168;
  const dh = Math.max(1, Math.round(cropH * (dw / cropW)));
  const canvas = document.createElement("canvas");
  canvas.width = dw;
  canvas.height = dh;
  const cg = canvas.getContext("2d");
  if (!cg) return null;
  cg.imageSmoothingEnabled = true;
  cg.imageSmoothingQuality = "high";
  cg.drawImage(full, cx0, cy0, cropW, cropH, 0, 0, dw, dh);
  const scx = dw / cropW;
  const scy = dh / cropH;
  let scaledKnob: HTMLCanvasElement | null = null;
  let anchor = { x: 0, y: 0 };
  if (knob && knobSrc.w > 0) {
    const sw = Math.max(1, Math.round(knobSrc.w * scx));
    const sh = Math.max(1, Math.round(knobSrc.h * scy));
    const sc = document.createElement("canvas");
    sc.width = sw;
    sc.height = sh;
    const sg = sc.getContext("2d");
    if (sg) {
      sg.imageSmoothingEnabled = true;
      sg.drawImage(knob, 0, 0, sw, sh);
      scaledKnob = sc;
      anchor = { x: knobSrc.ax * scx, y: knobSrc.ay * scy };
    }
  }
  return {
    canvas,
    w: dw,
    h: dh,
    track: {
      x: (x0 - cx0) * scx,
      y: (y0 - cy0) * scy,
      w: (x1 - x0 + 1) * scx,
      h: (y1 - y0 + 1) * scy,
    },
    knob: scaledKnob,
    knobAnchor: anchor,
    pink: pn ? rgb(pr / pn, pg / pn, pb / pn) : "#c97b8e",
    green: gn ? rgb(gr / gn, gg / gn, gb / gn) : "#8fbf7a",
  };
}

function paint(
  ctx: CanvasRenderingContext2D,
  pack: Pack,
  cells: Cell[][],
  cell: Cell,
  tx: number,
  ty: number,
  tick: number,
  dx: number,
  dy: number,
): boolean {
  if (cell.g === "cave") return false;
  const n = around(cells, tx, ty);
  if (cell.g === "puddle") {
    const dirt = n.filter((m) => m === "dirt").length > n.filter((m) => m === "grass").length;
    ctx.drawImage(dirt ? pack.dirtBase : pick(pack.grassBase, tx, ty, 0), dx, dy);
    const water = pick(pack.lakeShallow, tx, ty, 0);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(dx + 8, dy + 9, 6.2, 4.2, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(water, dx, dy);
    ctx.restore();
    ctx.fillStyle = "#f4fbff";
    ctx.fillRect(dx + 6, dy + 7, 1, 1);
    return true;
  }
  if (cell.g === "bridge") {
    let sea = false;
    let wet = false;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (!ox && !oy) continue;
      const other = cells[ty + oy]?.[tx + ox];
      if (!other || other.g !== "water") continue;
      wet = true;
      if (other.v >= 16) sea = true;
    }
    const under = wet ? pick(sea ? pack.seaMid : pack.lakeMid, tx, ty, 0) : pick(pack.sandBase, tx, ty, 0);
    ctx.drawImage(under, dx, dy);
    return true;
  }
  if (cell.g === "water") {
    const sea = cell.v >= 16;
    const lands = (["n", "e", "s", "w"] as Dir[]).filter((dir, i) => n[i] !== "water");
    if (lands.length === 1) {
      const dir = lands[0]!;
      const kind = shoreKind(sideMat(n, dir));
      const choices = pack.shore[kind][landIndex(dir)]!;
      ctx.drawImage(choices[hash(tx, ty) % choices.length]!, dx, dy);
    } else if (lands.length === 2 && adjacent(lands[0]!, lands[1]!)) {
      const corner = pairCorner(lands[0]!, lands[1]!);
      const mats = lands.map((d) => sideMat(n, d));
      const kind = shoreKind(mats.includes("sand") ? "sand" : mats.includes("dirt") ? "dirt" : "grass");
      ctx.drawImage(pack.shoreCorner[kind][corner], dx, dy);
    } else {
      const band = waterBand(cells, tx, ty);
      const set = sea
        ? band === 0
          ? pack.seaShallow
          : band === 1
            ? pack.seaMid
            : pack.seaDeep
        : band === 0
          ? pack.lakeShallow
          : band === 1
            ? pack.lakeMid
            : pack.lakeDeep;
      ctx.drawImage(pick(set, tx, ty, band === 2 ? tick : 0), dx, dy);
      if (lands.length > 2) {
        for (const dir of lands) {
          const kind = shoreKind(sideMat(n, dir));
          const choices = pack.wet[kind][dirIndex(dir)]!;
          ctx.drawImage(choices[hash(tx, ty) % choices.length]!, dx, dy);
        }
      }
      const diag = [n[4]!, n[5]!, n[6]!, n[7]!];
      const bites: [Corner, number][] = [
        ["ne", 0],
        ["se", 1],
        ["sw", 2],
        ["nw", 3],
      ];
      for (const [corner, i] of bites) {
        if (diag[i] === "water") continue;
        const cardinals = corner === "ne" ? [n[0], n[1]] : corner === "se" ? [n[2], n[1]] : corner === "sw" ? [n[2], n[3]] : [n[0], n[3]];
        if (cardinals.some((m) => m !== "water")) continue;
        const kind = shoreKind(diag[i]!);
        ctx.drawImage(pack.bite[kind][cornerIndex(corner)]!, dx, dy);
      }
      if (lands.length === 0) softenBands(ctx, pack, cells, cell, tx, ty, tick, dx, dy, sea, waterBand(cells, tx, ty));
    }
    return true;
  }
  const self = groundMat(cell);
  const base = self === "sand" ? pick(pack.sandBase, tx, ty, 0) : self === "dirt" ? pack.dirtBase : pick(pack.grassBase, tx, ty, 0);
  ctx.drawImage(base, dx, dy);
  const sides: [Dir, string][] = [
    ["n", n[0]!],
    ["e", n[1]!],
    ["s", n[2]!],
    ["w", n[3]!],
  ];
  for (const [dir, mat] of sides) {
    if (self === "grass" && mat === "sand") ctx.drawImage(pack.sandOnGrass[dirIndex(dir)]!, dx, dy);
    else if (self === "grass" && mat === "dirt") ctx.drawImage(pack.dirtOnGrass[dirIndex(dir)]!, dx, dy);
    else if (self === "dirt" && mat === "sand") ctx.drawImage(pack.sandOnDirt[dirIndex(dir)]!, dx, dy);
  }
  const corners: [Corner, number, boolean, boolean][] = [
    ["ne", 0, n[0] === "water", n[1] === "water"],
    ["se", 1, n[2] === "water", n[1] === "water"],
    ["sw", 2, n[2] === "water", n[3] === "water"],
    ["nw", 3, n[0] === "water", n[3] === "water"],
  ];
  const diag = [n[4]!, n[5]!, n[6]!, n[7]!];
  for (const [corner, di, a, b] of corners) {
    if (a || b || diag[di] !== "water") continue;
    const kind = self === "sand" ? "sand" : self === "dirt" ? "dirt" : "grass";
    ctx.drawImage(pack.bite[kind][cornerIndex(corner)]!, dx, dy);
  }
  return true;
}

function softenBands(
  ctx: CanvasRenderingContext2D,
  pack: Pack,
  cells: Cell[][],
  cell: Cell,
  tx: number,
  ty: number,
  tick: number,
  dx: number,
  dy: number,
  sea: boolean,
  band: number,
) {
  const near: [number, number, Dir][] = [
    [0, -1, "n"],
    [1, 0, "e"],
    [0, 1, "s"],
    [-1, 0, "w"],
  ];
  for (const [ox, oy, dir] of near) {
    const other = cells[ty + oy]?.[tx + ox];
    if (!other || (other.g !== "water" && other.g !== "bridge")) continue;
    const ob = waterBand(cells, tx + ox, ty + oy);
    if (ob === band) continue;
    const osea = other.v >= 16;
    const set = osea
      ? ob === 0
        ? pack.seaShallow
        : ob === 1
          ? pack.seaMid
          : pack.seaDeep
      : ob === 0
        ? pack.lakeShallow
        : ob === 1
          ? pack.lakeMid
          : pack.lakeDeep;
    const tile = pick(set, tx + ox, ty + oy, ob === 2 ? tick : 0);
    blitEdge(ctx, tile, dir, dx, dy);
  }
  void cell;
  void sea;
}

function blitEdge(ctx: CanvasRenderingContext2D, tile: HTMLCanvasElement, dir: Dir, dx: number, dy: number, span = 3) {
  if (dir === "n") ctx.drawImage(tile, 0, 0, 16, span, dx, dy, 16, span);
  else if (dir === "s") ctx.drawImage(tile, 0, 16 - span, 16, span, dx, dy + 16 - span, 16, span);
  else if (dir === "w") ctx.drawImage(tile, 0, 0, span, 16, dx, dy, span, 16);
  else ctx.drawImage(tile, 16 - span, 0, span, 16, dx + 16 - span, dy, span, 16);
}

function waterBand(cells: Cell[][], x: number, y: number) {
  if (touchesLand(cells, x, y)) return 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const c = cells[y + dy]?.[x + dx];
      if (c && (c.g === "water" || c.g === "bridge") && touchesLand(cells, x + dx, y + dy)) return 1;
    }
  }
  return 2;
}

function touchesLand(cells: Cell[][], x: number, y: number) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const c = cells[y + dy]?.[x + dx];
      if (!c) continue;
      if (c.g !== "water" && c.g !== "bridge") return true;
    }
  }
  return false;
}

function around(cells: Cell[][], x: number, y: number) {
  const selfWater = cells[y]?.[x]?.g === "water";
  const m = (dx: number, dy: number) => {
    const c = cells[y + dy]?.[x + dx];
    if (!c) return "grass";
    if (c.g === "water") return "water";
    if (c.g === "bridge") return selfWater ? "water" : "sand";
    if (c.g === "sand") return "sand";
    if (c.g === "path") return "dirt";
    return "grass";
  };
  return [m(0, -1), m(1, 0), m(0, 1), m(-1, 0), m(1, -1), m(1, 1), m(-1, 1), m(-1, -1)];
}

function groundMat(cell: Cell) {
  if (cell.g === "sand") return "sand";
  if (cell.g === "path") return "dirt";
  return "grass";
}

function sideMat(n: string[], dir: Dir) {
  return n[["n", "e", "s", "w"].indexOf(dir)] ?? "grass";
}

function shoreKind(mat: string): "grass" | "dirt" | "sand" {
  if (mat === "sand") return "sand";
  if (mat === "dirt") return "dirt";
  return "grass";
}

function landIndex(dir: Dir) {
  return ["w", "n", "e", "s"].indexOf(dir);
}

function adjacent(a: Dir, b: Dir) {
  const pair = a + b;
  return pair === "ne" || pair === "en" || pair === "es" || pair === "se" || pair === "sw" || pair === "ws" || pair === "wn" || pair === "nw";
}

function pairCorner(a: Dir, b: Dir): Corner {
  const has = (d: Dir) => a === d || b === d;
  if (has("n") && has("e")) return "ne";
  if (has("s") && has("e")) return "se";
  if (has("s") && has("w")) return "sw";
  return "nw";
}

function landWestRots(tiles: HTMLCanvasElement[]) {
  const out: HTMLCanvasElement[][] = [[], [], [], []];
  for (const tile of tiles) {
    for (let i = 0; i < 4; i++) out[i]!.push(rotate(tile, i));
  }
  return out;
}

function cornerRots(tile: HTMLCanvasElement): Record<Corner, HTMLCanvasElement> {
  return {
    nw: rotate(tile, 0),
    ne: rotate(tile, 1),
    se: rotate(tile, 2),
    sw: rotate(tile, 3),
  };
}

function pick(list: HTMLCanvasElement[], tx: number, ty: number, tick: number) {
  return list[(hash(tx, ty) + tick) % list.length]!;
}

function dirIndex(dir: Dir) {
  return DIRS.indexOf(dir);
}

function cornerIndex(corner: Corner) {
  return ["ne", "se", "sw", "nw"].indexOf(corner);
}

function healSeams(canvas: HTMLCanvasElement) {
  const g = canvas.getContext("2d");
  if (!g) return;
  const img = g.getImageData(0, 0, 16, 16);
  const src = new Uint8ClampedArray(img.data);
  const d = img.data;
  const pale = (x: number, y: number) => {
    const i = (y * 16 + x) * 4;
    const r = src[i] ?? 0;
    const gc = src[i + 1] ?? 0;
    const b = src[i + 2] ?? 0;
    const a = src[i + 3] ?? 0;
    return a > 180 && r > 185 && gc > 185 && b > 175;
  };
  const lum = (x: number, y: number) => {
    const i = (y * 16 + x) * 4;
    return ((src[i] ?? 0) + (src[i + 1] ?? 0) + (src[i + 2] ?? 0)) / 3;
  };
  const donor = (x: number, y: number, dx: number, dy: number) => {
    let sx = x;
    let sy = y;
    for (let n = 0; n < 6; n++) {
      const nx = sx + dx;
      const ny = sy + dy;
      if (nx < 0 || ny < 0 || nx > 15 || ny > 15) break;
      sx = nx;
      sy = ny;
      if (!pale(sx, sy)) return [sx, sy] as const;
    }
    return [Math.max(0, Math.min(15, x + dx * 2)), Math.max(0, Math.min(15, y + dy * 2))] as const;
  };
  const paint = (x: number, y: number, sx: number, sy: number) => {
    const i = (y * 16 + x) * 4;
    const s = (sy * 16 + sx) * 4;
    d[i] = src[s]!;
    d[i + 1] = src[s + 1]!;
    d[i + 2] = src[s + 2]!;
    d[i + 3] = src[s + 3]!;
  };
  for (let y = 0; y < 16; y++) {
    if (pale(15, y) && lum(15, y) > lum(14, y) + 36) paint(15, y, ...donor(15, y, -1, 0));
    if (pale(0, y) && lum(0, y) > lum(1, y) + 36) paint(0, y, ...donor(0, y, 1, 0));
  }
  for (let x = 0; x < 16; x++) {
    if (pale(x, 15) && lum(x, 15) > lum(x, 14) + 36) paint(x, 15, ...donor(x, 15, 0, -1));
    if (pale(x, 0) && lum(x, 0) > lum(x, 1) + 36) paint(x, 0, ...donor(x, 0, 0, 1));
  }
  for (const [x, y, ix, iy] of [
    [0, 0, 1, 1],
    [15, 0, 14, 1],
    [0, 15, 1, 14],
    [15, 15, 14, 14],
  ] as const) {
    if (pale(x, y)) paint(x, y, ix, iy);
  }
  g.putImageData(img, 0, 0);
}

function slice(img: HTMLImageElement, cols: number, rows: number) {
  const out: HTMLCanvasElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const canvas = document.createElement("canvas");
      canvas.width = 16;
      canvas.height = 16;
      const g = canvas.getContext("2d");
      if (!g) continue;
      g.imageSmoothingEnabled = false;
      g.drawImage(img, c * 16, r * 16, 16, 16, 0, 0, 16, 16);
      healSeams(canvas);
      out.push(canvas);
    }
  }
  return out;
}

function rotate(src: HTMLCanvasElement, turns: number) {
  const t = ((turns % 4) + 4) % 4;
  if (t === 0) return src;
  const sg = src.getContext("2d");
  if (!sg) return src;
  const data = sg.getImageData(0, 0, 16, 16);
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const dg = canvas.getContext("2d");
  if (!dg) return src;
  const dest = dg.createImageData(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      let nx = x;
      let ny = y;
      if (t === 1) {
        nx = 15 - y;
        ny = x;
      } else if (t === 2) {
        nx = 15 - x;
        ny = 15 - y;
      } else {
        nx = y;
        ny = 15 - x;
      }
      const si = (y * 16 + x) * 4;
      const di = (ny * 16 + nx) * 4;
      dest.data[di] = data.data[si]!;
      dest.data[di + 1] = data.data[si + 1]!;
      dest.data[di + 2] = data.data[si + 2]!;
      dest.data[di + 3] = data.data[si + 3]!;
    }
  }
  dg.putImageData(dest, 0, 0);
  return canvas;
}

function maskCopy(src: HTMLCanvasElement, keep: (x: number, y: number, r: number, g: number, b: number, a: number) => boolean) {
  const sg = src.getContext("2d");
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const dg = canvas.getContext("2d");
  if (!sg || !dg) return canvas;
  const data = sg.getImageData(0, 0, 16, 16);
  const dest = dg.createImageData(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const o = (y * 16 + x) * 4;
      const r = data.data[o]!;
      const g = data.data[o + 1]!;
      const b = data.data[o + 2]!;
      const a = data.data[o + 3]!;
      if (!keep(x, y, r, g, b, a)) continue;
      dest.data[o] = r;
      dest.data[o + 1] = g;
      dest.data[o + 2] = b;
      dest.data[o + 3] = a;
    }
  }
  dg.putImageData(dest, 0, 0);
  return canvas;
}

function isWet(r: number, g: number, b: number, a: number) {
  if (a < 20) return false;
  if (r > 205 && g > 205 && b > 200) return true;
  return b > 100 && b > r + 8 && b + 8 >= g;
}

function isPale(r: number, g: number, b: number, a: number) {
  if (a < 20 || isWet(r, g, b, a) || isGreen(r, g, b)) return false;
  return r > 168 && g > 145 && b > 105 && b < 210 && Math.abs(r - g) < 58;
}

function isDirt(r: number, g: number, b: number, a: number) {
  if (a < 20 || isWet(r, g, b, a) || isGreen(r, g, b)) return false;
  return r > 105 && r < 188 && r + 4 >= g && g + 8 >= b && b < 150;
}

function isGreen(r: number, g: number, b: number) {
  return g > 85 && g > r + 6 && g > b + 6;
}

function floodOverlay(
  tile: HTMLCanvasElement,
  seed: (x: number, y: number) => boolean,
  allow: (r: number, g: number, b: number, a: number) => boolean,
  near: (x: number, y: number) => boolean,
) {
  const sg = tile.getContext("2d");
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const dg = canvas.getContext("2d");
  if (!sg || !dg) return canvas;
  const data = sg.getImageData(0, 0, 16, 16);
  const keep = new Uint8Array(256);
  const q: number[] = [];
  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x > 15 || y > 15 || !near(x, y)) return;
    const i = y * 16 + x;
    if (keep[i]) return;
    const o = i * 4;
    if (!allow(data.data[o]!, data.data[o + 1]!, data.data[o + 2]!, data.data[o + 3]!)) return;
    keep[i] = 1;
    q.push(i);
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (seed(x, y)) push(x, y);
  while (q.length) {
    const i = q.pop()!;
    const x = i % 16;
    const y = (i / 16) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  const dest = dg.createImageData(16, 16);
  for (let i = 0; i < 256; i++) {
    if (!keep[i]) continue;
    const o = i * 4;
    dest.data[o] = data.data[o]!;
    dest.data[o + 1] = data.data[o + 1]!;
    dest.data[o + 2] = data.data[o + 2]!;
    dest.data[o + 3] = 255;
  }
  dg.putImageData(dest, 0, 0);
  return canvas;
}

/** Source tiles have water on the east. Returns overlays for e,s,w,n. */
function wetOverlay(tile: HTMLCanvasElement) {
  return DIRS.map((dir, i) => {
    const turned = rotate(tile, i);
    return floodOverlay(
      turned,
      (x, y) => (dir === "e" ? x === 15 : dir === "s" ? y === 15 : dir === "w" ? x === 0 : y === 0),
      isWet,
      (x, y) => (dir === "e" ? 15 - x : dir === "s" ? 15 - y : dir === "w" ? x : y) <= 9,
    );
  });
}

function dirs(make: (tile: HTMLCanvasElement) => HTMLCanvasElement[], tiles: HTMLCanvasElement[]) {
  const byDir: HTMLCanvasElement[][] = [[], [], [], []];
  for (const tile of tiles) {
    const made = make(tile);
    for (let i = 0; i < 4; i++) byDir[i]!.push(made[i]!);
  }
  return byDir;
}

/** Source corner has water on the south-east. Returns ne, se, sw, nw. */
function cornerWet(tile: HTMLCanvasElement) {
  const order: Corner[] = ["se", "sw", "nw", "ne"];
  const made = order.map((corner, i) => {
    const turned = rotate(tile, i);
    const ox = corner === "se" || corner === "ne" ? 15 : 0;
    const oy = corner === "se" || corner === "sw" ? 15 : 0;
    void ox;
    void oy;
    const face: Corner = (["se", "sw", "nw", "ne"] as Corner[])[i]!;
    return floodOverlay(
      turned,
      (x, y) => (face === "se" ? x > 12 && y > 12 : face === "sw" ? x < 3 && y > 12 : face === "nw" ? x < 3 && y < 3 : x > 12 && y < 3),
      isWet,
      (x, y) => {
        const cx = face === "se" || face === "ne" ? 15 : 0;
        const cy = face === "se" || face === "sw" ? 15 : 0;
        return Math.max(Math.abs(x - cx), Math.abs(y - cy)) <= 8;
      },
    );
  });
  const out: HTMLCanvasElement[] = [];
  out[cornerIndex("se")] = made[0]!;
  out[cornerIndex("sw")] = made[1]!;
  out[cornerIndex("nw")] = made[2]!;
  out[cornerIndex("ne")] = made[3]!;
  return out;
}

function fringeDirs(tile: HTMLCanvasElement, allow: (r: number, g: number, b: number, a: number) => boolean, sourceDir: Dir) {
  const srcTurn = DIRS.indexOf(sourceDir);
  return DIRS.map((dir) => {
    const turns = (DIRS.indexOf(dir) - srcTurn + 4) % 4;
    const turned = rotate(tile, turns);
    return floodOverlay(
      turned,
      (x, y) => (dir === "e" ? x === 15 : dir === "s" ? y === 15 : dir === "w" ? x === 0 : y === 0),
      allow,
      (x, y) => (dir === "e" ? 15 - x : dir === "s" ? 15 - y : dir === "w" ? x : y) <= 6,
    );
  });
}

function rgb(r: number, g: number, b: number) {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}
