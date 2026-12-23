import { hash } from "./util";

export const TILE = 16;
export const MAP_W = 48;
export const MAP_H = 36;
/** A solid row. Only the gate tiles connect south to Marura's grove. */
export const GATE_Y = 14;
export const GATE_X0 = 27;
export const GATE_X1 = 29;

export type Ground = "grass" | "path" | "water" | "puddle" | "meadow" | "tall" | "bridge" | "cave" | "sand";
export type Solid =
  | ""
  | "tree"
  | "bush"
  | "rock"
  | "stump"
  | "gift"
  | "lantern"
  | "sign"
  | "gate"
  | "log"
  | "wall"
  | "amethyst"
  | "sapphire"
  | "sakura"
  | "vein";

export type Cell = { g: Ground; s: Solid; v: number };

export type Pickup = {
  id: string;
  kind: "heart" | "gold" | "crystal";
  x: number;
  y: number;
};

export type Spot = {
  id: string;
  kind: "sign" | "gift" | "flower" | "gate" | "lantern" | "log" | "marura" | "mine" | "exit" | "curio" | "grove" | "tablet" | "stash" | "depth";
  x: number;
  y: number;
  tx: number;
  ty: number;
};

export type World = {
  cells: Cell[][];
  spawn: { x: number; y: number };
  marura: { x: number; y: number };
  pickups: Pickup[];
  spots: Spot[];
  meadow: { x: number; y: number; r: number };
  walkable: number;
};

function tileCenter(tx: number, ty: number): { x: number; y: number } {
  return { x: tx * TILE + 8, y: ty * TILE + 8 };
}

export function createWorld(): World {
  const cells: Cell[][] = [];
  for (let y = 0; y < MAP_H; y++) {
    const row: Cell[] = [];
    for (let x = 0; x < MAP_W; x++) row.push({ g: "grass", s: "tree", v: hash(x, y) & 7 });
    cells.push(row);
  }

  const border = (x: number, y: number) => x < 2 || y < 2 || x >= MAP_W - 2 || y >= MAP_H - 2;

  const open = (x: number, y: number, g: Ground, zone: "south" | "north" | "any") => {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H || border(x, y)) return;
    if (zone === "south" && y <= GATE_Y) return;
    if (zone === "north" && y >= GATE_Y) return;
    const c = cells[y]![x]!;
    c.s = "";
    c.g = g;
    c.v = hash(x, y) & 7;
  };

  const disc = (cx: number, cy: number, r: number, g: Ground, zone: "south" | "north" | "any") => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) open(x, y, g, zone);
      }
    }
  };

  const line = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    width: number,
    g: Ground,
    zone: "south" | "north" | "any",
  ) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(x0 + (x1 - x0) * t);
      const y = Math.round(y0 + (y1 - y0) * t);
      for (let oy = -width; oy <= width; oy++) {
        for (let ox = -width; ox <= width; ox++) {
          if (ox * ox + oy * oy <= width * width + width) open(x + ox, y + oy, g, zone);
        }
      }
    }
  };

  disc(11, 29, 5.4, "grass", "south");
  disc(18, 25, 4, "grass", "south");
  disc(16, 20, 4.2, "grass", "south");
  disc(26, 18, 3.6, "grass", "south");
  disc(40, 8, 4.2, "grass", "north");
  disc(33, 9, 3.4, "grass", "north");

  const southRoute: [number, number][] = [
    [11, 30],
    [11, 26],
    [16, 24],
    [18, 21],
    [22, 19],
    [28, 17],
    [28, 15],
  ];
  for (let i = 1; i < southRoute.length; i++) {
    const a = southRoute[i - 1]!;
    const b = southRoute[i]!;
    line(a[0], a[1], b[0], b[1], 1, "path", "south");
  }
  const northRoute: [number, number][] = [
    [28, 13],
    [28, 11],
    [34, 10],
    [39, 8],
  ];
  for (let i = 1; i < northRoute.length; i++) {
    const a = northRoute[i - 1]!;
    const b = northRoute[i]!;
    line(a[0], a[1], b[0], b[1], 1, "path", "north");
  }

  // Corridor mouths on either side of the vine row.
  for (let y of [12, 13]) {
    for (let x = GATE_X0 - 1; x <= GATE_X1 + 1; x++) open(x, y, "path", "north");
  }
  for (let y of [15, 16]) {
    for (let x = GATE_X0 - 1; x <= GATE_X1 + 1; x++) open(x, y, "path", "south");
  }

  // Seal the whole latitude, then cut the gate.
  for (let x = 0; x < MAP_W; x++) {
    if (!border(x, GATE_Y)) cells[GATE_Y]![x] = { g: "grass", s: "tree", v: hash(x, GATE_Y) & 7 };
  }
  for (let x = GATE_X0; x <= GATE_X1; x++) {
    cells[GATE_Y]![x] = { g: "path", s: "gate", v: 1 };
  }

  // Pond in the south glade, without eating the road.
  for (let y = 17; y <= 23; y++) {
    for (let x = 5; x <= 12; x++) {
      const dx = x + 0.5 - 8;
      const dy = y + 0.5 - 20;
      if (dx * dx + dy * dy <= 7.8) {
        const c = cells[y]![x]!;
        if (c.g === "path") c.g = "bridge";
        else if (c.s === "" || c.s === "tree") {
          c.g = "water";
          c.s = "";
        }
      }
    }
  }

  // Secret meadow tucked west, one grass thread back to the road.
  disc(5, 24, 2.15, "meadow", "any");
  line(6, 24, 12, 27, 0, "grass", "any");

  const puddles: [number, number][] = [
    [14, 28],
    [21, 22],
    [24, 26],
    [35, 10],
  ];
  for (const [x, y] of puddles) {
    const c = cells[y]?.[x];
    if (c && c.s === "" && (c.g === "grass" || c.g === "path" || c.g === "meadow")) c.g = "puddle";
  }

  for (let y = 25; y <= 28; y++) {
    for (let x = 18; x <= 23; x++) {
      const c = cells[y]![x]!;
      if (c.s === "" && c.g === "grass") c.g = "tall";
    }
  }

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (border(x, y)) cells[y]![x] = { g: "grass", s: "tree", v: hash(x, y) & 7 };
    }
  }

  const place = (x: number, y: number, s: Solid) => {
    const c = cells[y]?.[x];
    if (!c || c.s !== "" || c.g === "water") return false;
    c.s = s;
    return true;
  };

  place(8, 29, "sign");
  place(33, 11, "sign");
  place(7, 31, "lantern");
  place(15, 27, "lantern");
  place(24, 19, "lantern");
  place(36, 9, "lantern");
  place(13, 18, "lantern");
  place(20, 27, "gift");
  place(19, 21, "stump");
  place(17, 23, "log");
  place(10, 26, "bush");
  place(25, 20, "rock");
  place(14, 21, "rock");
  place(32, 12, "bush");
  place(41, 10, "bush");
  place(22, 17, "bush");
  place(30, 16, "bush");
  place(36, 7, "stump");
  place(13, 30, "tree");
  place(4, 26, "bush");

  const spots: Spot[] = [];
  const addSpot = (kind: Spot["kind"], tx: number, ty: number, id?: string) => {
    const p = tileCenter(tx, ty);
    spots.push({ id: id ?? kind, kind, x: p.x, y: p.y, tx, ty });
  };

  addSpot("sign", 8, 29, "sign-start");
  addSpot("sign", 33, 11, "sign-north");
  addSpot("gift", 20, 27, "gift");
  addSpot("log", 17, 23, "log");
  addSpot("flower", 15, 25, "flower");
  for (const [tx, ty] of [
    [7, 31],
    [15, 27],
    [24, 19],
    [36, 9],
    [13, 18],
  ] as const) {
    addSpot("lantern", tx, ty, `lamp-${tx}-${ty}`);
  }
  addSpot("gate", 28, GATE_Y, "gate");

  const pickupAt = (kind: Pickup["kind"], tx: number, ty: number): Pickup => {
    const p = tileCenter(tx, ty);
    return { id: `${kind}-${tx}-${ty}`, kind, x: p.x, y: p.y };
  };

  const pickups: Pickup[] = [
    pickupAt("heart", 14, 29),
    pickupAt("heart", 18, 22),
    pickupAt("heart", 26, 17),
    pickupAt("gold", 21, 26),
    pickupAt("heart", 37, 8),
    pickupAt("crystal", 5, 24),
  ];

  const spawn = tileCenter(11, 30);
  const marura = tileCenter(40, 8);
  addSpot("marura", 40, 8, "marura");
  addSpot("curio", 28, 12, "curio-a");
  addSpot("curio", 34, 10, "curio-b");
  addSpot("curio", 31, 11, "curio-c");
  addSpot("grove", 24, 8, "grove-secret");

  carveSakura(cells);
  carveBeach(cells);
  carveGlade(cells);

  let walkable = 0;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) if (isOpen(cells, x, y, true)) walkable++;
  }

  return {
    cells,
    spawn,
    marura,
    pickups,
    spots,
    meadow: { x: 5 * TILE + 8, y: 24 * TILE + 8, r: 36 },
    walkable,
  };
}

export const SAKURA = { cx: 24, cy: 8.5, r: 2.6 };
export const SAKURA_COVER = [
  { tx: 26, ty: 8 },
  { tx: 26, ty: 9 },
  { tx: 27, ty: 9 },
] as const;
const SAKURA_TREES = [
  [22, 7],
  [25, 7],
  [22, 9],
  [21, 8],
  [24, 6],
  [23, 10],
] as const;

function carveSakura(cells: Cell[][]) {
  const inside = (x: number, y: number) => {
    const dx = x + 0.5 - SAKURA.cx;
    const dy = y + 0.5 - SAKURA.cy;
    return dx * dx + dy * dy <= SAKURA.r * SAKURA.r;
  };
  for (let y = 6; y <= 11; y++) {
    for (let x = 20; x <= 27; x++) {
      if (!inside(x, y) || y >= GATE_Y || x < 2 || y < 2) continue;
      const cell = cells[y]![x]!;
      if (cell.g === "water" || cell.g === "path" || cell.g === "bridge" || cell.s === "gate") continue;
      cell.s = "";
      cell.g = "meadow";
      cell.v = hash(x, y) & 7;
    }
  }
  for (const [x, y] of SAKURA_TREES) {
    const cell = cells[y]?.[x];
    if (cell && cell.s === "" && cell.g === "meadow") cell.s = "sakura";
  }
  const stone = cells[9]?.[25];
  if (stone && stone.s === "" && stone.g === "meadow") stone.s = "rock";
  for (const tile of SAKURA_COVER) {
    const cell = cells[tile.ty]?.[tile.tx];
    if (!cell || cell.g === "water" || cell.g === "bridge" || cell.s === "gate") continue;
    cell.s = "tree";
    cell.g = "grass";
  }
}

/** Northwest shore above the pond, entirely north of the vine row. */
function carveBeach(cells: Cell[][]) {
  const border = (x: number, y: number) => x < 2 || y < 2 || x >= MAP_W - 2 || y >= MAP_H - 2;
  const sea = (x: number, y: number) => {
    const dx = (x + 0.5 - 7.2) / 5.3;
    const dy = (y + 0.5 - 5.8) / 3.15;
    return dx * dx + dy * dy <= 1;
  };
  for (let y = 3; y <= 10; y++) {
    for (let x = 3; x <= 14; x++) {
      if (border(x, y) || y >= GATE_Y || !sea(x, y)) continue;
      const cell = cells[y]![x]!;
      if (cell.s === "gate" || cell.s === "sakura") continue;
      cell.g = "water";
      cell.s = "";
      cell.v = 16 + (hash(x, y) & 7);
    }
  }
  const seaAt = (x: number, y: number) => (cells[y]?.[x]?.v ?? 0) >= 16 && cells[y]?.[x]?.g === "water";
  for (let y = 3; y <= 12; y++) {
    for (let x = 3; x <= 16; x++) {
      if (border(x, y) || y >= GATE_Y) continue;
      const cell = cells[y]![x]!;
      if (cell.g === "water" || cell.g === "path" || cell.g === "bridge" || cell.s === "gate" || cell.s === "sakura") continue;
      let shore = false;
      for (let dy = -1; dy <= 1 && !shore; dy++) {
        for (let dx = -1; dx <= 1; dx++) if (seaAt(x + dx, y + dy)) shore = true;
      }
      if (!shore && !(y >= 9 && y <= 11 && x >= 4 && x <= 13)) continue;
      cell.g = "sand";
      cell.s = "";
      cell.v = hash(x, y) & 7;
    }
  }
  for (const [x, y] of [
    [8, 11],
    [8, 10],
    [8, 9],
    [8, 8],
    [8, 7],
    [7, 7],
    [9, 7],
  ] as const) {
    const cell = cells[y]?.[x];
    if (!cell || y >= GATE_Y || border(x, y)) continue;
    cell.g = "bridge";
    cell.s = "";
    cell.v = 2;
  }
  for (let x = 9; x <= 28; x++) {
    const cell = cells[12]?.[x];
    if (!cell || cell.s === "gate" || cell.s === "sakura" || cell.g === "water") continue;
    cell.g = "path";
    cell.s = "";
    cell.v = hash(x, 12) & 7;
  }
  const decor = (x: number, y: number, solid: Solid) => {
    const cell = cells[y]?.[x];
    if (!cell || cell.s || cell.g === "water" || cell.g === "path" || cell.g === "bridge" || cell.g === "sand" && solid === "tree") return;
    if (cell.g !== "sand" && cell.g !== "grass") return;
    cell.s = solid;
  };
  decor(5, 11, "rock");
  decor(13, 10, "bush");
  decor(12, 11, "log");
  decor(4, 10, "rock");
}

/** Southeast hollow that used to be unbroken trees. Only untouched trees are opened. */
function carveGlade(cells: Cell[][]) {
  const can = (x: number, y: number) => {
    if (x < 2 || y < 2 || x >= MAP_W - 2 || y >= MAP_H - 2 || y <= GATE_Y) return false;
    const cell = cells[y]?.[x];
    return !!cell && cell.s === "tree" && cell.g === "grass";
  };
  const clear = (x: number, y: number, g: Ground) => {
    if (!can(x, y)) return;
    cells[y]![x] = { g, s: "", v: hash(x, y) & 7 };
  };
  for (let x = 22; x <= 36; x++) {
    clear(x, 26, "path");
    clear(x, 27, "grass");
  }
  for (let y = 27; y <= 30; y++) {
    clear(36, y, "path");
    clear(37, y, "grass");
  }
  const cx = 41;
  const cy = 30;
  for (let y = cy - 5; y <= cy + 5; y++) {
    for (let x = cx - 5; x <= cx + 5; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const d = dx * dx + dy * dy;
      if (d > 4.4 * 4.4) continue;
      clear(x, y, d < 2.3 * 2.3 ? "meadow" : "grass");
    }
  }
  clear(38, 30, "path");
  clear(39, 30, "path");
  const setSolid = (x: number, y: number, s: Solid) => {
    const cell = cells[y]?.[x];
    if (!cell || cell.s || cell.g === "water" || cell.g === "path") return;
    cell.s = s;
  };
  setSolid(COFFEE.tx, COFFEE.ty, "stump");
  setSolid(37, 28, "lantern");
  setSolid(38, 32, "bush");
  setSolid(44, 28, "bush");
  setSolid(44, 32, "tree");
  setSolid(37, 32, "tree");
  setSolid(44, 29, "stump");
  for (const [x, y] of [
    [38, 28],
    [40, 28],
    [43, 28],
    [38, 33],
  ] as const) {
    const cell = cells[y]?.[x];
    if (cell && cell.s === "" && cell.g === "grass") cell.g = "tall";
  }
}

export function isOpen(cells: Cell[][], x: number, y: number, gateOpen: boolean): boolean {
  const h = cells.length;
  const w = cells[0]?.length ?? 0;
  if (x < 0 || y < 0 || x >= w || y >= h) return false;
  const c = cells[y]![x]!;
  if (c.g === "water") return false;
  if (!c.s) return true;
  if (c.s === "gate") return gateOpen;
  return false;
}

export function flood(cells: Cell[][], sx: number, sy: number, gateOpen: boolean): Set<string> {
  const seen = new Set<string>();
  const q: [number, number][] = [[sx, sy]];
  seen.add(`${sx},${sy}`);
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = x + dx;
      const ny = y + dy;
      const k = `${nx},${ny}`;
      if (seen.has(k) || !isOpen(cells, nx, ny, gateOpen)) continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  return seen;
}

export function worldReport(world: World): string[] {
  const issues: string[] = [];
  const sx = Math.floor(world.spawn.x / TILE);
  const sy = Math.floor(world.spawn.y / TILE);
  const closed = flood(world.cells, sx, sy, false);
  const opened = flood(world.cells, sx, sy, true);
  const mx = Math.floor(world.marura.x / TILE);
  const my = Math.floor(world.marura.y / TILE);
  if (!opened.has(`${mx},${my}`)) issues.push("marura unreachable with gate open");
  if (closed.has(`${mx},${my}`)) issues.push("marura reachable with gate closed");
  let heartsBefore = 0;
  for (const p of world.pickups) {
    const tx = Math.floor(p.x / TILE);
    const ty = Math.floor(p.y / TILE);
    const key = `${tx},${ty}`;
    if (!opened.has(key)) issues.push(`pickup stuck ${p.id}`);
    else if (!closed.has(key) && p.kind !== "heart") {
      /* north bonuses may sit behind the gate */
    }
    if (closed.has(key) && p.kind !== "crystal") heartsBefore++;
    if (p.kind === "crystal" && !closed.has(key)) issues.push("crystal gated");
    if (p.id === "heart-37-8" && closed.has(key)) issues.push("bonus heart not behind gate");
  }
  if (!isOpen(world.cells, sx, sy, false)) issues.push("spawn blocked");
  const near = (tx: number, ty: number, set: Set<string>) => {
    if (set.has(`${tx},${ty}`)) return true;
    return (
      set.has(`${tx + 1},${ty}`) ||
      set.has(`${tx - 1},${ty}`) ||
      set.has(`${tx},${ty + 1}`) ||
      set.has(`${tx},${ty - 1}`)
    );
  };
  if (!near(20, 27, closed)) issues.push("gift unreachable");
  if (!near(15, 25, closed)) issues.push("flower unreachable");
  if (heartsBefore < 3) issues.push(`only ${heartsBefore} hearts before gate`);
  return issues;
}

/** Two trees on the west bank. Chopping both, after both humans, opens the shaft. */
export const MINE_COVER = [
  { tx: 3, ty: 20 },
  { tx: 4, ty: 20 },
] as const;

/** Grass tile that becomes the hatch. Starts as a normal tree so it isn't a hole early. */
export const MINE_MOUTH = { tx: 3, ty: 19 };
export const PIER = { tx: 10, ty: 8 };
export const GAIS = { tx: 14, ty: 28 };
export const FOLK = {
  kvuri: { tx: 10, ty: 32 },
  andrey: { tx: 27, ty: 11 },
  shuviya: { tx: 39, ty: 29 },
  dkflbr: { tx: 43, ty: 30 },
  huori: { tx: 41, ty: 32 },
} as const;
export const COFFEE = { tx: 41, ty: 31 };

export const CAVE_W = 32;
export const CAVE_H = 20;

export type BuildKind = "house" | "bed";

export function footprint(kind: BuildKind, tx: number, ty: number): { tx: number; ty: number }[] {
  if (kind === "bed") return [{ tx, ty }];
  const tiles: { tx: number; ty: number }[] = [];
  for (let y = ty - 3; y <= ty; y++) {
    for (let x = tx - 1; x <= tx + 1; x++) tiles.push({ tx: x, ty: y });
  }
  return tiles;
}

export function createCave(): World {
  const cells: Cell[][] = [];
  for (let y = 0; y < CAVE_H; y++) {
    const row: Cell[] = [];
    for (let x = 0; x < CAVE_W; x++) row.push({ g: "cave", s: "wall", v: hash(x, y) & 7 });
    cells.push(row);
  }
  const carve = (x: number, y: number) => {
    if (x < 1 || y < 1 || x >= CAVE_W - 1 || y >= CAVE_H - 1) return;
    cells[y]![x]!.s = "";
  };
  const room = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) carve(x, y);
  };
  const tunnel = (x0: number, y0: number, x1: number, y1: number) => {
    let x = x0;
    let y = y0;
    const step = () => {
      carve(x, y);
      carve(x, y + 1);
      carve(x + 1, y);
    };
    step();
    while (x !== x1 || y !== y1) {
      if (x !== x1) x += Math.sign(x1 - x);
      else y += Math.sign(y1 - y);
      step();
    }
  };
  room(12, 8, 20, 14);
  room(4, 4, 10, 9);
  room(21, 4, 28, 10);
  room(14, 15, 18, 17);
  tunnel(10, 7, 12, 10);
  tunnel(20, 9, 21, 7);
  tunnel(16, 14, 16, 15);
  room(6, 2, 8, 3);
  tunnel(7, 4, 7, 3);
  const gems: [number, number, Solid][] = [
    [5, 5, "amethyst"],
    [6, 4, "amethyst"],
    [8, 5, "amethyst"],
    [4, 7, "amethyst"],
    [7, 8, "amethyst"],
    [9, 6, "amethyst"],
    [23, 5, "sapphire"],
    [25, 4, "sapphire"],
    [27, 6, "sapphire"],
    [24, 8, "sapphire"],
    [26, 9, "sapphire"],
    [22, 7, "sapphire"],
    [13, 9, "amethyst"],
    [19, 12, "sapphire"],
    [15, 10, "amethyst"],
  ];
  for (const [x, y, s] of gems) {
    const cell = cells[y]?.[x];
    if (cell && cell.s === "") cell.s = s;
  }
  for (const [x, y] of [
    [15, 12],
    [18, 9],
    [8, 8],
    [16, 11],
    [14, 13],
    [25, 7],
  ] as const) {
    const cell = cells[y]?.[x];
    if (cell && cell.s === "") cell.s = "rock";
  }
  for (const [x, y] of [
    [3, 6],
    [3, 8],
    [11, 4],
    [15, 7],
    [19, 7],
    [22, 3],
    [26, 3],
    [29, 6],
    [29, 8],
    [11, 12],
  ] as const) {
    const cell = cells[y]?.[x];
    if (!cell || cell.s !== "wall") continue;
    if (x < 2 || y < 2 || x > CAVE_W - 3 || y > CAVE_H - 3) continue;
    if (x >= 13 && x <= 19 && y >= 14) continue;
    const touch = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cells[y + dy]?.[x + dx]?.s === "");
    if (!touch) continue;
    cell.s = "vein";
  }
  const spawn = tileCenter(16, 15);
  const spots: Spot[] = [
    { id: "exit", kind: "exit", x: tileCenter(16, 16).x, y: tileCenter(16, 16).y, tx: 16, ty: 16 },
    { id: "tablet", kind: "tablet", x: tileCenter(12, 11).x, y: tileCenter(12, 11).y, tx: 12, ty: 11 },
    { id: "stash", kind: "stash", x: tileCenter(17, 8).x, y: tileCenter(17, 8).y, tx: 17, ty: 8 },
    { id: "depth", kind: "depth", x: tileCenter(7, 2).x, y: tileCenter(7, 2).y, tx: 7, ty: 2 },
  ];
  let walkable = 0;
  for (let y = 0; y < CAVE_H; y++) {
    for (let x = 0; x < CAVE_W; x++) if (isOpen(cells, x, y, true)) walkable++;
  }
  return {
    cells,
    spawn,
    marura: { x: -100, y: -100 },
    pickups: [],
    spots,
    meadow: { x: 0, y: 0, r: 0 },
    walkable,
  };
}
