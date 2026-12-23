import { hash } from "./util";

export class Pix {
  readonly w: number;
  readonly h: number;
  readonly px: Uint8ClampedArray;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.px = new Uint8ClampedArray(w * h * 4);
  }

  set(x: number, y: number, rgb: number, a = 255): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h || a <= 0) return;
    const i = (iy * this.w + ix) * 4;
    this.px[i] = (rgb >> 16) & 255;
    this.px[i + 1] = (rgb >> 8) & 255;
    this.px[i + 2] = rgb & 255;
    this.px[i + 3] = a;
  }

  filled(x: number, y: number, buf = this.px): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    return buf[(y * this.w + x) * 4 + 3]! > 0;
  }

  disc(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rgb: number | ((x: number, y: number, nx: number, ny: number) => number),
  ): void {
    const x0 = Math.floor(cx - rx - 1);
    const x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.floor(cy - ry - 1);
    const y1 = Math.ceil(cy + ry + 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) {
          const c = typeof rgb === "number" ? rgb : rgb(x, y, nx, ny);
          this.set(x, y, c);
        }
      }
    }
  }

  outline(rgb: number): void {
    const copy = this.px.slice();
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!this.filled(x, y, copy)) continue;
        const edge =
          !this.filled(x + 1, y, copy) ||
          !this.filled(x - 1, y, copy) ||
          !this.filled(x, y + 1, copy) ||
          !this.filled(x, y - 1, copy);
        if (edge) this.set(x, y, rgb);
      }
    }
  }

  toCanvas(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = this.w;
    c.height = this.h;
    const g = c.getContext("2d");
    if (!g) return c;
    g.putImageData(new ImageData(this.px.slice(), this.w, this.h), 0, 0);
    return c;
  }
}

export type Sprite = { c: HTMLCanvasElement; ax: number; ay: number };

function snow(nx: number, ny: number, x: number, y: number): number {
  let t = (nx * -0.7 + ny * -0.72 + 1) / 2;
  if (((x + y) & 1) === 0) t += 0.05;
  if (t > 0.84) return 0xffffff;
  if (t > 0.64) return 0xf4f8ff;
  if (t > 0.44) return 0xd7e6f4;
  if (t > 0.26) return 0xb7cce2;
  return 0x8eacc6;
}

function leafTone(nx: number, ny: number, x: number, y: number, pal: number[]): number {
  let t = (nx * -0.55 + ny * -0.85 + 1) / 2;
  const n = hash(x * 3 + 1, y * 5 + 2);
  if (n % 9 === 0) return pal[4] ?? pal[0]!;
  if (n % 13 === 0) t -= 0.2;
  if ((x + y) & 1) t -= 0.04;
  if (t > 0.72) return pal[0]!;
  if (t > 0.48) return pal[1]!;
  if (t > 0.28) return pal[2]!;
  return pal[3]!;
}

function stick(pix: Pix, x0: number, y0: number, x1: number, y1: number): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    pix.set(x, y, 0x8b5a32);
    pix.set(x, y + 1, 0x6a4424);
  }
  pix.disc(x1, y1, 1.7, 1.5, (x, y, nx, ny) => (nx + ny < 0 ? 0xe07a8a : 0xc4475c));
}

export type Sheet = {
  sahar: Record<"down" | "up" | "right", [Sprite, Sprite]>;
  saharHappy: Sprite;
  marura: Sprite[];
  maruraGirl: Sprite[];
  maruraWalk: Record<"down" | "up" | "right", [Sprite, Sprite]>;
  saharok?: Record<"down" | "up" | "right", [Sprite, Sprite]>;
  heart: Sprite;
  gold: Sprite;
  crystal: Sprite;
  tree: Sprite[];
  bush: Sprite;
  rock: Sprite;
  stump: Sprite;
  gift: Sprite;
  lantern: Sprite;
  sign: Sprite;
  log: Sprite;
  gate: Sprite;
  gateOpen: Sprite;
  flower: Sprite;
  seed: Sprite;
  grow: Sprite[];
  wood: Sprite;
  branch: Sprite;
  axe: Sprite;
  mushroom: Sprite;
  gemHeart: Sprite;
  elixir: Sprite;
  potato: Sprite;
  soup: Sprite;
  house: Sprite;
  bed: Sprite;
  hatch: Sprite;
  wall: Sprite;
  amethyst: Sprite;
  sapphire: Sprite;
  sakura: Sprite;
  cat: Record<"down" | "up" | "right" | "left", [Sprite, Sprite]>;
  bungino: Record<"down" | "up" | "right" | "left", [Sprite, Sprite]>;
  ground: {
    grass: HTMLCanvasElement[];
    meadow: HTMLCanvasElement[];
    tall: HTMLCanvasElement[];
    path: HTMLCanvasElement[];
    water: HTMLCanvasElement[];
    puddle: HTMLCanvasElement[];
    bridge: HTMLCanvasElement[];
    cave: HTMLCanvasElement[];
  };
};

function bakeSnowman(dir: "down" | "up" | "right", frame: number, happy: boolean): Sprite {
  const pix = new Pix(26, 32);
  const bob = frame === 1 ? 1 : 0;
  const side = dir === "right";
  const cx = side ? 15 : 13;
  pix.disc(cx, 24 + bob, side ? 6.4 : 7.1, 5.8, (x, y, nx, ny) => snow(nx, ny, x, y));
  pix.disc(cx, 16 + bob, side ? 5.2 : 5.7, 4.8, (x, y, nx, ny) => snow(nx, ny, x, y));
  pix.disc(cx + (side ? 1 : 0), 9 + bob, side ? 4.1 : 4.5, 4.0, (x, y, nx, ny) => snow(nx, ny, x, y));

  const hx = cx + (side ? 1 : 0);
  const hy = 3 + bob;
  pix.disc(hx, hy + 5, side ? 4.6 : 6.2, 1.6, 0x1b2236);
  for (let y = hy; y <= hy + 4; y++) {
    const half = y <= hy ? 2 : 3;
    for (let x = hx - half; x <= hx + half; x++) pix.set(x, y, y < hy + 2 ? 0x3c4668 : 0x2a3350);
  }
  pix.disc(hx, hy, 2.4, 1.2, 0x4a5680);
  for (let x = hx - 3; x <= hx + 3; x++) pix.set(x, hy + 4, 0xe07a3d);

  const sy = 13 + bob;
  const scarfL = side ? cx - 3 : cx - 6;
  const scarfR = side ? cx + 5 : cx + 6;
  for (let x = scarfL; x <= scarfR; x++) {
    pix.set(x, sy, 0xd4b0f0);
    pix.set(x, sy + 1, 0x8a4ec4);
    pix.set(x, sy + 2, 0x5a2d88);
  }
  const tail = dir === "up" ? cx - 1 : cx + (side ? 2 : 6);
  const swing = frame === 1 ? 1 : 0;
  for (let i = 0; i < 6; i++) {
    pix.set(tail + swing, sy + 2 + i, i % 2 ? 0x5a2d88 : 0x8a4ec4);
    pix.set(tail + 1 + swing, sy + 2 + i, 0xe4ccf8);
  }

  const ay = 17 + bob;
  if (dir === "up") {
    stick(pix, cx - 4, ay, cx - 9, ay - 2 + frame);
    stick(pix, cx + 4, ay, cx + 9, ay + frame);
  } else if (side) {
    stick(pix, cx - 1, ay, cx - 6, ay + 2 - frame);
    stick(pix, cx + 3, ay, cx + 9, ay + 3 + frame);
  } else {
    stick(pix, cx - 5, ay, cx - 10, ay + (frame === 0 ? -1 : 2));
    stick(pix, cx + 5, ay, cx + 10, ay + (frame === 0 ? 2 : -1));
  }

  pix.outline(0x241820);

  const faceY = 9 + bob;
  const faceX = cx + (side ? 2 : 0);
  if (dir !== "up") {
    if (happy) {
      pix.set(faceX - 2, faceY, 0x2a2428);
      pix.set(faceX - 1, faceY + 1, 0x2a2428);
      pix.set(faceX + 2, faceY, 0x2a2428);
      pix.set(faceX + 1, faceY + 1, 0x2a2428);
      pix.set(faceX, faceY + 3, 0xe56b8a);
      pix.set(faceX - 1, faceY + 2, 0xe56b8a);
      pix.set(faceX + 1, faceY + 2, 0xe56b8a);
    } else if (side) {
      pix.set(faceX, faceY, 0x2a2428);
      pix.set(faceX + 1, faceY, 0x2a2428);
      pix.set(faceX, faceY + 1, 0xffffff);
      pix.set(faceX + 2, faceY + 2, 0xf08a2c);
      pix.set(faceX + 3, faceY + 2, 0xf08a2c);
      pix.set(faceX + 4, faceY + 3, 0xc46216);
      pix.set(faceX, faceY + 3, 0xe56b8a);
    } else {
      pix.set(faceX - 2, faceY, 0x2a2428);
      pix.set(faceX + 2, faceY, 0x2a2428);
      pix.set(faceX - 2, faceY + 1, 0xffffff);
      pix.set(faceX + 2, faceY + 1, 0xffffff);
      pix.set(faceX, faceY + 2, 0xf08a2c);
      pix.set(faceX + 1, faceY + 3, 0xf08a2c);
      pix.set(faceX + 1, faceY + 4, 0xc46216);
      pix.set(faceX - 1, faceY + 4, 0xe56b8a);
      pix.set(faceX, faceY + 4, 0xe56b8a);
      pix.set(faceX + 1, faceY + 4, 0xf08a2c);
      pix.set(faceX - 1, faceY + 3, 0xe56b8a);
    }
    pix.set(faceX - (side ? 1 : 4), faceY + 2, 0xf3a4c2);
    pix.set(faceX + (side ? 0 : 4), faceY + 2, 0xf3a4c2);
  }
  const by = 18 + bob;
  pix.set(cx, by, 0x2a2428);
  pix.set(cx, by + 3, 0x2a2428);
  pix.set(hx + 2, hy + 1, 0xf07098);
  pix.set(hx + 3, hy + 1, 0xf07098);
  pix.set(hx + 2, hy + 2, 0xf07098);

  return { c: pix.toCanvas(), ax: 13, ay: 31 };
}

function bakeMarura(frame: number): Sprite {
  const pix = new Pix(28, 34);
  const sway = frame % 2 === 1 ? 1 : 0;
  for (let y = 20; y < 33; y++) {
    pix.set(14 + sway, y, y % 3 === 0 ? 0x2c5524 : 0x3e7a34);
    pix.set(15 + sway, y, 0x2a4e22);
  }
  pix.disc(9 + sway, 24, 4.2, 1.7, (x, y, nx, ny) => (ny < 0 ? 0x8fbe62 : 0x4e7a32));
  pix.disc(20 + sway, 25, 4.4, 1.8, (x, y, nx, ny) => (ny < 0 ? 0x7eae54 : 0x3e6a2c));
  const pal = [0xffe0ee, 0xf4b4d0, 0xe888b0, 0xc45a88, 0xfff6fb];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 3 + frame * 0.18;
    const px = 14 + Math.cos(a) * 5.1 + sway;
    const py = 13 + Math.sin(a) * 4.3;
    pix.disc(px, py, 4.3, 3.5, (x, y, nx, ny) => leafTone(nx, ny, x + i, y, pal));
  }
  pix.outline(0x3a2030);
  pix.disc(14 + sway, 13, 3.3, 3.0, (x, y, nx, ny) => (nx * -0.6 + ny * -0.7 > 0 ? 0xffe9a0 : 0xf0c04a));
  pix.set(13 + sway, 13, 0x3a2830);
  pix.set(16 + sway, 13, 0x3a2830);
  pix.set(12 + sway, 14, 0xf4a4c4);
  pix.set(17 + sway, 14, 0xf4a4c4);
  pix.set(14 + sway, 15, 0xc45a78);
  pix.set(15 + sway, 15, 0xc45a78);
  pix.set(14 + sway, 12, 0xfff6d0);
  return { c: pix.toCanvas(), ax: 14, ay: 33 };
}

function bakeMaruraGirl(frame: number): Sprite {
  const map: Record<string, number> = {
    K: 0x22100a,
    H: 0x6a180c,
    R: 0xd23814,
    L: 0xf68a3a,
    F: 0xffcc86,
    S: 0xffd8b4,
    D: 0xe6a27e,
    E: 0x2cd25a,
    P: 0x0e2812,
    W: 0xffffff,
    B: 0xf69090,
    M: 0xd04c5c,
    U: 0x3a7ef2,
    V: 0x1e4ca8,
    T: 0xfff8fc,
    A: 0x3258b6,
    J: 0x1c366e,
    O: 0x301c10,
    C: 0x8e5e32,
  };
  const idle = [
    "......KKKKKK......",
    "....KKLFRRRLKK....",
    "...KRRFFFFRRRRK...",
    "..KRRRLLLLLRRRRK..",
    ".KRRRFFFFFFRRRRRK.",
    ".KRRRSFLSSSSSRRRK.",
    "KHRRSSSSSSSSSSRRHK",
    "KHRRSSWESSWESSRRHK",
    "KHRRSSEPSSEPSSRRHK",
    "KHRRSBSSDDSSBSRRHK",
    "KHRRSSSMSSMSSSRRHK",
    "KHRRSSDDMMDDSSRRHK",
    "KHRHRRSDDDDSRRHRHK",
    "KHRVUUUSSSSUUUURHK",
    "KHRVUUUUUUUUUUURHK",
    "KHRVUUUTTKTTUUURHK",
    "KHRVUUUTTTTTUUURHK",
    "KHRVUUUUTTTUUUURHK",
    "KHRVUUUUUTUUUUURHK",
    "KHRVUUUUUUUUUUURHK",
    "KHSVUUUUUUUUUUUSHK",
    "KHSVVVVKKKKVVVUSHK",
    "KHRKAJAK..KAJAKRHK",
    "KHRKAJAK..KAJAKRHK",
    ".KKKAJAK..KAJAKKK.",
    "...KAJAK..KAJAK...",
    "...KAJAK..KAJAK...",
    "...KAJAK..KAJAK...",
    "..KOOOOK..KOOOOK..",
    "..KOCOOK..KOCOOK..",
    "..KOOOOK..KOOOOK..",
    "...KKKK....KKKK...",
  ];
  const blink = [
    "......KKKKKK......",
    "....KKLFRRRLKK....",
    "...KRRFFFFRRRRK...",
    "..KRRRLLLLLRRRRK..",
    ".KRRRFFFFFFRRRRRK.",
    ".KRRRSFLSSSSSRRRK.",
    "KHRRSSSSSSSSSSRRHK",
    "KHRRSSMMSSMMSSRRHK",
    "KHRRSSSSSSSSSSRRHK",
    "KHRRSBSSDDSSBSRRHK",
    "KHRRSSSMSSMSSSRRHK",
    "KHRRSSDDMMDDSSRRHK",
    "KHRHRRSDDDDSRRHRHK",
    "KHRVUUUSSSSUUUURHK",
    "KHRVUUUUUUUUUUURHK",
    "KHRVUUUTTKTTUUURHK",
    "KHRVUUUTTTTTUUURHK",
    "KHRVUUUUTTTUUUURHK",
    "KHRVUUUUUTUUUUURHK",
    "KHRVUUUUUUUUUUURHK",
    "KHSVUUUUUUUUUUUSHK",
    "KHSVVVVKKKKVVVUSHK",
    "KHRKAJAK..KAJAKRHK",
    "KHRKAJAK..KAJAKRHK",
    ".KKKAJAK..KAJAKKK.",
    "...KAJAK..KAJAK...",
    "...KAJAK..KAJAK...",
    "...KAJAK..KAJAK...",
    "..KOOOOK..KOOOOK..",
    "..KOCOOK..KOCOOK..",
    "..KOOOOK..KOOOOK..",
    "...KKKK....KKKK...",
  ];
  const rows = frame === 2 ? blink : frame === 1 ? idle.slice(1).concat(".".repeat(idle[0]!.length)) : idle;
  return plot(rows, map, (rows[0]!.length / 2) | 0, rows.length - 1);
}

function bakeMaruraSide(frame: number): Sprite {
  const pix = new Pix(16, 32);
  const bob = frame === 1 ? 1 : 0;
  const hair = 0xd23814;
  const hairD = 0x6a180c;
  const shine = 0xffcc86;
  const skin = 0xffd8b4;
  const shirt = 0x3a7ef2;
  const shirtD = 0x1e4ca8;
  const heart = 0xfff8fc;
  const jean = 0x3258b6;
  const boot = 0x301c10;
  for (let y = 3; y <= 16; y++) for (let x = 2; x <= 6; x++) pix.set(x, y + bob, y < 6 ? shine : hairD);
  for (let y = 4; y <= 13; y++) for (let x = 6; x <= 12; x++) pix.set(x, y + bob, y < 7 ? hair : skin);
  for (let x = 7; x <= 12; x++) pix.set(x, 6 + bob, hair);
  pix.set(10, 8 + bob, 0xffffff);
  pix.set(11, 8 + bob, 0x2cd25a);
  pix.set(11, 9 + bob, 0x0e2812);
  pix.set(9, 10 + bob, 0xf69090);
  pix.set(11, 11 + bob, 0xd04c5c);
  for (let y = 14; y <= 22; y++) for (let x = 5; x <= 11; x++) pix.set(x, y + bob, shirt);
  pix.set(8, 16 + bob, heart);
  pix.set(9, 16 + bob, heart);
  pix.set(9, 17 + bob, heart);
  for (let y = 15; y <= 20; y++) pix.set(12, y + bob, shirtD);
  pix.set(12, 21 + bob, skin);
  const step = frame === 1 ? 1 : 0;
  for (let y = 23; y <= 28; y++) {
    pix.set(6 + step, y + bob, jean);
    pix.set(7 + step, y + bob, jean);
    pix.set(9 - step, y + bob, jean);
    pix.set(10 - step, y + bob, jean);
  }
  for (let x = 5; x <= 8; x++) pix.set(x + step, 29 + bob, boot);
  for (let x = 9; x <= 12; x++) pix.set(x - step, 29 + bob, boot);
  pix.outline(0x22100a);
  return { c: pix.toCanvas(), ax: 8, ay: 31 };
}

function bakeMaruraBack(frame: number): Sprite {
  const pix = new Pix(18, 32);
  const bob = frame === 1 ? 1 : 0;
  for (let y = 1; y <= 18; y++) {
    for (let x = 3; x <= 14; x++) {
      const side = x <= 4 || x >= 13;
      pix.set(x, y + bob, side ? 0x6a180c : y < 5 && x > 6 && x < 11 ? 0xffcc86 : 0xd23814);
    }
  }
  for (let y = 16; y <= 23; y++) for (let x = 5; x <= 12; x++) pix.set(x, y + bob, 0x3a7ef2);
  for (let x = 5; x <= 12; x++) pix.set(x, 23 + bob, 0x1e4ca8);
  const step = frame === 1 ? 1 : 0;
  for (let y = 24; y <= 28; y++) {
    pix.set(6 + step, y + bob, 0x3258b6);
    pix.set(7 + step, y + bob, 0x1c366e);
    pix.set(10 - step, y + bob, 0x3258b6);
    pix.set(11 - step, y + bob, 0x1c366e);
  }
  for (let x = 5; x <= 8; x++) pix.set(x + step, 29 + bob, 0x301c10);
  for (let x = 9; x <= 12; x++) pix.set(x - step, 29 + bob, 0x301c10);
  pix.outline(0x22100a);
  return { c: pix.toCanvas(), ax: 9, ay: 31 };
}

function plot(rows: string[], map: Record<string, number>, ax: number, ay: number): Sprite {
  const h = rows.length;
  const w = rows[0]!.length;
  const pix = new Pix(w, h);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const rgb = map[row[x]!];
      if (rgb) pix.set(x, y, rgb);
    }
  });
  return { c: pix.toCanvas(), ax, ay };
}

function bakeTree(variant: number): Sprite {
  const pix = new Pix(34, 42);
  const pal =
    variant === 0
      ? [0xf2c85a, 0xe09030, 0xc46820, 0x8a3e16, 0xfff0b0]
      : variant === 1
        ? [0xf0a060, 0xd06030, 0xa84828, 0x6e3018, 0xf6d8a0]
        : [0xe07058, 0xc44838, 0xf0b050, 0x7a2818, 0xf8e0b0];
  const shift = variant === 2 ? 1 : 0;
  const blobs = [
    [17, 16 + shift, 12, 9],
    [10, 18, 7, 6],
    [24, 17, 7.2, 6],
    [17, 9, 8, 6],
    [17, 23, 9, 5],
  ] as const;
  for (const [bx, by, rx, ry] of blobs) {
    pix.disc(bx, by, rx, ry, (x, y, nx, ny) => leafTone(nx, ny, x + variant, y, pal));
  }
  const rng = (i: number) => hash(variant * 19 + i, 9);
  for (let i = 0; i < 8; i++) {
    const x = 6 + (rng(i) % 22);
    const y = 8 + (rng(i + 3) % 16);
    pix.set(x, y, pal[0]!);
    pix.set(x + 1, y, pal[1]!);
    pix.set(x, y + 1, pal[2]!);
  }
  pix.outline(0x2a160e);
  for (let y = 26; y < 40; y++) {
    for (let x = 15; x <= 18; x++) {
      const knot = y === 32 && x === 16;
      pix.set(x, y, knot ? 0x2a1a10 : (x + y) & 1 ? 0x6a4630 : 0x4a301c);
    }
  }
  pix.set(14, 39, 0x3e2718);
  pix.set(19, 39, 0x3e2718);
  pix.set(13, 40, 0x3e2718);
  pix.set(20, 40, 0x3e2718);
  pix.set(16, 30, 0x7a5840);
  return { c: pix.toCanvas(), ax: 17, ay: 41 };
}

function bakeBush(): Sprite {
  const pix = new Pix(18, 14);
  const pal = [0xf0b050, 0xd07038, 0xa84828, 0x6e3018, 0xf8e0a8];
  pix.disc(9, 8, 7.5, 5, (x, y, nx, ny) => leafTone(nx, ny, x, y, pal));
  pix.disc(5, 9, 3.5, 3, (x, y, nx, ny) => leafTone(nx, ny, x + 2, y, pal));
  pix.disc(13, 8, 3.6, 3, (x, y, nx, ny) => leafTone(nx, ny, x + 4, y, pal));
  pix.outline(0x2a160e);
  return { c: pix.toCanvas(), ax: 9, ay: 13 };
}

function bakeRock(): Sprite {
  const pix = new Pix(16, 12);
  pix.disc(8, 7, 6.5, 4.2, (x, y, nx, ny) => {
    const t = nx * -0.8 + ny * -0.5;
    if (t > 0.25) return 0xd7d0c6;
    if (t > -0.1) return 0xb7aea4;
    return 0x8a8078;
  });
  pix.outline(0x3a342e);
  pix.set(6, 6, 0xefeae2);
  pix.set(7, 5, 0xefeae2);
  return { c: pix.toCanvas(), ax: 8, ay: 11 };
}

function bakeStump(gift: boolean): Sprite {
  const pix = new Pix(16, gift ? 18 : 14);
  const top = gift ? 6 : 4;
  pix.disc(8, top + 2, 6, 2.4, (x, y, nx) => (nx < -0.2 ? 0xd8b07a : 0xc49860));
  for (let y = top + 2; y < top + 9; y++) {
    for (let x = 3; x <= 12; x++) pix.set(x, y, (x + y) & 1 ? 0x8a5a32 : 0x6e4424);
  }
  pix.outline(0x3a2416);
  pix.set(6, top + 1, 0xe8d0a0);
  pix.set(8, top + 2, 0xa87848);
  pix.set(10, top + 1, 0xe8d0a0);
  if (gift) {
    for (let y = 0; y <= 5; y++) for (let x = 4; x <= 11; x++) pix.set(x, y, y < 2 ? 0xf2d48a : 0xe07a8a);
    for (let y = 0; y <= 6; y++) pix.set(7, y, 0xf0c14e);
    pix.set(7, 2, 0xfff0b0);
  }
  return { c: pix.toCanvas(), ax: 8, ay: (gift ? 17 : 13) };
}

function bakeLantern(): Sprite {
  const pix = new Pix(14, 22);
  for (let y = 8; y < 22; y++) {
    pix.set(6, y, 0x4a3424);
    pix.set(7, y, 0x3a2818);
  }
  for (let x = 2; x <= 10; x++) pix.set(x, 6, 0x4a3424);
  for (let y = 0; y <= 6; y++) {
    for (let x = 1; x <= 6; x++) pix.set(x, y, y === 0 || y === 6 || x === 1 || x === 6 ? 0x5a4030 : 0xffe7a0);
  }
  pix.set(3, 2, 0xfff8d8);
  pix.set(4, 3, 0xfff8d8);
  return { c: pix.toCanvas(), ax: 7, ay: 21 };
}

function bakeSign(): Sprite {
  const pix = new Pix(16, 16);
  for (let y = 8; y < 16; y++) pix.set(7, y, 0x6a4428);
  for (let y = 1; y <= 8; y++) {
    for (let x = 1; x <= 14; x++) pix.set(x, y, y === 1 || y === 8 || x === 1 || x === 14 ? 0x5a3820 : 0xd8b078);
  }
  pix.set(4, 4, 0xe07090);
  pix.set(5, 4, 0xe07090);
  pix.set(6, 4, 0xe07090);
  pix.set(4, 5, 0xe07090);
  pix.set(6, 5, 0xe07090);
  pix.set(5, 6, 0xe07090);
  return { c: pix.toCanvas(), ax: 8, ay: 15 };
}

function bakeLog(): Sprite {
  const pix = new Pix(18, 8);
  pix.disc(9, 4, 8, 3, (x, y, nx, ny) => (ny < -0.2 ? 0xc49860 : 0x7a4e2c));
  pix.outline(0x3a2416);
  pix.disc(3, 4, 2.2, 2.4, 0xe6c898);
  pix.set(3, 3, 0xa87848);
  pix.set(3, 5, 0xa87848);
  return { c: pix.toCanvas(), ax: 9, ay: 7 };
}

function bakeGate(open: boolean): Sprite {
  const pix = new Pix(16, open ? 10 : 20);
  const pal = [0x8fbe62, 0x4e7a32, 0x6a9440, 0x2f4e22, 0xd0e8a0];
  if (open) {
    pix.disc(8, 6, 7, 3, (x, y, nx, ny) => leafTone(nx, ny, x, y, pal));
    pix.outline(0x243818);
  } else {
    pix.disc(8, 8, 6, 8, (x, y, nx, ny) => leafTone(nx, ny, x, y, pal));
    pix.disc(4, 12, 3, 5, (x, y, nx, ny) => leafTone(nx, ny, x + 1, y, pal));
    pix.disc(12, 10, 3, 6, (x, y, nx, ny) => leafTone(nx, ny, x + 2, y, pal));
    pix.outline(0x243818);
    pix.set(7, 8, 0xf0c14e);
    pix.set(9, 11, 0xe07090);
  }
  return { c: pix.toCanvas(), ax: 8, ay: pix.h - 1 };
}

function bakeFlower(): Sprite {
  const pix = new Pix(12, 16);
  for (let y = 8; y < 16; y++) pix.set(6, y, 0x3e7a34);
  pix.disc(3, 10, 2.4, 1.2, 0x6ea84a);
  pix.disc(9, 11, 2.2, 1.1, 0x5a9440);
  const pal = [0xffd6ea, 0xf0a0c4, 0xd07098, 0xa85078, 0xfff0f6];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    pix.disc(6 + Math.cos(a) * 2.6, 5 + Math.sin(a) * 2.2, 2.2, 1.8, (x, y, nx, ny) =>
      leafTone(nx, ny, x, y, pal),
    );
  }
  pix.outline(0x3a2030);
  pix.disc(6, 5, 1.6, 1.5, 0xffe08a);
  pix.set(5, 5, 0x3a2830);
  pix.set(7, 5, 0x3a2830);
  return { c: pix.toCanvas(), ax: 6, ay: 15 };
}

function bakeSeed(): Sprite {
  return plot(["0s0", "shs", "0s0"], { s: 0xc48a3a, h: 0xf6e2a0 }, 1, 2);
}

function bakeGrow(): Sprite[] {
  const soil = { s: 0xc48a3a, h: 0xf6e2a0, d: 0x6a4428, g: 0x3e7a34, G: 0x8fd060, p: 0xf0a0c4, y: 0xffe08a };
  const frames = [
    ["0000000", "0000000", "00sss00", "00shs00", "0ddddd0"],
    ["0000000", "000g000", "000g000", "00dgd00", "0ddddd0"],
    ["000g000", "000g000", "00g0g00", "000g000", "00dgd00"],
    ["000g000", "00gGg00", "000g000", "00g0g00", "000g000", "0ddddd0"],
    ["000p000", "00pyp00", "000g000", "00g0g00", "000g000", "0ddddd0"],
    ["0p000p0", "00pyp00", "0p000p0", "000g000", "00g0g00", "000g000"],
  ];
  return frames.map((rows) => plot(rows, soil, 3, rows.length - 1));
}

function bakeWood(): Sprite {
  return plot(["hbbbbh", "bbbbbb", "dhhhhd"], { b: 0x8a5428, h: 0xe0a060, d: 0x5c3418 }, 3, 2);
}

function bakeBranch(): Sprite {
  return plot(
    ["0l00", "0wb0", "00w0", "00w0", "00d0", "000d"],
    { l: 0x6a9a40, w: 0xd09050, b: 0xe8b070, d: 0x6a4424 },
    1,
    5,
  );
}

function bakeAxe(): Sprite {
  return plot(
    ["mmmm", "mssm", "00h0", "00h0", "00d0"],
    { m: 0xd8dde6, s: 0x9aa4b4, h: 0xc4844c, d: 0x6a4424 },
    2,
    4,
  );
}

function bakeMushroom(): Sprite {
  return plot(["00g00", "0ggg0", "ggwgg", "00s00", "00s00"], { g: 0xc084fc, w: 0xf5e9ff, s: 0xf2e2c4 }, 2, 4);
}

function bakeElixir(): Sprite {
  return plot(
    ["00c00", "0sss0", "0ppp0", "0php0", "0ppp0", "00n00", "00n00"],
    { c: 0xf5e9ff, s: 0xe9d5ff, p: 0x7c3aed, h: 0xf5e9ff, n: 0x3b0764 },
    2,
    6,
  );
}

function bakeGemHeart(): Sprite {
  return plot(
    ["0c0c0", "pcpcp", "pwwp0", "0ppp0", "00p00"],
    { c: 0xb9f6ff, p: 0xffd0ea, w: 0xffffff },
    2,
    4,
  );
}

function bakeSakura(): Sprite {
  const pix = new Pix(30, 36);
  const pal = [0xffd0ea, 0xf4a4c4, 0xe07098, 0xa84870, 0xfff6fb];
  const blobs = [
    [15, 14, 10, 8],
    [8, 16, 6, 5],
    [22, 15, 6, 5],
    [15, 8, 7, 5],
    [15, 21, 8, 4],
  ] as const;
  for (const [bx, by, rx, ry] of blobs) {
    pix.disc(bx, by, rx, ry, (x, y, nx, ny) => leafTone(nx, ny, x, y, pal));
  }
  pix.outline(0x5a2840);
  for (let y = 22; y < 36; y++) {
    pix.set(14, y, 0x6a4428);
    pix.set(15, y, 0x8a5428);
  }
  pix.set(10, 12, 0xfff6fb);
  pix.set(18, 11, 0xfff0f6);
  pix.set(13, 18, 0xffd0ea);
  return { c: pix.toCanvas(), ax: 15, ay: 35 };
}

function bakeCat(dir: "down" | "up" | "right", frame: number): Sprite {
  const pix = new Pix(26, 22);
  const bob = frame === 1 ? 1 : 0;
  const body = 0xfff8f4;
  const shade = 0xe4d2cc;
  const ear = 0xf4a4c4;
  pix.disc(12, 14 + bob, 7.4, 4.8, (x, y, nx, ny) => (ny > 0.25 ? shade : body));
  pix.disc(12, 8 + bob, 4.8, 3.8, body);
  pix.set(7, 3 + bob, body);
  pix.set(8, 3 + bob, body);
  pix.set(8, 4 + bob, ear);
  pix.set(9, 4 + bob, ear);
  pix.set(16, 3 + bob, body);
  pix.set(17, 3 + bob, body);
  pix.set(16, 4 + bob, ear);
  pix.set(17, 4 + bob, ear);
  const tail = frame === 1 ? 1 : -1;
  for (let i = 0; i < 6; i++) pix.set(18 + i, 13 + bob - Math.round(i * 0.7) * tail, body);
  if (dir !== "up") {
    pix.set(10, 8 + bob, 0x2a1814);
    pix.set(14, 8 + bob, 0x2a1814);
    pix.set(12, 10 + bob, ear);
  }
  if (dir === "right") {
    pix.set(16, 8 + bob, 0x2a1814);
    pix.set(17, 9 + bob, ear);
  }
  pix.set(10, 18 + bob, shade);
  pix.set(15, 18 + bob, shade);
  pix.outline(0x5a382e);
  return { c: pix.toCanvas(), ax: 13, ay: 20 };
}

function bakeBungino(): Sprite {
  const pix = new Pix(33, 42);
  for (let y = 6; y <= 36; y++) for (let x = 8; x <= 24; x++) pix.set(x, y, 0x8d8a84);
  for (let y = 10; y <= 14; y++) {
    pix.set(11, y, 0x2e2c2a);
    pix.set(21, y, 0x2e2c2a);
  }
  for (let y = 18; y <= 30; y++) pix.set(16, y, 0x5c5954);
  for (let x = 13; x <= 19; x++) pix.set(x, 33, 0x3e3c38);
  pix.outline(0x2a2824);
  return { c: pix.toCanvas(), ax: 14, ay: 40 };
}

function bakePotato(): Sprite {
  const pix = new Pix(14, 12);
  pix.disc(7, 6, 5.2, 3.6, (x, y, nx, ny) => (ny > 0.2 ? 0xc48a3a : 0xe0b15a));
  pix.set(5, 4, 0xf2d48a);
  pix.set(9, 5, 0x8a5a28);
  pix.set(7, 2, 0x6a9a40);
  pix.set(8, 1, 0x6a9a40);
  pix.outline(0x5c3418);
  return { c: pix.toCanvas(), ax: 7, ay: 11 };
}

function bakeSoup(): Sprite {
  const pix = new Pix(14, 14);
  for (let y = 6; y <= 12; y++) {
    const half = y < 8 ? 3 : 4;
    for (let x = 7 - half; x <= 7 + half; x++) pix.set(x, y, y === 12 ? 0x6a4424 : 0xd7a36a);
  }
  for (let x = 4; x <= 10; x++) pix.set(x, 5, 0xc46a48);
  pix.set(5, 4, 0xe8d090);
  pix.set(8, 4, 0x6a9a40);
  pix.set(6, 7, 0xf0e0a0);
  pix.outline(0x4a2418);
  return { c: pix.toCanvas(), ax: 7, ay: 13 };
}

function bakeHouse(): Sprite {
  const pix = new Pix(48, 64);
  const rect = (x0: number, y0: number, x1: number, y1: number, rgb: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) pix.set(x, y, rgb);
  };
  rect(8, 61, 39, 63, 0x3a2418);
  rect(10, 28, 37, 60, 0xd7a36a);
  for (let y = 28; y <= 60; y += 4) rect(10, y, 37, y, 0x8a5428);
  for (const x of [10, 19, 28, 37]) rect(x, 28, x, 60, 0x6a4424);
  rect(32, 8, 38, 20, 0x7a4038);
  rect(31, 6, 39, 9, 0x5c3028);
  pix.set(34, 12, 0xc46a58);
  pix.set(35, 15, 0x4a2820);
  for (let y = 4; y <= 31; y++) {
    const t = (y - 4) / 27;
    const half = Math.round(4 + t * 19);
    const shade = y < 12 ? 0xe08a62 : y < 22 ? 0xc46248 : 0x8f4030;
    for (let x = 24 - half; x <= 24 + half; x++) pix.set(x, y, x < 24 ? shade : y % 2 ? 0x9a4634 : shade);
    pix.set(24 - half, y, 0x4a2418);
    pix.set(24 + half, y, 0x4a2418);
    if (y > 8) pix.set(23, y, 0xf0b090);
  }
  rect(8, 29, 39, 31, 0x6a3428);
  const win = (x: number) => {
    rect(x, 36, x + 6, 44, 0x3a2818);
    rect(x + 1, 37, x + 5, 43, 0xffe7a0);
    rect(x + 3, 37, x + 3, 43, 0x6a4424);
    rect(x + 1, 40, x + 5, 40, 0x6a4424);
    pix.set(x + 2, 38, 0xfff8d8);
  };
  win(13);
  win(28);
  rect(20, 42, 27, 60, 0x4a2816);
  rect(21, 43, 26, 59, 0x8a5428);
  rect(21, 43, 26, 45, 0xc4844c);
  pix.set(25, 52, 0xf0c14e);
  pix.set(23, 48, 0xe07090);
  pix.set(24, 48, 0xe07090);
  pix.set(23, 49, 0xff8aaa);
  pix.set(24, 49, 0xff8aaa);
  rect(19, 60, 28, 62, 0x6a4424);
  return { c: pix.toCanvas(), ax: 24, ay: 63 };
}

function bakeBed(): Sprite {
  const pix = new Pix(16, 16);
  const rect = (x0: number, y0: number, x1: number, y1: number, rgb: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) pix.set(x, y, rgb);
  };
  rect(1, 9, 14, 15, 0x6a4424);
  rect(2, 10, 13, 14, 0xc4844c);
  rect(3, 11, 12, 13, 0x5c3418);
  pix.set(5, 9, 0x3e7a34);
  pix.set(8, 8, 0x3e7a34);
  pix.set(11, 9, 0x3e7a34);
  pix.disc(5, 6, 2.2, 2.1, 0xf4a4c4);
  pix.disc(8, 5, 2.1, 2.1, 0xffe08a);
  pix.disc(11, 6, 2.2, 2.1, 0x9fd8ff);
  pix.set(5, 6, 0xfff6fb);
  pix.set(8, 5, 0xfff6c8);
  pix.set(11, 6, 0xf4fbff);
  pix.set(4, 5, 0xe07090);
  pix.set(9, 4, 0xf0c14e);
  pix.set(12, 5, 0x7ec8ea);
  return { c: pix.toCanvas(), ax: 8, ay: 15 };
}

function bakeHatch(): Sprite {
  const pix = new Pix(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pix.set(x, y, (x + y) & 1 ? 0x6b4a2e : 0x5c4028);
  pix.disc(8, 8, 6.2, 5.4, 0x4a3424);
  pix.disc(8, 8, 4.3, 3.6, 0x140c18);
  pix.disc(8, 7.2, 2.2, 1.5, 0x2a1848);
  for (let x = 3; x <= 12; x++) {
    if (x === 7 || x === 8) continue;
    pix.set(x, 4, 0xc4844c);
    pix.set(x, 5, 0x8a5428);
    pix.set(x, 11, 0x8a5428);
    pix.set(x, 12, 0x6a4424);
  }
  pix.set(6, 7, 0x9fd8ff);
  pix.set(10, 8, 0xc084fc);
  return { c: pix.toCanvas(), ax: 8, ay: 15 };
}

function bakeWall(): Sprite {
  const pix = new Pix(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = hash(x + 2, y + 5);
      let rgb = 0x3a3544;
      if (n % 5 === 0) rgb = 0x2a2632;
      if (n % 9 === 0) rgb = 0x514a5e;
      if (y === 0 || x === 0) rgb = 0x6a6278;
      if (y === 15 || x === 15) rgb = 0x1c1824;
      pix.set(x, y, rgb);
    }
  }
  return { c: pix.toCanvas(), ax: 8, ay: 15 };
}

function bakeCluster(main: number, light: number, deep: number): Sprite {
  const pix = new Pix(14, 22);
  const shards = [
    { x: 4, y: 20, h: 12 },
    { x: 8, y: 21, h: 16 },
    { x: 11, y: 20, h: 11 },
  ];
  for (const s of shards) {
    for (let i = 0; i < s.h; i++) {
      const w = i < 2 ? 0 : i < 6 ? 1 : 2;
      for (let dx = -w; dx <= w; dx++) {
        const rgb = dx === -w ? light : dx === w ? deep : main;
        pix.set(s.x + dx, s.y - i, rgb);
      }
    }
    pix.set(s.x, s.y - s.h + 2, 0xfff6ff);
  }
  return { c: pix.toCanvas(), ax: 7, ay: 21 };
}

function bakeGround(
  kind: "grass" | "meadow" | "tall" | "path" | "water" | "puddle" | "bridge" | "cave",
  v: number,
  frame = 0,
): HTMLCanvasElement {
  const pix = new Pix(16, 16);
  const fill = (rgb: number) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) pix.set(x, y, rgb);
  };
  if (kind === "cave") {
    fill(v % 2 ? 0x2c241c : 0x241c16);
    for (let i = 0; i < 8; i++) {
      const x = hash(v + 4, i) % 16;
      const y = hash(i + 3, v + 1) % 16;
      pix.set(x, y, i % 2 ? 0x3a3028 : 0x16110e);
    }
    if (v % 3 === 0) {
      pix.set(4, 11, 0x514a5e);
      pix.set(5, 11, 0x3a3544);
      pix.set(5, 12, 0x2a2632);
    }
    return pix.toCanvas();
  }
  if (kind === "water" || kind === "bridge") {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const band = (y + frame + ((x >> 2) & 1)) % 4;
        const deep = band === 0 ? 0x2a5068 : band === 1 ? 0x346480 : band === 2 ? 0x3e7894 : 0x2f5c74;
        pix.set(x, y, deep);
        if ((hash(x + frame, y) & 15) === 0) pix.set(x, y, 0xc5e4f2);
      }
    }
    if (kind === "bridge") {
      for (let y = 2; y < 14; y += 4) {
        for (let x = 0; x < 16; x++) pix.set(x, y, 0x6a4428);
      }
      for (let x = 1; x < 15; x++) {
        for (let y = 0; y < 16; y++) if (y % 4 !== 2) pix.set(x, y, (x + y) & 1 ? 0xc49860 : 0xa87840);
      }
      pix.set(2, 4, 0xe6c898);
      pix.set(11, 8, 0xe6c898);
    }
    return pix.toCanvas();
  }
  if (kind === "puddle") {
    fill(0x6b4a2e);
    pix.disc(8, 8, 6.5, 4.5, (x, y) => ((x + y + frame) & 3) === 0 ? 0x8ec4d8 : 0x3a6a84);
    pix.set(6, 7, 0xe4f4ff);
    return pix.toCanvas();
  }
  const bases =
    kind === "path"
      ? [0xc4a36e, 0xb89260, 0xd4b480, 0xae8458]
      : kind === "meadow"
        ? [0x6e9a48, 0x82b45c, 0x5d883c, 0x78a850]
        : kind === "tall"
          ? [0x5a7434, 0x4a642c, 0x68843e, 0x3e5824]
          : [0x6b4a2e, 0x5c4028, 0x7a5636, 0x4e6434];
  fill(bases[v % bases.length]!);
  for (let i = 0; i < 12; i++) {
    const x = hash(v + 3, i) % 16;
    const y = hash(i + 9, v) % 16;
    const speckle =
      kind === "path"
        ? [0xd8c090, 0x8a6840, 0xe8d8b0][hash(x, y) % 3]!
        : [0x8a5a34, 0x4a6a32, 0x9a7048, 0x3e5a28][hash(x, y) % 4]!;
    pix.set(x, y, speckle);
  }
  const leaf = [0xe09030, 0xc45028, 0xf0c050, 0xa84820, 0xf7e39a][v % 5]!;
  pix.set((v * 3) % 14, (v * 5) % 14, leaf);
  pix.set(((v * 3) % 14) + 1, (v * 5) % 14, leaf);
  if (kind !== "path") {
    const blade = kind === "meadow" ? 0xc8e888 : 0x8aaa58;
    pix.set(2, 12, 0x3e6a30);
    pix.set(2, 11, blade);
    pix.set(2, 10, blade);
    pix.set(9, 6, blade);
    pix.set(12, 13, 0x3e6a30);
  }
  if (kind === "meadow" && v % 2 === 0) {
    pix.set(8, 8, 0xf4a4c4);
    pix.set(11, 4, 0xffe08a);
    pix.set(4, 5, 0xfff6fb);
  }
  if (kind === "tall") {
    for (const x of [1, 5, 8, 12]) {
      pix.set(x, 15, 0x3e5824);
      pix.set(x, 14, 0x6a9440);
      pix.set(x, 13, 0x8aaa58);
      pix.set(x, 12, 0xc8e090);
    }
  }
  return pix.toCanvas();
}

export function bakeSheet(): Sheet {
  return {
    sahar: {
      down: [bakeSnowman("down", 0, false), bakeSnowman("down", 1, false)],
      up: [bakeSnowman("up", 0, false), bakeSnowman("up", 1, false)],
      right: [bakeSnowman("right", 0, false), bakeSnowman("right", 1, false)],
    },
    saharHappy: bakeSnowman("down", 0, true),
    marura: [0, 1, 2, 3].map((f) => bakeMarura(f)),
    maruraGirl: [0, 1, 2].map((f) => bakeMaruraGirl(f)),
    maruraWalk: {
      down: [bakeMaruraGirl(0), bakeMaruraGirl(1)],
      up: [bakeMaruraBack(0), bakeMaruraBack(1)],
      right: [bakeMaruraSide(0), bakeMaruraSide(1)],
    },
    heart: plot(
      ["0rr0rr0", "rrrrrrr", "rrwwrrr", "0rrrrr0", "00rrr00", "000r000"],
      { r: 0xff4d6d, w: 0xffd0dc },
      3,
      5,
    ),
    gold: plot(
      ["0gg0gg0", "ggggggg", "ggwwggg", "0ggggg0", "00ggg00", "000g000"],
      { g: 0xf0c14e, w: 0xfff6c8 },
      3,
      5,
    ),
    crystal: plot(
      ["000c000", "00ccc00", "0cwcwc0", "cccwccc", "0ccccc0", "00ccc00", "000c000"],
      { c: 0x9fd8ff, w: 0xf4fbff },
      3,
      6,
    ),
    tree: [0, 1, 2].map((v) => bakeTree(v)),
    bush: bakeBush(),
    rock: bakeRock(),
    stump: bakeStump(false),
    gift: bakeStump(true),
    lantern: bakeLantern(),
    sign: bakeSign(),
    log: bakeLog(),
    gate: bakeGate(false),
    gateOpen: bakeGate(true),
    flower: bakeFlower(),
    seed: bakeSeed(),
    grow: bakeGrow(),
    wood: bakeWood(),
    branch: bakeBranch(),
    axe: bakeAxe(),
    mushroom: bakeMushroom(),
    gemHeart: bakeGemHeart(),
    elixir: bakeElixir(),
    potato: bakePotato(),
    soup: bakeSoup(),
    house: bakeHouse(),
    bed: bakeBed(),
    hatch: bakeHatch(),
    wall: bakeWall(),
    amethyst: bakeCluster(0x7c3aed, 0xe9d5ff, 0x4c1d95),
    sapphire: bakeCluster(0x2563eb, 0xe0f2fe, 0x1e3a8a),
    sakura: bakeSakura(),
    cat: {
      down: [bakeCat("down", 0), bakeCat("down", 1)],
      up: [bakeCat("up", 0), bakeCat("up", 1)],
      right: [bakeCat("right", 0), bakeCat("right", 1)],
      left: [flipSprite(bakeCat("right", 0)), flipSprite(bakeCat("right", 1))],
    },
    bungino: {
      down: [bakeBungino(), bakeBungino()],
      up: [bakeBungino(), bakeBungino()],
      right: [bakeBungino(), bakeBungino()],
      left: [bakeBungino(), bakeBungino()],
    },
    ground: {
      grass: [0, 1, 2, 3].map((v) => bakeGround("grass", v)),
      meadow: [0, 1, 2, 3].map((v) => bakeGround("meadow", v)),
      tall: [0, 1, 2, 3].map((v) => bakeGround("tall", v)),
      path: [0, 1, 2, 3].map((v) => bakeGround("path", v)),
      water: [0, 1, 2, 3].map((f) => bakeGround("water", 0, f)),
      puddle: [0, 1, 2, 3].map((f) => bakeGround("puddle", 0, f)),
      bridge: [bakeGround("bridge", 0, 0)],
      cave: [0, 1, 2, 3].map((v) => bakeGround("cave", v)),
    },
  };
}

export const CHAR_ANCHOR = { ax: 15, ay: 38, cols: 6 };

export function sliceStrip(img: CanvasImageSource, cols: number, ax: number, ay: number): Sprite[] {
  const source = img as HTMLImageElement;
  const w = source.naturalWidth || (img as HTMLCanvasElement).width;
  const h = source.naturalHeight || (img as HTMLCanvasElement).height;
  const fw = Math.floor(w / cols);
  const out: Sprite[] = [];
  for (let i = 0; i < cols; i++) {
    const c = document.createElement("canvas");
    c.width = fw;
    c.height = h;
    const g = c.getContext("2d");
    if (!g) continue;
    g.imageSmoothingEnabled = false;
    g.drawImage(img, i * fw, 0, fw, h, 0, 0, fw, h);
    out.push({ c, ax, ay });
  }
  return out;
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(url));
    img.src = url;
  });
}

export function flipSprite(src: Sprite): Sprite {
  const c = document.createElement("canvas");
  c.width = src.c.width;
  c.height = src.c.height;
  const g = c.getContext("2d");
  if (!g) return src;
  g.imageSmoothingEnabled = false;
  g.setTransform(-1, 0, 0, 1, c.width, 0);
  g.drawImage(src.c, 0, 0);
  return { c, ax: src.c.width - src.ax, ay: src.ay };
}
